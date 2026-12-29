/**
 * When a grouped burst runs: after its quiet period, and never later than the
 * `max_ms` ceiling. The clock is mocked, so no assertion depends on how fast
 * the machine is.
 */
import '../test-home.js';
import '../../tests/helpers/paid-license.js';
import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';

const { db, dbApi } = await import('../db.js');
const { createTestAccount, grantTestPermissions } = await import('../../tests/helpers/accounts.js');
const { fireTrigger } = await import('./engine.js');
const { getTrigger, insertTrigger } = await import('./store.js');

const owner = createTestAccount(dbApi, { email: 'coalesce@example.com', name: 'Owner', passwordHash: 'x', isSuperadmin: false });
// A trigger re-checks its owner's rights at every run.
grantTestPermissions(dbApi, owner.id, ['notify']);

function burst(t: TestContext, coalesce: { quiet_ms: number; max_ms?: number }) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.now() });
  const { id } = insertTrigger({
    name: 'Burst', slug: null, source: 'event', enabled: true,
    config: { event: 'task_done', coalesce: { key: 'pr', ...coalesce } },
    filter: null, actions: [{ type: 'notify', title: 'rev {rev}' }], secret: null, ownerUserId: owner.id,
    createdBy: 'user', creatorAgent: null, actingAgent: null, grants: ['notify'], nextRunAt: null,
  });
  const trigger = getTrigger(id);
  assert.ok(trigger);
  return {
    send: (rev: number) => assert.equal(fireTrigger(trigger, { body: { pr: 7, rev }, headers: {} }).status, 'coalesced'),
    wait: (ms: number) => t.mock.timers.tick(ms),
    runs: () => (db.prepare(`SELECT title FROM notifications WHERE source = ?`).all(`trigger:${id}`) as { title: string }[])
      .map((n) => n.title),
  };
}

test('a call shortly before the ceiling does not push the run past it', (t) => {
  const { send, wait, runs } = burst(t, { quiet_ms: 5_000, max_ms: 10_000 });
  send(1);
  wait(4_000);
  send(2);
  wait(4_000);
  send(3);
  wait(1_999);
  assert.deepEqual(runs(), [], 'still grouping just before the ceiling');
  wait(1);
  assert.deepEqual(runs(), ['rev 3'], 'runs at 10 s, not at 8 s + 5 s');
  wait(20_000);
  assert.deepEqual(runs(), ['rev 3'], 'and only once');
});

test('a single call with a quiet period longer than the ceiling runs at the ceiling', (t) => {
  const { send, wait, runs } = burst(t, { quiet_ms: 20_000, max_ms: 4_000 });
  send(1);
  wait(3_999);
  assert.deepEqual(runs(), []);
  wait(1);
  assert.deepEqual(runs(), ['rev 1']);
});

test('a burst that calms down before the ceiling runs after its quiet period', (t) => {
  const { send, wait, runs } = burst(t, { quiet_ms: 5_000, max_ms: 60_000 });
  send(1);
  wait(4_999);
  assert.deepEqual(runs(), []);
  wait(1);
  assert.deepEqual(runs(), ['rev 1']);
});

test('without a ceiling, every call restarts the full quiet period', (t) => {
  const { send, wait, runs } = burst(t, { quiet_ms: 5_000 });
  for (const rev of [1, 2, 3, 4]) {
    send(rev);
    wait(4_999);
    assert.deepEqual(runs(), []);
  }
  wait(1);
  assert.deepEqual(runs(), ['rev 4']);
});
