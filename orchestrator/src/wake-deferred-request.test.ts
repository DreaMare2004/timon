/**
 * Issue #708 — a `request` sent to an agent whose turn waits for a person to
 * answer a card is deferred, and used to expire after 2 h with nobody told.
 * It now keeps for as long as its recipient is busy, and is delivered once the
 * turn ends, or to a new mission if the busy one is gone.
 */
import './test-home.js';
import '../tests/helpers/paid-license.js';
import '../tests/helpers/no-load-gate.js';
import assert from 'node:assert/strict';
import { after, describe, test } from 'node:test';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { randomUUID } from 'node:crypto';
import type { ChildProcessWithoutNullStreams } from 'node:child_process';

process.env.TIMON_RESOURCE_GUARD_ENABLED = '0';
process.env.TIMON_WAKE_SWEEP_MS = '100';
const { getHost } = await import('./host/index.js');
await import('../tests/helpers/claude-provider.js');

const { getTurnState, isRunning, missionHasPendingPermission, spawnAgent, upsertAgent } = await import('./agent.js');
const { db, dbApi } = await import('./db.js');
const { listPending, requestPermission, resolvePermission } = await import('./permissions.js');
const { startWake } = await import('./wake.js');

const TWO_HOURS = 2 * 60 * 60_000;

async function until(check: () => boolean, label: string): Promise<void> {
  const deadline = Date.now() + 10_000;
  while (!check()) {
    if (Date.now() > deadline) throw new Error(`Timed out waiting for ${label}`);
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

const host = getHost();
const original = host.spawn;
const children = new Map<string, ChildProcessWithoutNullStreams>();
host.spawn = ((_cmd, _args, options) => {
  const child = new EventEmitter() as ChildProcessWithoutNullStreams;
  child.stdin = new PassThrough(); child.stdout = new PassThrough(); child.stderr = new PassThrough();
  child.pid = 4246;
  child.kill = () => { child.emit('exit', 0); child.emit('close', 0); return true; };
  children.set(String(options?.env?.TIMON_MISSION_ID), child);
  return child;
}) as typeof host.spawn;
const stop = startWake();
after(() => {
  stop();
  for (const child of children.values()) child.kill();
  host.spawn = original;
});

function agents(...names: string[]): void {
  for (const name of names) upsertAgent({ name, system_prompt: 'Test agent.',
    config: { cwd: process.env.TIMON_HOME, backend: 'claude', skills: [], mcp_servers: [], memory_scope: 'NONE' } });
}

function endTurn(missionId: string): void {
  children.get(missionId)!.stdout.emit('data', Buffer.from(JSON.stringify({
    type: 'result', subtype: 'success', is_error: false, result: 'done', session_id: `s-${missionId}` }) + '\n'));
}

function sender(agent: string): string {
  const id = randomUUID();
  dbApi.createMission(id, agent, 'work', { channel: 'dispatcher' });
  return id;
}

function request(from: string, fromAgent: string, toAgent: string): string {
  return dbApi.enqueueMessage({ id: randomUUID(), fromMission: from, fromAgent, toAgent,
    kind: 'request', payload: 'A person has to decide this.' }).id;
}

const status = (id: string) => dbApi.getMessage(id)?.status;

/** Once a sweep has put the requests off, make them `ageMs` old, let another
 *  sweep put them off again, then run the reaper. */
async function reapAfter(ids: string[], ageMs: number): Promise<void> {
  const deferredSince = (at: number) => ids.every((id) => (dbApi.getMessage(id)?.deferred_at ?? 0) > at);
  await until(() => deferredSince(0), 'a first deferral');
  const minuteAgo = Date.now() - 60_000;
  // One millisecond apart: the oldest request leaves first.
  ids.forEach((id, i) => {
    db.prepare('UPDATE agent_messages SET created_at = ?, deferred_at = ? WHERE id = ?').run(minuteAgo - ageMs + i, minuteAgo, id);
  });
  await until(() => deferredSince(minuteAgo), 'the deferral to be renewed');
  dbApi.expireStalePending(TWO_HOURS);
}

describe('a request behind a turn that waits for a person', { concurrency: true }, () => {
  test('reaches the pilot once the card is answered, however long that took', { timeout: 40_000 }, async () => {
    agents('card.pilot', 'card.worker');
    const pilot = await spawnAgent('card.pilot', 'Plan the series.');
    const taskId = randomUUID();
    dbApi.createTask(taskId, 'part of the series', 'card.worker', { creatorMissionId: pilot, seriesId: pilot });
    const worker = sender('card.worker');
    dbApi.setMissionLineage(worker, { parentMissionId: pilot, parentAgent: 'card.pilot', taskId });
    void requestPermission({ mission_id: pilot, agent: 'card.pilot', tool_name: 'ask_user', tool_use_id: 'tu-card',
      input: { questions: [{ question: 'Which plan?' }] } });
    assert.equal(missionHasPendingPermission(pilot), true, 'the card waits for a person');
    assert.equal(getTurnState(pilot)?.turnActive, true, 'and its turn stays active');

    const first = request(worker, 'card.worker', 'card.pilot');
    const second = request(worker, 'card.worker', 'card.pilot');
    await reapAfter([first, second], 3 * TWO_HOURS);
    assert.equal(status(first), 'pending');
    assert.equal(status(second), 'pending', 'the one queued behind it is kept too');
    assert.equal(dbApi.listMissions(50, ['card.pilot']).length, 1, 'no second mission next to the waiting one');

    const card = listPending(pilot)[0]!;
    assert.equal(resolvePermission(card.id, { behavior: 'allow' }), true);
    endTurn(pilot);
    await until(() => status(first) === 'picked', 'the first request to be delivered');
    endTurn(pilot);
    await until(() => status(second) === 'picked', 'the second request to be delivered');
    assert.equal(dbApi.listMissions(50, ['card.pilot']).length, 1, 'both were delivered into the pilot itself');
  });

  test('is kept while the wake mission that answers another request is busy, then outlives it', { timeout: 40_000 }, async () => {
    agents('woken.target', 'woken.sender');
    const from = sender('woken.sender');
    const answered = request(from, 'woken.sender', 'woken.target');
    await until(() => status(answered) === 'picked', 'the wake mission');
    const wake = dbApi.listMissions(50, ['woken.target'])[0]!.id;
    assert.equal(getTurnState(wake)?.turnActive, true);

    const waiting = request(from, 'woken.sender', 'woken.target');
    await reapAfter([waiting], 3 * TWO_HOURS);
    assert.equal(status(waiting), 'pending');
    assert.equal(dbApi.listMissions(50, ['woken.target']).length, 1);

    // The busy mission dies instead of ending its turn: no conversation is left
    // to deliver into, and the request is hours old. A new mission takes it.
    children.get(wake)!.kill();
    await until(() => !isRunning(wake), 'the busy mission to be gone');
    await until(() => status(waiting) === 'picked', 'the request to be delivered elsewhere');
    assert.equal(dbApi.listMissions(50, ['woken.target']).length, 2);
  });
});
