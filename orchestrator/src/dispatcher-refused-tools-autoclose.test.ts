/**
 * Issue #687, second part: a task whose mission was refused tools and ended
 * without the agent closing it goes BLOCKED with those tools named, never DONE.
 * Without a refusal the automatic close is unchanged, and a task the agent
 * closed itself keeps its status whatever was refused on the way.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

process.env.TIMON_HOME = mkdtempSync(join(tmpdir(), 'timon-refused-tools-test-'));

const { dbApi } = await import('./db.js');
const { bus } = await import('./bus.js');
const { watchMissionComplete, reconcileOrphanedTasks } = await import('./dispatcher.js');
const { expirePendingForMission, listPending, requestPermission, resolvePermission } = await import('./permissions.js');

function dispatched(): { taskId: string; missionId: string } {
  const taskId = randomUUID();
  const missionId = randomUUID();
  dbApi.createTask(taskId, 'write the report', 'p.coder', { type: 'chore' });
  dbApi.createMission(missionId, 'p.coder', 'write the report', { channel: 'dispatcher' });
  dbApi.setMissionLineage(missionId, { taskId });
  dbApi.assignTaskMission(taskId, missionId);
  return { taskId, missionId };
}

function completes(missionId: string): void {
  const reason = dbApi.finishMission(missionId, 'completed', 0);
  bus.publish({ kind: 'mission_complete', missionId, status: 'completed', exitCode: 0, reason });
}

function refusedByMode(missionId: string, toolName: string): void {
  dbApi.insertEvent(missionId, 'permission_mode_refused', {
    mode: 'acceptEdits', tool_name: toolName, tool_use_id: randomUUID(),
  });
}

/** A card as `requestPermission` leaves it: the tool is named by the request, never by what settles it. */
function card(missionId: string, toolName: string): string {
  const id = randomUUID();
  dbApi.insertEvent(missionId, 'permission_request', { id, tool_name: toolName, input: {}, tool_use_id: randomUUID() });
  return id;
}

function expires(missionId: string, id: string, origin: string): void {
  dbApi.insertEvent(missionId, 'permission_expired', { id, behavior: 'expired', origin });
}

function withWatcher(run: () => void): void {
  const stop = watchMissionComplete();
  try { run(); } finally { stop(); }
}

/** BLOCKED for a reason of its own: no system death, so nothing requeues it. */
function assertBlockedOn(taskId: string, reason: RegExp): void {
  const task = dbApi.getTask(taskId);
  assert.equal(task?.status, 'BLOCKED');
  assert.match(task?.blocked_reason ?? '', /ended without closing its task/);
  assert.match(task?.blocked_reason ?? '', reason);
  assert.equal(task?.interrupted_reason, null);
  assert.equal(task?.requeue_count, 0);
  assert.equal(task?.done_comment, null);
}

test('three calls refused by the mode, no close: BLOCKED, each tool named once with its count', () => {
  withWatcher(() => {
    const { taskId, missionId } = dispatched();
    refusedByMode(missionId, 'Bash');
    refusedByMode(missionId, 'Bash');
    refusedByMode(missionId, 'WebFetch');
    completes(missionId);
    assertBlockedOn(taskId, /3 tool calls were refused .*: Bash \(2 times\), WebFetch\.$/);
    const code = JSON.parse(dbApi.getTask(taskId)?.blocked_reason_code ?? 'null') as { code: string; params: { refusal: string } };
    assert.equal(code.code, 'task_auto_close_refused');
    assert.match(code.params.refusal, /Bash \(2 times\), WebFetch/);
  });
});

test('an idle reap after the ignored closure questions reads the refusals the same way', () => {
  withWatcher(() => {
    const { taskId, missionId } = dispatched();
    refusedByMode(missionId, 'Bash');
    dbApi.setMissionClosureIgnored(missionId, true);
    dbApi.confirmClosureIgnoredReap(missionId);
    const reason = dbApi.finishMission(missionId, 'terminated', 0, 'killed');
    bus.publish({ kind: 'mission_complete', missionId, status: 'terminated', exitCode: 0, reason });
    assertBlockedOn(taskId, /1 tool call was refused .*: Bash\.$/);
  });
});

test('so does the reconciliation of an orphan', async () => {
  const { taskId, missionId } = dispatched();
  refusedByMode(missionId, 'Bash');
  dbApi.finishMission(missionId, 'completed', 0);
  await reconcileOrphanedTasks();
  assertBlockedOn(taskId, /: Bash\.$/);
});

test('a refused write into another project: BLOCKED, and the reason leaves its path out', () => {
  withWatcher(() => {
    const { taskId, missionId } = dispatched();
    dbApi.insertEvent(missionId, 'cross_project_write_refused', {
      tool_name: 'Edit', tool_use_id: randomUUID(), writes: [{ project: 'other', path: '/srv/other/notes.md' }],
    });
    completes(missionId);
    assertBlockedOn(taskId, /: Edit\.$/);
    assert.doesNotMatch(dbApi.getTask(taskId)?.blocked_reason ?? '', /notes\.md/);
  });
});

test('a card a person denied: BLOCKED, the tool read from its request', async () => {
  const stop = watchMissionComplete();
  try {
    const { taskId, missionId } = dispatched();
    const answer = requestPermission({
      mission_id: missionId, agent: 'p.coder', tool_name: 'WebFetch', input: { url: 'https://example.com' }, tool_use_id: randomUUID(),
    });
    const pending = listPending(missionId)[0];
    assert.ok(pending, 'the card is open');
    assert.ok(resolvePermission(pending.id, { behavior: 'deny', message: 'no' }, 'ui_card_deny'));
    assert.equal((await answer).behavior, 'deny');
    completes(missionId);
    assertBlockedOn(taskId, /: WebFetch\.$/);
  } finally { stop(); }
});

test('a card nobody answered in time: BLOCKED', () => {
  withWatcher(() => {
    const { taskId, missionId } = dispatched();
    expires(missionId, card(missionId, 'Bash'), 'auto_timeout');
    completes(missionId);
    assertBlockedOn(taskId, /: Bash\.$/);
  });
});

test('a card still open when the mission ends is not a refusal: DONE as before', async () => {
  const stop = watchMissionComplete();
  try {
    const { taskId, missionId } = dispatched();
    const answer = requestPermission({
      mission_id: missionId, agent: 'p.coder', tool_name: 'WebFetch', input: { url: 'https://example.com' }, tool_use_id: randomUUID(),
    });
    expirePendingForMission(missionId);
    await answer;
    const expired = dbApi.listEvents(missionId).find((e) => e.type === 'permission_expired');
    assert.match(expired?.payload ?? '', /"origin":"mission_end"/);
    completes(missionId);
    assert.equal(dbApi.getTask(taskId)?.status, 'DONE');
  } finally { stop(); }
});

test('no refusal at all: DONE as before', () => {
  withWatcher(() => {
    const { taskId, missionId } = dispatched();
    dbApi.insertEvent(missionId, 'permission_mode_allowed', { mode: 'acceptEdits', tool_name: 'Edit', tool_use_id: randomUUID() });
    dbApi.insertEvent(missionId, 'permission_resolved', { id: card(missionId, 'Bash'), behavior: 'allow' });
    completes(missionId);
    const task = dbApi.getTask(taskId);
    assert.equal(task?.status, 'DONE');
    assert.match(task?.done_comment ?? '', /auto-closed by the orchestrator/);
  });
});

test('an unanswered question, a pasted command and an expiry allowed later are not refusals', () => {
  withWatcher(() => {
    const { taskId, missionId } = dispatched();
    expires(missionId, card(missionId, 'ask_user'), 'auto_timeout');
    dbApi.insertEvent(missionId, 'permission_resolved', { id: card(missionId, 'Bash'), behavior: 'deny', choice: 'paste' });
    const late = card(missionId, 'Bash');
    expires(missionId, late, 'auto_timeout');
    dbApi.insertEvent(missionId, 'permission_late_answered', { id: late, behavior: 'allow' });
    completes(missionId);
    assert.equal(dbApi.getTask(taskId)?.status, 'DONE');
  });
});

test('a task the agent closed itself stays DONE, whatever was refused on the way', async () => {
  const stop = watchMissionComplete();
  try {
    const { taskId, missionId } = dispatched();
    refusedByMode(missionId, 'Bash');
    dbApi.updateTaskStatus(taskId, 'DONE', { doneComment: 'report written another way' });
    completes(missionId);
    await reconcileOrphanedTasks();
    const task = dbApi.getTask(taskId);
    assert.equal(task?.status, 'DONE');
    assert.equal(task?.done_comment, 'report written another way');
    assert.equal(task?.blocked_reason, null);
  } finally { stop(); }
});

test('the reason stays short: long titles are cut, tools past the fifth are counted', () => {
  withWatcher(() => {
    const { taskId, missionId } = dispatched();
    refusedByMode(missionId, `echo ${'x'.repeat(500)}\n> out.txt`);
    for (let i = 1; i <= 7; i++) refusedByMode(missionId, `tool-${i}`);
    completes(missionId);
    assertBlockedOn(taskId, /8 tool calls were refused .*x…, tool-1, tool-2, tool-3, tool-4, and 3 more\.$/);
    assert.ok((dbApi.getTask(taskId)?.blocked_reason ?? '').length < 400);
  });
});
