/**
 * The dispatcher reads `mission_complete` before every other consumer: it turns
 * the death of a mission into the BLOCKED (or DONE) of its task, and the wake
 * loop, the chain and the plugins read that status when their turn comes. The
 * wake loop starts with the missions, before the board, and a board can be
 * installed on a daemon already running: the order must hold in both cases.
 */
import './test-home.js';
import '../tests/helpers/paid-license.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { randomUUID } from 'node:crypto';

process.env.TIMON_RESOURCE_GUARD_ENABLED = '0';
await import('../tests/helpers/claude-provider.js');
const { upsertAgent } = await import('./agent.js');
const { bus } = await import('./bus.js');
const { dbApi } = await import('./db.js');
const { startDispatcher } = await import('./dispatcher.js');
const { startWake } = await import('./wake.js');

upsertAgent({ name: 'mco-worker', system_prompt: 'Test agent.', config: { cwd: process.env.TIMON_HOME, skills: [], mcp_servers: [], memory_scope: 'NONE' } });

/** The task's status as each consumer of the death reads it, in the order they are called. */
function statusSeenBy(register: (listen: () => void) => void): string | undefined {
  const missionId = randomUUID();
  dbApi.createMission(missionId, 'mco-worker', 'work', { channel: 'dispatcher' });
  const taskId = randomUUID();
  dbApi.createTask(taskId, 'Work', 'mco-worker', { type: 'doc' });
  dbApi.assignTaskMission(taskId, missionId);
  let seen: string | undefined;
  const reader = (ev: { kind: string }): void => {
    if (ev.kind === 'mission_complete') seen = dbApi.getTask(taskId)?.status;
  };
  register(() => bus.on('event', reader));
  bus.publish({ kind: 'mission_complete', missionId, status: 'completed', exitCode: 0 });
  bus.off('event', reader);
  return seen;
}

test('the task is settled when the next consumer reads it, wake loop first', () => {
  const stops: Array<() => void> = [];
  try {
    const seen = statusSeenBy((listen) => {
      stops.push(startWake());
      listen();
      stops.push(startDispatcher(3_600_000));
    });
    assert.equal(seen, 'DONE');
  } finally {
    for (const stop of stops) stop();
  }
});

test('a board started again on a running daemon takes the head of the line back', () => {
  startDispatcher(3_600_000)();
  let stop: (() => void) | undefined;
  try {
    const seen = statusSeenBy((listen) => { listen(); stop = startDispatcher(3_600_000); });
    assert.equal(seen, 'DONE');
  } finally {
    stop?.();
  }
});
