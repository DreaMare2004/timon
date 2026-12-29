/**
 * Issue #489 — a plain `msg` left for an agent waits in its inbox as the docs
 * say; the 2 h reaper only expires what could otherwise wake a fresh
 * orchestrator for an obsolete backlog (requests, returns, recaps).
 */
import './test-home.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const { db, dbApi } = await import('./db.js');

const TWO_HOURS = 2 * 60 * 60_000;
const missionId = randomUUID();
dbApi.createMission(missionId, 'stale-sender', 'work');

function aged(kind: 'msg' | 'request' | 'notification', ageMs: number): string {
  const row = dbApi.enqueueMessage({
    id: randomUUID(), fromMission: missionId, fromAgent: 'stale-sender', toAgent: 'stale-recipient',
    kind, payload: JSON.stringify({ text: kind }),
  });
  db.prepare('UPDATE agent_messages SET created_at = ? WHERE id = ?').run(Date.now() - ageMs, row.id);
  return row.id;
}

test('a plain msg still waits in the inbox after the stale window', () => {
  const plain = aged('msg', 20 * TWO_HOURS);
  dbApi.expireStalePending(TWO_HOURS);
  assert.equal(dbApi.getMessage(plain)?.status, 'pending');
  const inbox = dbApi.listInbox('stale-recipient', { status: 'pending', limit: 50 });
  assert.ok(inbox.some((m) => m.id === plain), 'agent_recv_messages still lists it');
});

test('the return of a task waits as long as the task exists', () => {
  const taskId = randomUUID();
  dbApi.createTask(taskId, 'held for hours', 'worker');
  const returned = (id: string): string => {
    const row = dbApi.enqueueMessage({
      id: randomUUID(), fromMission: missionId, fromAgent: 'stale-sender', toAgent: 'stale-recipient',
      kind: 'notification', payload: JSON.stringify({ kind: 'task_closed', task_id: id }),
    });
    db.prepare('UPDATE agent_messages SET created_at = ? WHERE id = ?').run(Date.now() - 3 * TWO_HOURS, row.id);
    return row.id;
  };
  const held = returned(taskId);
  const orphan = returned(randomUUID());
  dbApi.expireStalePending(TWO_HOURS);
  assert.equal(dbApi.getMessage(held)?.status, 'pending');
  assert.equal(dbApi.getMessage(orphan)?.status, 'expired', 'nothing is left to read about a deleted task');
});

test('a stale request and a stale notification still expire, a fresh one does not', () => {
  const request = aged('request', TWO_HOURS + 60_000);
  const notification = aged('notification', TWO_HOURS + 60_000);
  const fresh = aged('request', 60_000);
  dbApi.expireStalePending(TWO_HOURS);
  assert.equal(dbApi.getMessage(request)?.status, 'expired');
  assert.equal(dbApi.getMessage(notification)?.status, 'expired');
  assert.equal(dbApi.getMessage(fresh)?.status, 'pending');
});

test('a request put off for a busy recipient is as old as its last deferral (issue #708)', () => {
  const waiting = aged('request', 2 * TWO_HOURS);
  const forgotten = aged('request', 3 * TWO_HOURS);
  const notification = aged('notification', 2 * TWO_HOURS);
  dbApi.markRequestsDeferred([waiting, forgotten, notification]);
  db.prepare('UPDATE agent_messages SET deferred_at = ? WHERE id = ?').run(Date.now() - TWO_HOURS - 60_000, forgotten);
  dbApi.expireStalePending(TWO_HOURS);
  assert.equal(dbApi.getMessage(waiting)?.status, 'pending');
  assert.equal(dbApi.getMessage(forgotten)?.status, 'expired', 'nobody has been putting it off for two hours');
  assert.equal(dbApi.getMessage(notification)?.status, 'expired', 'only a request is owed an answer');
});
