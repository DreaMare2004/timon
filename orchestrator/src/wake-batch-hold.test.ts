/**
 * When the return of a Kanban task wakes its pilot, and when it waits.
 *
 * A return that calls for no decision is held while its series still has work
 * moving, and travels with the next one that does. It used to leave by itself
 * after ten minutes: over a long series that was one orchestrator turn after
 * another to read that everything was fine. What replaces the ten minutes is a
 * fact, checked here both ways: the series moves, or it does not.
 *
 * Real wake loop and task chain, fake host, throwaway TIMON_HOME.
 *
 * `npm test -- src/wake-batch-hold.test.ts`
 */
import './test-home.js';
import { paidTestLicense } from '../tests/helpers/paid-license.js';
import { createTestAccount } from '../tests/helpers/accounts.js';
import '../tests/helpers/no-load-gate.js';
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { randomUUID } from 'node:crypto';
import type { ChildProcessWithoutNullStreams } from 'node:child_process';

process.env.TIMON_RESOURCE_GUARD_ENABLED = '0';
// Each case leaves a separate fake conversation open until teardown.
process.env.TIMON_MAX_LIVE_MISSIONS = '50';
process.env.TIMON_DAY_MAX_LIVE_MISSIONS = '50';
const { getHost } = await import('./host/index.js');
await import('../tests/helpers/claude-provider.js');

const { spawnAgent, upsertAgent } = await import('./agent.js');
const { db, dbApi } = await import('./db.js');
const { startTaskChain } = await import('./task-chain.js');
const { startWake } = await import('./wake.js');
const { missionWaitingFor } = await import('./mission-wait.js');
const { setLicenseState } = await import('./license/runtime.js');
const { unlicensed } = await import('./license/license.js');
const { accountBlock } = await import('./users/account-access.js');
type CreateOptions = NonNullable<Parameters<typeof dbApi.createTask>[3]>;

const PILOT = 'hold.pilot';
const WORKER = 'hold.worker';
for (const name of [PILOT, WORKER]) {
  upsertAgent({
    name,
    system_prompt: 'Test agent.',
    config: { cwd: process.env.TIMON_HOME, backend: 'claude', skills: [], mcp_servers: [], memory_scope: 'NONE' },
  });
}

const host = getHost();
const originalSpawn = host.spawn;
const children = new Map<string, ChildProcessWithoutNullStreams>();
host.spawn = ((_cmd, _args, options) => {
  const child = new EventEmitter() as ChildProcessWithoutNullStreams;
  child.stdin = new PassThrough(); child.stdout = new PassThrough(); child.stderr = new PassThrough();
  (child as { pid: number }).pid = 4242;
  child.kill = () => { child.emit('exit', 0); child.emit('close', 0); return true; };
  children.set(String(options?.env?.TIMON_MISSION_ID), child);
  return child;
}) as typeof host.spawn;
after(() => {
  for (const child of children.values()) child.kill();
  host.spawn = originalSpawn;
});

const emit = (missionId: string, event: unknown): void => {
  children.get(missionId)!.stdout.emit('data', Buffer.from(JSON.stringify(event) + '\n'));
};
const settle = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
async function until(check: () => boolean, ms = 8_000): Promise<boolean> {
  const end = Date.now() + ms;
  while (!check()) {
    if (Date.now() > end) return false;
    await settle(20);
  }
  return true;
}
/** Well past the 1 s debounce: a flush ran and decided. */
const flushed = (): Promise<void> => settle(1_600);

const endTurn = (pilot: string): void =>
  emit(pilot, { type: 'result', subtype: 'success', is_error: false, result: 'Noted.' });

/** An idle, resumable pilot mission: what a series' returns are delivered into. */
async function idlePilot(): Promise<string> {
  const pilot = await spawnAgent(PILOT, 'Plan the batch.', undefined, { explicitResume: null });
  emit(pilot, { type: 'system', subtype: 'init', session_id: `pilot-${pilot}` });
  endTurn(pilot);
  return pilot;
}

type Plan = CreateOptions & { status?: 'PENDING' };
function plan(pilot: string | null, title: string, opts: Plan = {}): string {
  const id = randomUUID();
  dbApi.createTask(id, title, WORKER, { type: 'chore', creatorMissionId: pilot, ...opts });
  return id;
}

/** A worker mission runs the task, then closes it DONE. */
function close(taskId: string, pilot: string, comment: string, extra: { mergedCommitSha?: string } = {}): void {
  const missionId = randomUUID();
  dbApi.createMission(missionId, WORKER, comment, { channel: 'dispatcher' });
  dbApi.assignTaskMission(taskId, missionId);
  dbApi.setMissionLineage(missionId, { parentMissionId: pilot, parentAgent: PILOT, taskId });
  if (extra.mergedCommitSha) dbApi.setTaskMergedSha(taskId, extra.mergedCommitSha);
  dbApi.updateTaskStatus(taskId, 'DONE', { doneComment: comment });
}

/** What the wake loop delivered into the mission, one entry per turn. */
const turnsOf = (missionId: string): string[] => dbApi.listEvents(missionId)
  .filter((e) => e.type === 'user' && e.payload.includes('Mission return'))
  .map((e) => e.payload);
const pendingFor = (needle: string): boolean => dbApi
  .listInbox(PILOT, { status: 'pending', limit: 50 })
  .some((m) => m.payload.includes(needle));
/** How often the agent reads `needle`: the stored event also holds the return cards. */
const readsOf = (turn: string, needle: string): number => {
  const { message } = JSON.parse(turn) as { message: { content: string | { text?: string }[] } };
  const text = typeof message.content === 'string' ? message.content : message.content.map((c) => c.text ?? '').join('');
  return text.split(needle).length - 1;
};

const stopChain = startTaskChain();
let stopWake = startWake();
after(() => { stopWake(); stopChain(); });

test('a pending ticket mirror cannot keep a series moving', async () => {
  const pilot = await idlePilot();
  const ticket = plan(pilot, 'ticket', { mirror: true });
  const notes = plan(pilot, 'notes', { type: 'doc' });
  assert.ok(dbApi.getTask(ticket)?.series_id);
  assert.equal(dbApi.getTask(ticket)?.series_id, dbApi.getTask(notes)?.series_id);
  assert.deepEqual(missionWaitingFor(pilot), [{ kind: 'task', id: notes }]);
  close(notes, pilot, 'mirror-report');
  await flushed();
  assert.match(turnsOf(pilot)[0] ?? '', /mirror-report/);
});

test('a task suspended by the licence cannot keep a series moving', async () => {
  const pilot = await idlePilot();
  const member = createTestAccount(dbApi, { email: 'member@example.test', name: 'Member', passwordHash: 'unused' });
  plan(pilot, 'suspended', { ownerUserId: member.id });
  setLicenseState(unlicensed('missing'));
  try {
    assert.equal(accountBlock(member.id), 'suspended');
    close(plan(pilot, 'notes', { type: 'doc' }), pilot, 'suspended-report');
    await flushed();
    assert.match(turnsOf(pilot)[0] ?? '', /suspended-report/);
  } finally {
    setLicenseState(paidTestLicense());
  }
});

test('WK-07: a DONE return of a batch with active tasks is held; the same return outside a batch is delivered', { timeout: 30_000 }, async () => {
  const pilot = await idlePilot();
  const groupId = randomUUID();
  // A sibling still PENDING keeps the batch active.
  plan(pilot, 'batch sibling', { groupId });
  close(plan(pilot, 'held slice', { groupId }), pilot, 'held batch slice');
  await flushed();
  assert.ok(pendingFor('held batch slice'), 'still pending: held while the batch is active');
  assert.equal(turnsOf(pilot).length, 0, 'not delivered on its own');

  // The same kind of return outside any batch and any series is urgent:
  // delivered, and the held one rides along with it.
  close(plan(null, 'lone'), pilot, 'lone chore');
  assert.ok(await until(() => turnsOf(pilot).length === 1), 'an urgent return is delivered');
  assert.match(turnsOf(pilot)[0]!, /lone chore/);
  assert.match(turnsOf(pilot)[0]!, /held batch slice/, 'the held return goes out with the next digest');
});

test('a series of ten tasks wakes its pilot once, with one recap that repeats no comment', { timeout: 30_000 }, async () => {
  const pilot = await idlePilot();
  const groupId = randomUUID();
  const ids = Array.from({ length: 10 }, (_, i) => plan(pilot, `slice ${i}`, { groupId }));
  for (const [i, id] of ids.slice(0, 9).entries()) close(id, pilot, `report-${i}-end`);
  // Far past the ten minutes that used to force them out.
  db.prepare(`UPDATE agent_messages SET created_at = created_at - 5400000 WHERE to_mission = ?`).run(pilot);
  await flushed();
  assert.equal(turnsOf(pilot).length, 0, 'nine tasks done, one still to run: nobody is woken');

  close(ids[9]!, pilot, 'report-9-end');
  assert.ok(await until(() => turnsOf(pilot).length === 1), 'the end of the series wakes the pilot');
  endTurn(pilot);
  await flushed();
  const turns = turnsOf(pilot);
  assert.equal(turns.length, 1, 'one turn for the whole series');
  assert.equal(readsOf(turns[0]!, 'Group complete: 10/10 done'), 1, 'one recap');
  for (let i = 0; i < 10; i++) assert.equal(readsOf(turns[0]!, `report-${i}-end`), 1, `comment ${i} is read once`);
  assert.match(turns[0]!, /timon task get <id>/, 'the recap says where to read one again');
});

test('a plan whose next task already waits for this chain does not wake the pilot between the two', { timeout: 30_000 }, async () => {
  const pilot = await idlePilot();
  const code = plan(pilot, 'first part', { type: 'code', pipeline: 'full' });
  const review = plan(pilot, 'review of the first part', { type: 'review', deps: [code] });
  const merge = plan(pilot, 'merge of the first part', { type: 'merge', deps: [review] });
  const second = plan(pilot, 'second part', { deps: [code] });
  close(code, pilot, 'code-report');
  close(review, pilot, 'verdict: pass');
  close(merge, pilot, 'merge-report', { mergedCommitSha: 'a'.repeat(40) });
  await flushed();
  assert.equal(turnsOf(pilot).length, 0, 'the second part is on the board: nothing to launch');

  close(second, pilot, 'second-report');
  assert.ok(await until(() => turnsOf(pilot).length === 1), 'nothing follows the second part');
  for (const said of ['code-report', 'merge-report', 'second-report']) assert.match(turnsOf(pilot)[0]!, new RegExp(said));
});

test('a merge with nothing planned after it wakes the pilot while the rest of its series runs', { timeout: 30_000 }, async () => {
  const pilot = await idlePilot();
  plan(pilot, 'unrelated work');
  const code = plan(pilot, 'part', { type: 'code', pipeline: 'full' });
  const merge = plan(pilot, 'merge of the part', { type: 'merge', deps: [code] });
  close(code, pilot, 'code-report');
  close(merge, pilot, 'merge-report', { mergedCommitSha: 'b'.repeat(40) });
  assert.ok(await until(() => turnsOf(pilot).length === 1), 'it may have something to launch');
  assert.match(turnsOf(pilot)[0]!, /merge-report/);
});

/** Stands for the 30 s sweep, and for a restart of the daemon. */
function restart(): void {
  stopWake();
  stopWake = startWake();
}
const says = (turn: string | undefined, ...reports: string[]): void => {
  for (const report of reports) assert.equal(readsOf(turn ?? '', report), 1, `${report} is read once`);
};

test('the independent tasks of a series wake their pilot once, across a restart', { timeout: 30_000 }, async () => {
  const pilot = await idlePilot();
  const ids = Array.from({ length: 4 }, (_, i) => plan(pilot, `part ${i}`));
  close(ids[0]!, pilot, 'part-0-end');
  close(ids[1]!, pilot, 'part-1-end');
  await flushed();
  assert.equal(turnsOf(pilot).length, 0, 'two parts still run');

  restart();
  await flushed();
  assert.equal(turnsOf(pilot).length, 0, 'a restart delivers nothing early');
  close(ids[2]!, pilot, 'part-2-end');
  await flushed();
  assert.equal(turnsOf(pilot).length, 0);

  close(ids[3]!, pilot, 'part-3-end');
  assert.ok(await until(() => turnsOf(pilot).length === 1), 'the last part ends the series');
  endTurn(pilot);
  await flushed();
  assert.equal(turnsOf(pilot).length, 1, 'one turn for the whole series');
  says(turnsOf(pilot)[0], ...ids.map((_, i) => `part-${i}-end`));
});

test('a block in the middle of independent tasks wakes at once, and the rest is still one wake', { timeout: 30_000 }, async () => {
  const pilot = await idlePilot();
  const [first, stuck, third, last] = ['first', 'stuck', 'third', 'last'].map((title) => plan(pilot, title));
  close(first!, pilot, 'first-end');
  await flushed();
  assert.equal(turnsOf(pilot).length, 0);
  dbApi.updateTaskStatus(stuck!, 'BLOCKED', { blockedReason: 'API key missing' });
  assert.ok(await until(() => turnsOf(pilot).length === 1), 'a block does not wait');
  assert.match(turnsOf(pilot)[0]!, /API key missing/);
  says(turnsOf(pilot)[0], 'first-end');
  endTurn(pilot);

  close(third!, pilot, 'third-end');
  await flushed();
  assert.equal(turnsOf(pilot).length, 1, 'the last task still runs');
  close(last!, pilot, 'last-end');
  assert.ok(await until(() => turnsOf(pilot).length === 2));
  says(turnsOf(pilot)[1], 'third-end', 'last-end');
});

test('a pilot that adds tasks on the way is woken when the last of them ends', { timeout: 30_000 }, async () => {
  const pilot = await idlePilot();
  const first = plan(pilot, 'first');
  const second = plan(pilot, 'second');
  close(first, pilot, 'first-end');
  const added = plan(pilot, 'added');
  close(second, pilot, 'second-end');
  await flushed();
  assert.equal(turnsOf(pilot).length, 0, 'the added task runs');
  close(added, pilot, 'added-end');
  assert.ok(await until(() => turnsOf(pilot).length === 1));
  says(turnsOf(pilot)[0], 'first-end', 'second-end', 'added-end');
});

test('a pilot is not left waiting when the task it added cannot start', { timeout: 30_000 }, async () => {
  const pilot = await idlePilot();
  const first = plan(pilot, 'first');
  const running = plan(pilot, 'running');
  close(first, pilot, 'first-end');
  plan(pilot, 'added behind the other', { deps: [running] });
  await flushed();
  assert.equal(turnsOf(pilot).length, 0);
  // A person stops it: no recap leaves, and what was added now waits for ever.
  dbApi.updateTaskStatus(running, 'BLOCKED', { blockedReason: 'stopped', byPerson: true });
  restart();
  assert.ok(await until(() => turnsOf(pilot).length === 1), 'nothing moves any more');
  says(turnsOf(pilot)[0], 'first-end');
});

test('the task that carries the pilot itself does not hold the returns it waits for', { timeout: 30_000 }, async () => {
  const pilot = await idlePilot();
  const own = plan(pilot, 'the whole plan');
  dbApi.assignTaskMission(own, pilot);
  dbApi.updateTaskStatus(own, 'IN_PROGRESS');
  const other = plan(pilot, 'other part');
  close(plan(pilot, 'part'), pilot, 'part-end');
  await flushed();
  assert.equal(turnsOf(pilot).length, 0, 'the other part runs');
  close(other, pilot, 'other-end');
  assert.ok(await until(() => turnsOf(pilot).length === 1), 'only the pilot is left, and it waits for these');
  says(turnsOf(pilot)[0], 'part-end', 'other-end');
});

test('two series of one pilot do not wait for each other', { timeout: 30_000 }, async () => {
  const pilot = await idlePilot();
  const seriesId = randomUUID();
  plan(pilot, 'long work of the first series');
  const other = plan(pilot, 'second series, part one', { seriesId });
  const last = plan(pilot, 'second series, part two', { seriesId });
  assert.notEqual(dbApi.getTask(other)?.series_id, pilot);
  close(other, pilot, 'other-one');
  await flushed();
  assert.equal(turnsOf(pilot).length, 0, 'its own series still runs');
  close(last, pilot, 'other-two');
  assert.ok(await until(() => turnsOf(pilot).length === 1), 'the first series runs on, the second is over');
  says(turnsOf(pilot)[0], 'other-one', 'other-two');
});

for (const [what, rest] of [
  ['a documentation task', { type: 'doc' }],
  ['a task planned for later', { scheduledAt: Date.now() + 86_400_000 }],
] as const) {
  test(`${what} is not worth keeping a result from the pilot`, { timeout: 30_000 }, async () => {
    const pilot = await idlePilot();
    plan(pilot, 'rest', rest);
    close(plan(pilot, 'only task'), pilot, 'only-end');
    assert.ok(await until(() => turnsOf(pilot).length === 1));
    says(turnsOf(pilot)[0], 'only-end');
  });
}

test('an independent end that leaves something to do wakes the pilot while the series runs', { timeout: 30_000 }, async () => {
  const pilot = await idlePilot();
  plan(pilot, 'still to run');
  close(plan(pilot, 'second look', { type: 'review' }), pilot, 'verdict: changes_requested');
  assert.ok(await until(() => turnsOf(pilot).length === 1), 'a refused review is a decision');
  endTurn(pilot);
  await flushed();

  // Its merge is the pilot's to create, and no batch recap will ask for it.
  const part = plan(pilot, 'part to merge by hand', { type: 'code', pipeline: 'code-group' });
  dbApi.setTaskWorktree(part, `${process.env.TIMON_HOME}/gone`, 'feat/part', 'main');
  close(part, pilot, 'unmerged-end');
  assert.ok(await until(() => turnsOf(pilot).length === 2), 'nobody else will merge that branch');
  says(turnsOf(pilot)[1], 'unmerged-end');
  endTurn(pilot);
  await flushed();

  const base = plan(pilot, 'base');
  const after = plan(pilot, 'after the base', { deps: [base] });
  close(base, pilot, 'base-end');
  close(after, pilot, 'after-end');
  assert.ok(await until(() => turnsOf(pilot).length === 3), 'a plan that reached its end is not independent');
  says(turnsOf(pilot)[2], 'base-end', 'after-end');
});

test('a chain broken between code and review wakes the pilot, though its batch and its plan look alive', { timeout: 30_000 }, async () => {
  const pilot = await idlePilot();
  const groupId = randomUUID();
  plan(pilot, 'batch sibling', { groupId });
  const code = plan(pilot, 'orphan code', { type: 'code', pipeline: 'full', groupId });
  // A branch with no repository behind it: the daemon cannot create the review.
  dbApi.setTaskWorktree(code, `${process.env.TIMON_HOME}/gone`, 'feat/orphan', 'main');
  plan(pilot, 'planned after it', { deps: [code], groupId });
  close(code, pilot, 'orphan-report');
  assert.ok(await until(() => turnsOf(pilot).length === 1), 'nobody else will notice that chain');
  assert.match(turnsOf(pilot)[0]!, /orphan-report/);
});

test('a refused review wakes the pilot inside an active batch', { timeout: 30_000 }, async () => {
  const pilot = await idlePilot();
  const groupId = randomUUID();
  plan(pilot, 'batch sibling', { groupId });
  close(plan(pilot, 'second look', { type: 'review', groupId }), pilot, 'verdict: changes_requested');
  assert.ok(await until(() => turnsOf(pilot).length === 1), 'the verdict is a decision');
});

test('a blocked task wakes the pilot, and takes along what was held', { timeout: 30_000 }, async () => {
  const pilot = await idlePilot();
  plan(pilot, 'still to run');
  const stuck = plan(pilot, 'stuck');
  close(plan(pilot, 'notes', { type: 'doc' }), pilot, 'notes-report');
  dbApi.updateTaskStatus(stuck, 'BLOCKED', { blockedReason: 'API key missing' });
  assert.ok(await until(() => turnsOf(pilot).length === 1), 'a block is a decision');
  assert.match(turnsOf(pilot)[0]!, /API key missing/);
  assert.match(turnsOf(pilot)[0]!, /notes-report/);
});

test('what is held leaves once the rest of the series waits behind a blocked task', { timeout: 30_000 }, async () => {
  const pilot = await idlePilot();
  const blocked = plan(pilot, 'stuck');
  const running = plan(pilot, 'running');
  plan(pilot, 'behind the stuck one', { deps: [blocked] });
  close(plan(pilot, 'notes', { type: 'doc' }), pilot, 'doc-report');
  await flushed();
  assert.equal(turnsOf(pilot).length, 0, 'held while the series moves');

  // A person stops both: no return and no recap will ever come from them.
  dbApi.updateTaskStatus(blocked, 'BLOCKED', { blockedReason: 'stopped', byPerson: true });
  dbApi.updateTaskStatus(running, 'BLOCKED', { blockedReason: 'stopped', byPerson: true });
  stopWake();
  stopWake = startWake(); // stands for the 30 s sweep
  assert.ok(await until(() => turnsOf(pilot).some((t) => t.includes('doc-report'))), 'a pending task that cannot start moves nothing');
});

test('a task without a series wakes at once, and its chain holds what comes before the end', { timeout: 30_000 }, async () => {
  const pilot = await idlePilot();
  const code = plan(null, 'loose code', { type: 'code', pipeline: 'full' });
  const review = plan(null, 'loose review', { type: 'review', deps: [code] });
  close(code, pilot, 'loose-code-report');
  await flushed();
  assert.equal(turnsOf(pilot).length, 0, 'its review is on its way');
  dbApi.updateTaskStatus(review, 'BLOCKED', { blockedReason: 'stopped', byPerson: true });

  close(plan(null, 'loose chore'), pilot, 'loose-chore-report');
  assert.ok(await until(() => turnsOf(pilot).length === 1), 'no series to wait for');
  assert.match(turnsOf(pilot)[0]!, /loose-chore-report/);
  assert.match(turnsOf(pilot)[0]!, /loose-code-report/, 'nothing moves in its own chain any more either');
});

test('a decision in one series does not wake the pilot of another one of the same agent', { timeout: 30_000 }, async () => {
  const quiet = await idlePilot();
  const busy = await idlePilot();
  plan(quiet, 'still to run');
  close(plan(quiet, 'quiet notes', { type: 'doc' }), quiet, 'quiet-report');
  close(plan(busy, 'busy chore'), busy, 'busy-report');
  assert.ok(await until(() => turnsOf(busy).length === 1), 'the decision is delivered');
  await flushed();
  assert.equal(turnsOf(quiet).length, 0, 'the other pilot keeps sleeping');
  assert.ok(pendingFor('quiet-report'));
});

test('a restart keeps the held returns, however old, and delivers them with the end of the series', { timeout: 30_000 }, async () => {
  const pilot = await idlePilot();
  const last = plan(pilot, 'last');
  close(plan(pilot, 'early notes', { type: 'doc' }), pilot, 'early-report');
  await flushed();
  stopWake();
  // No mission to deliver into: only then does the two hour expiry look at a message.
  const { changes } = db.prepare(
    `UPDATE agent_messages SET created_at = created_at - 10800000, to_mission = NULL WHERE status = 'pending' AND payload LIKE '%early-report%'`,
  ).run();
  assert.equal(changes, 1);
  stopWake = startWake();
  await flushed();
  assert.ok(pendingFor('early-report'), 'neither expired nor delivered: the series still moves');
  assert.equal(turnsOf(pilot).length, 0);

  close(last, pilot, 'last-report');
  assert.ok(await until(() => turnsOf(pilot).length === 1));
  assert.match(turnsOf(pilot)[0]!, /early-report/);
  assert.match(turnsOf(pilot)[0]!, /last-report/);
});

test('a block carries only its own batch when neither has a series or a pilot mission', async () => {
  const groupId = randomUUID();
  const other = randomUUID();
  function run(group: string, title: string) {
    const taskId = plan(null, title, { groupId: group });
    const runner = randomUUID();
    dbApi.createMission(runner, WORKER, title, { channel: 'dispatcher' });
    dbApi.assignTaskMission(taskId, runner);
    dbApi.setMissionLineage(runner, { parentAgent: PILOT, taskId });
    return taskId;
  }
  for (const group of [groupId, other]) {
    plan(null, 'more to come', { groupId: group });
    dbApi.updateTaskStatus(run(group, 'first'), 'DONE', { doneComment: 'slice-' + group });
  }
  dbApi.updateTaskStatus(run(groupId, 'stuck'), 'BLOCKED', { blockedReason: 'Missing batch input' });
  const digest = () => [...children.keys()].flatMap(id => dbApi.listEvents(id))
    .find(e => e.type === 'user' && e.payload.includes('Missing batch input'))?.payload;
  assert.ok(await until(() => !!digest()), 'a new mission receives the block');
  assert.ok(digest()!.includes('slice-' + groupId), 'the earlier return travels with the block');
  assert.ok(!digest()!.includes('slice-' + other));
  assert.ok(pendingFor('slice-' + other));
});
