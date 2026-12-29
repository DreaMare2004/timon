/**
 * `job_settled`: one word per job, where `task_done` tells each step. Real task
 * chain, no agent process.
 *
 * `npm test -- src/job-events.test.ts`
 */
import './test-home.js';
import '../tests/helpers/paid-license.js';
import '../tests/helpers/no-load-gate.js';
import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';
import { randomUUID } from 'node:crypto';

process.env.TIMON_RESOURCE_GUARD_ENABLED = '0';
const { getHost } = await import('./host/index.js');
await import('../tests/helpers/claude-provider.js');
const { upsertAgent } = await import('./agent.js');
const { bus } = await import('./bus.js');
const { db, dbApi } = await import('./db.js');
const { startJobEvents } = await import('./job-events.js');
const { startTaskChain } = await import('./task-chain.js');
type BusEvent = import('./bus.js').BusEvent;
type Settled = Extract<BusEvent, { kind: 'job_settled' }>;
type CreateOptions = NonNullable<Parameters<typeof dbApi.createTask>[3]>;

const WORKER = 'jobs.worker';
upsertAgent({
  name: WORKER,
  system_prompt: 'Test agent.',
  config: { cwd: process.env.TIMON_HOME, backend: 'claude', skills: [], mcp_servers: [], memory_scope: 'NONE' },
});

// The chain may wake a pilot of its own: no process may start for it.
const host = getHost();
const originalSpawn = host.spawn;
host.spawn = (() => { throw new Error('no process in this test'); }) as typeof host.spawn;
after(() => { host.spawn = originalSpawn; });

const heard: Settled[] = [];
bus.on('event', (ev: BusEvent) => { if (ev.kind === 'job_settled') heard.push(ev); });
const stops = [startTaskChain(), startJobEvents()];
after(() => { for (const stop of stops) stop(); });
beforeEach(() => { heard.length = 0; });

/** Past the chain of whatever closed just before. */
const settle = () => new Promise((resolve) => { setTimeout(resolve, 250); });
const words = () => heard.map((ev) => `${ev.title}: ${ev.outcome}${ev.merged ? ' (merged)' : ''}`);

function pilot(): string {
  const id = randomUUID();
  dbApi.createMission(id, WORKER, 'Plan the work.');
  return id;
}
function plan(from: string | null, title: string, opts: CreateOptions = {}): string {
  const id = randomUUID();
  dbApi.createTask(id, title, WORKER, { type: 'chore', creatorMissionId: from, ...opts });
  return id;
}
function start(taskId: string): void {
  const missionId = randomUUID();
  dbApi.createMission(missionId, WORKER, 'work', { channel: 'dispatcher' });
  dbApi.assignTaskMission(taskId, missionId);
}
async function close(taskId: string, comment = 'done', sha?: string): Promise<void> {
  start(taskId);
  if (sha) dbApi.setTaskMergedSha(taskId, sha);
  dbApi.updateTaskStatus(taskId, 'DONE', { doneComment: comment });
  await settle();
}
const SHA = 'a'.repeat(40);

test('a code task that goes on to its review and its merge is told once, when it landed', async () => {
  const from = pilot();
  const code = plan(from, 'The floating sphere', { type: 'code', pipeline: 'full' });
  const review = plan(from, 'review: the floating sphere', { type: 'review', deps: [code] });
  const merge = plan(from, 'merge: the floating sphere', { type: 'merge', deps: [review] });
  db.prepare('UPDATE tasks SET done_summary = ? WHERE id = ?').run('It follows you across pages.', code);
  await close(code);
  await close(review, '{"verdict":"pass"}');
  assert.deepEqual(words(), [], 'neither the code nor the review is the end');
  await close(merge, 'merged', SHA);
  assert.deepEqual(words(), ['The floating sphere: done (merged)']);
  assert.deepEqual({ ...heard[0], at: 0 }, {
    kind: 'job_settled', missionId: from, job: { kind: 'task', id: code }, agent: WORKER, title: 'The floating sphere',
    outcome: 'done', merged: true, summary: 'It follows you across pages.', at: 0,
  });
  // What follows a landed job is not another end.
  await close(plan(from, 'doc: the floating sphere', { type: 'doc', deps: [merge], parentTaskId: merge }));
  assert.equal(heard.length, 1);
});

test('a job of one step is told at its close, a review or a merge on its own never', async () => {
  const from = pilot();
  await close(plan(from, 'Sort the logs'));
  await close(plan(from, 'Look at that branch', { type: 'review' }), '{"verdict":"pass"}');
  await close(plan(from, 'Land that branch', { type: 'merge' }), 'merged', SHA);
  assert.deepEqual(words(), ['Sort the logs: done']);
});

test('the parts of a grouped batch are told together, by the merge that gathers them', async () => {
  const from = pilot();
  const groupId = randomUUID();
  const parts = ['Part one', 'Part two'].map((title) => plan(from, title, { type: 'code', pipeline: 'code-group', groupId }));
  const merge = plan(from, 'merge the batch', { type: 'merge', deps: parts, groupId });
  for (const id of parts) {
    db.prepare('UPDATE tasks SET branch_name = ? WHERE id = ?').run(`work/${id}`, id);
    await close(id);
  }
  assert.deepEqual(words(), [], 'their branches wait for the merge');
  await close(merge, 'merged', SHA);
  assert.deepEqual(words().sort(), ['Part one: done (merged)', 'Part two: done (merged)']);
});

test('a blocked step is told at once under the title of its job, unless a person blocked it', async () => {
  const from = pilot();
  const code = plan(from, 'Export the invoices', { type: 'code', pipeline: 'full' });
  const review = plan(from, 'review: export the invoices', { type: 'review', deps: [code] });
  await close(code);
  start(review);
  dbApi.updateTaskStatus(review, 'BLOCKED', { blockedReason: 'the tests do not start' });
  await settle();
  assert.deepEqual(words(), ['Export the invoices: blocked']);
  assert.equal(heard[0]!.summary, null, 'the reason is for its pilot');

  const stopped = plan(from, 'Abandoned');
  start(stopped);
  dbApi.updateTaskStatus(stopped, 'BLOCKED', { blockedReason: 'no longer needed', byPerson: true });
  await settle();
  assert.equal(heard.length, 1);

  // Taken again, it ends for good.
  dbApi.updateTaskStatus(review, 'PENDING');
  await close(review, '{"verdict":"pass"}');
  await close(plan(from, 'merge: export the invoices', { type: 'merge', deps: [review] }), 'merged', SHA);
  assert.deepEqual(words(), ['Export the invoices: blocked', 'Export the invoices: done (merged)']);
});

test('the same outcome is told once whichever step it comes from, and again when the job itself runs again', async () => {
  const from = pilot();
  const code = plan(from, 'Import the contacts', { type: 'code', pipeline: 'full' });
  const review = plan(from, 'review: import the contacts', { type: 'review', deps: [code] });
  const block = async (taskId: string) => {
    start(taskId);
    dbApi.updateTaskStatus(taskId, 'BLOCKED', { blockedReason: 'the tests do not start' });
    await settle();
  };
  await close(code);
  await block(review);
  dbApi.updateTaskStatus(review, 'PENDING');
  await block(review);
  assert.deepEqual(words(), ['Import the contacts: blocked']);
  dbApi.updateTaskStatus(code, 'PENDING');
  await block(code);
  assert.deepEqual(words(), ['Import the contacts: blocked', 'Import the contacts: blocked']);
});

test('an approval asked, then a person\'s step opened, say once that the job waits for a person', async () => {
  const from = pilot();
  const code = plan(from, 'New price list', { type: 'code' });
  start(code);
  bus.publish({ kind: 'approval_pending', approvalId: 'a1', taskId: code, rootId: code, stepId: 'ok', missionId: null });
  await settle();
  assert.deepEqual(words(), ['New price list: needs_person'], 'told at once');
  const step = randomUUID();
  db.transaction(() => {
    dbApi.createTask(step, 'check: new price list', WORKER, { type: 'chore', deps: [code], parentTaskId: code });
    dbApi.createHumanStep({
      id: randomUUID(), root_task_id: code, task_id: step, step_id: 'check', iteration: 1, assignee_user_id: null,
      opened_at: Date.now(), deadline_at: null,
    });
  })();
  bus.publish({ kind: 'task_created', taskId: step });
  await settle();
  assert.deepEqual(words(), ['New price list: needs_person']);
});

test('a delegated mission is told by the return its pilot gets, a task\'s mission by its task', async () => {
  const from = pilot();
  const give = async (payload: Record<string, unknown>, title: string | null = 'Compare the hosts') => {
    const id = randomUUID();
    dbApi.createMission(id, WORKER, 'Compare', { channel: 'agent' });
    dbApi.setMissionLineage(id, { parentMissionId: from, parentAgent: 'jobs.pilot', taskId: null });
    if (title) dbApi.setMissionPresetTitle(id, title);
    dbApi.enqueueMessage({
      id: randomUUID(), fromMission: id, fromAgent: WORKER, toAgent: 'jobs.pilot', toMission: from, kind: 'notification',
      payload: JSON.stringify({ kind: 'mission_complete', mission_id: id, status: 'completed', ...payload }),
    });
    await settle();
  };
  await give({ outcome: null });
  await give({ outcome: 'needs_decision' });
  await give({ status: 'failed' });
  await give({ outcome: 'no_conclusion' });
  await give({ status: 'terminated' });
  await give({ task_id: 'any' });
  await give({ kind: 'something_else' });
  assert.deepEqual(words(), ['Compare the hosts: done', 'Compare the hosts: needs_decision', 'Compare the hosts: failed']);
  assert.ok(heard.every((ev) => ev.missionId === from && ev.job.kind === 'mission'));
});

test('a silent job, a ticket mirror and work nobody started from a mission are not announced', async () => {
  const from = pilot();
  await close(plan(from, 'Quiet', { silentReturn: true }));
  await close(plan(from, 'Ticket', { mirror: true }));
  await close(plan(null, 'From the board'));
  assert.deepEqual(words(), []);
});
