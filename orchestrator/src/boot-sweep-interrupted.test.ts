/**
 * Boot sweep and the thread (TIM-0119): a mission the daemon died under, mid
 * turn, gets a persisted `turn_interrupted` the chat renders as a notice, and
 * the stream replays it to a client that reconnects after the restart.
 *
 * Before, the sweep only failed the row and published `mission_complete` to a
 * bus nobody listened to yet: on reconnect the chat dropped "Reasoning" with
 * not a word, or kept it.
 */
import './test-home.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { EventEmitter } from 'node:events';
import { tmpdir } from 'node:os';
import type { Request, Response } from 'express';

process.env.TIMON_RESOURCE_GUARD_ENABLED = '0';

const { emit, finishTurn, launches, LIVE, until } = await import('../tests/helpers/fake-cli.js');
const {
  forgetRunningMissionsForTest, isRunning, respawnWithResume, spawnAgent, sweepZombieMissions, upsertAgent,
} = await import('./agent.js');
const { dbApi, db } = await import('./db.js');
const { bus } = await import('./bus.js');
const { sseHandler } = await import('./sse.js');
const { watchMissionComplete } = await import('./dispatcher.js');
const { missionLiveness } = await import('./mission-liveness.js');

type BusEvent = Parameters<typeof bus.publish>[0];

function mission(events: Array<[string, unknown]>): string {
  const id = randomUUID();
  dbApi.createMission(id, 'boot-sweep-temoin', 'boot sweep');
  for (const [type, payload] of events) dbApi.insertEvent(id, type, payload);
  return id;
}

function interruptions(id: string): Array<Record<string, unknown>> {
  return dbApi.listEvents(id)
    .filter((e) => e.type === 'turn_interrupted')
    .map((e) => JSON.parse(e.payload) as Record<string, unknown>);
}

function endOf(id: string) {
  const { status, exit_code, interrupted_reason } = dbApi.getMission(id)!;
  return { status, exit_code, interrupted_reason };
}

const IDLE_END = { status: 'terminated', exit_code: 0, interrupted_reason: null };

/** What the chat receives when it opens the mission's stream. */
function replay(missionId: string): Array<{ kind?: string; type?: string }> {
  const chunks: string[] = [];
  const res = new EventEmitter() as unknown as Response & EventEmitter;
  Object.assign(res, {
    set: () => res,
    status: () => res,
    json: () => res,
    flushHeaders: () => {},
    end: () => {},
    destroy: () => {},
    write: (s: string) => { chunks.push(s); return true; },
  });
  const req = new EventEmitter() as unknown as Request & EventEmitter;
  Object.assign(req, { params: { id: missionId } });
  sseHandler(req, res);
  (req as unknown as EventEmitter).emit('close');
  return chunks
    .filter((c) => c.startsWith('data: '))
    .map((c) => JSON.parse(c.slice(6)) as { kind?: string; type?: string });
}

test('a turn cut by the restart leaves a notice; an ended or already interrupted one does not', () => {
  forgetRunningMissionsForTest();
  const midTurn = mission([['user', { text: 'go' }], ['tool_use', { name: 'Bash' }]]);
  const firstTurn = mission([['assistant', { text: 'thinking' }]]);
  const ended = mission([['user', { text: 'go' }], ['result', { type: 'result' }]]);
  const cut = mission([['user', { text: 'go' }], ['turn_interrupted', { type: 'turn_interrupted', turn_active: true }]]);

  // Whether each mission's notice was already on disk when its end went out.
  const notedAtEnd = new Map<string, boolean>();
  const onBus = (ev: BusEvent): void => {
    if (ev.kind === 'mission_complete') notedAtEnd.set(ev.missionId, interruptions(ev.missionId).length > 0);
  };
  bus.on('event', onBus);
  try {
    const swept = sweepZombieMissions();
    for (const id of [midTurn, firstTurn, ended, cut]) assert.ok(swept.includes(id));
  } finally {
    bus.off('event', onBus);
  }

  for (const id of [midTurn, firstTurn]) {
    const notes = interruptions(id);
    assert.equal(notes.length, 1, 'one notice for the open turn');
    assert.equal(notes[0]!.reason, 'daemon_restarted');
    assert.equal(notes[0]!.turn_active, true);
    assert.equal(notes[0]!.resumable, false, 'no session anchor, nothing to resume');
    assert.deepEqual(endOf(id), { status: 'failed', exit_code: -1, interrupted_reason: 'crash' });
    assert.equal(notedAtEnd.get(id), true, 'persisted before mission_complete');
  }
  assert.equal(notedAtEnd.get(ended), false, 'its end is still announced');
  assert.equal(interruptions(ended).length, 0, 'an idle session gets no false alarm');
  assert.equal(interruptions(cut).length, 1, 'never a second notice');
});

test('a mission idle between two turns ends without a failure', () => {
  forgetRunningMissionsForTest();
  const idle = mission([['user', { text: 'go' }], ['result', { type: 'result' }]]);
  const ends: BusEvent[] = [];
  const onBus = (ev: BusEvent): void => { if (ev.kind === 'mission_complete' && ev.missionId === idle) ends.push(ev); };
  bus.on('event', onBus);
  try { sweepZombieMissions(); } finally { bus.off('event', onBus); }

  assert.deepEqual(endOf(idle), IDLE_END);
  assert.ok(dbApi.getMission(idle)!.ended_at);
  assert.equal(interruptions(idle).length, 0);
  assert.deepEqual(ends, [{ kind: 'mission_complete', missionId: idle, status: 'terminated', exitCode: 0, reason: null }]);
  assert.equal(missionLiveness({
    ...endOf(idle), process_alive: false, turn_active: false, turn_complete: true,
  }).liveness, 'ended');
});

test('a cause already recorded survives the sweep, whether the turn is closed or not', () => {
  forgetRunningMissionsForTest();
  const closed = mission([['user', { text: 'go' }], ['result', { type: 'result' }]]);
  const open = mission([['user', { text: 'go' }]]);
  dbApi.setMissionInterrupted(closed, 'killed');
  dbApi.setMissionInterrupted(open, 'rate_limit');
  sweepZombieMissions();
  assert.deepEqual(endOf(closed), { status: 'failed', exit_code: -1, interrupted_reason: 'killed' });
  assert.deepEqual(endOf(open), { status: 'failed', exit_code: -1, interrupted_reason: 'rate_limit' });
});

test('a turn waiting for its replay or its steer is not idle', () => {
  forgetRunningMissionsForTest();
  const replayed = mission([['user', { text: 'go' }], ['result', { type: 'result', is_error: true, timon_retry: { attempt: 1 } }]]);
  const steered = mission([['user', { text: 'go' }], ['turn_interrupted', { type: 'turn_interrupted', reason: 'steered' }]]);
  sweepZombieMissions();
  for (const id of [replayed, steered]) {
    assert.deepEqual(endOf(id), { status: 'failed', exit_code: -1, interrupted_reason: 'crash' });
  }
});

test('a task its idle agent never closed is replayed, not closed as done', () => {
  forgetRunningMissionsForTest();
  const idle = mission([['user', { text: 'go' }], ['result', { type: 'result' }]]);
  const task = randomUUID();
  dbApi.createTask(task, 'Unfinished', 'boot-sweep-temoin');
  dbApi.assignTaskMission(task, idle);
  dbApi.updateTaskStatus(task, 'IN_PROGRESS');
  const stop = watchMissionComplete();
  try { sweepZombieMissions(); } finally { stop(); }
  assert.deepEqual(endOf(idle), IDLE_END);
  assert.equal(dbApi.getTask(task)!.status, 'PENDING');
  assert.equal(dbApi.getTask(task)!.requeue_count, 1);
});

test('the next message resumes the session of a mission swept while idle', async () => {
  upsertAgent({ name: 'boot-sweep-idle', system_prompt: 'Test agent.', config: {
    cwd: tmpdir(), backend: LIVE, skills: [], mcp_servers: [], memory_scope: 'NONE',
  } });
  const id = await spawnAgent('boot-sweep-idle', 'Hello');
  const session = randomUUID();
  emit(id, { type: 'system', payload: { subtype: 'init', session_id: session } });
  await until(() => dbApi.getMission(id)?.session_id === session, 'the session');
  await finishTurn(id, 'Done.');
  forgetRunningMissionsForTest();
  sweepZombieMissions();
  assert.deepEqual(endOf(id), IDLE_END);

  assert.ok(await respawnWithResume(id, 'And now?'));
  await until(() => isRunning(id), 'the resumed process');
  assert.equal(launches.at(-1)!.resume, session);
  assert.deepEqual(endOf(id), { status: 'running', exit_code: null, interrupted_reason: null });
  await finishTurn(id, 'Resumed.');
});

test('the stream replays the notice before the end to a chat that reconnects', () => {
  forgetRunningMissionsForTest();
  const id = mission([['user', { text: 'go' }], ['assistant', { text: 'half an answer' }]]);
  sweepZombieMissions();
  const frames = replay(id);
  const notice = frames.findIndex((f) => f.kind === 'event' && f.type === 'turn_interrupted');
  const end = frames.findIndex((f) => f.kind === 'mission_complete');
  assert.ok(notice >= 0, 'turn_interrupted replayed');
  assert.ok(end > notice, 'mission_complete after it');
});

test('a mission the boot reattached is neither failed nor noted', () => {
  forgetRunningMissionsForTest();
  const kept = mission([['user', { text: 'go' }]]);
  const swept = sweepZombieMissions(new Set([kept]));
  assert.ok(!swept.includes(kept));
  assert.equal(dbApi.getMission(kept)!.status, 'running');
  assert.equal(interruptions(kept).length, 0);
});

test('a mission started by this process is never swept (#300)', () => {
  forgetRunningMissionsForTest();
  const bootedAt = Date.now();
  const old = mission([['user', { text: 'go' }]]);
  db.prepare('UPDATE missions SET started_at = ? WHERE id = ?').run(bootedAt - 1000, old);
  const fresh = mission([['user', { text: 'go' }]]);
  const swept = sweepZombieMissions(new Set(), bootedAt);
  assert.ok(swept.includes(old), 'a row from before the boot is still a zombie');
  assert.ok(!swept.includes(fresh), 'started after boot');
  assert.equal(dbApi.getMission(fresh)!.status, 'running');
});
