/**
 * A delegated mission declares how its job stands (`POST /api/missions/:id/report`):
 * who may do it, when the pilot hears of it, and that it hears of it once.
 *
 * `npm test -- src/mission-report.test.ts`
 */
import { createTestAccount, grantTestPermissions } from '../tests/helpers/accounts.js';
import './test-home.js';
import '../tests/helpers/paid-license.js';
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import express from 'express';
import type { MissionOutcome } from './db.js';
import type { ReportedOutcome } from './prompt-presentation.js';
import type { RequestAuth } from './users/identity.js';

const { db, dbApi } = await import('./db.js');
await import('../tests/helpers/claude-provider.js');
const { AGENTS_DIR } = await import('./paths.js');
const {
  declareOutcome, enqueueMissionReturn, MissionReportSchema, OUTCOME_SUMMARY_MAX, reconcileMissionReturns, recordTurnInput,
} = await import('./mission-return.js');
const { missionWaitingFor, QUIET_MS } = await import('./mission-wait.js');
const { handleMissionTurnComplete } = await import('./wake.js');
const { sendAgentMessage } = await import('./agent-messages.js');
const { formatInboxDigest } = await import('./wake-digest.js');
const { originOfDigest } = await import('./user-origin.js');
const { createDaemonAuthMiddleware } = await import('./plugins-bundled/http/auth.js');
const { registerRoutes } = await import('./plugins-bundled/missions/routes.js');
const { issueMissionApiToken } = await import('./users/api-tokens.js');

const PILOT = 'mr.main';
const WORKER = 'mr.coder';
const PEER = 'mr.peer';
for (const agent of [PILOT, WORKER, PEER]) mkdirSync(join(AGENTS_DIR, agent), { recursive: true });
after(() => {
  dbApi.expirePendingMessages(db.prepare("SELECT id FROM agent_messages WHERE status = 'pending'").pluck().all() as string[]);
});

type Payload = {
  kind: string; status: string; outcome: ReportedOutcome | null; summary: string | null; final_text: string | null;
};
const inbox = db.prepare("SELECT * FROM agent_messages WHERE from_mission = ? AND to_agent = ? AND kind = 'notification' ORDER BY rowid");
type Message = { from_agent: string; payload: string; created_at: number };
const messagesOf = (id: string) => inbox.all(id, PILOT) as Message[];
const returnsOf = (id: string) => messagesOf(id).map((m) => JSON.parse(m.payload) as Payload);
const told = (id: string) => returnsOf(id).map((r) => [r.status, r.outcome, r.summary, r.final_text]);

const FROM_PILOT = { kind: 'agent' as const, from: PILOT };

/** An input opens a turn, as the launch and send paths record it. */
function opens(id: string, from: 'pilot' | 'person'): void {
  dbApi.openMissionTurn(id);
  dbApi.insertEvent(id, 'user', {
    type: 'user', message: { content: 'Go' }, ...(from === 'pilot' ? { origin: FROM_PILOT } : {}),
  });
  if (from === 'pilot') recordTurnInput(id, FROM_PILOT);
}

/** A mission the pilot delegated, in the middle of its first turn. */
function delegated(owner?: string): string {
  const id = randomUUID();
  dbApi.createMission(id, WORKER, 'Deliver the part.', { channel: 'agent' }, owner);
  dbApi.setMissionLineage(id, { parentAgent: PILOT });
  opens(id, 'pilot');
  return id;
}

/** The agent writes `text` and ends its turn, its process stays alive. */
function ends(id: string, text = 'The full report, at length.'): void {
  dbApi.insertEvent(id, 'assistant', { type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text }] } });
  dbApi.insertEvent(id, 'result', { type: 'result', subtype: 'success' });
  handleMissionTurnComplete(id);
}

function task(creatorMissionId: string): string {
  const id = randomUUID();
  dbApi.createTask(id, 'Subtask', PEER, { creatorMissionId });
  return id;
}

/** Everything that could still send a second return. */
function nothingMore(id: string, count = 1): void {
  handleMissionTurnComplete(id);
  reconcileMissionReturns();
  assert.equal(enqueueMissionReturn(id, 'terminated', true), false);
  assert.equal(enqueueMissionReturn(id, 'failed'), false);
  assert.equal(returnsOf(id).length, count);
}

const declared = (outcome: MissionOutcome, summary = 'Two lines are enough.') => ({ outcome, summary });

/* ── What the pilot hears, and when ────────────────────────────────────── */

for (const outcome of ['done', 'blocked', 'needs_decision'] as const) {
  test(`${outcome}: one return at the end of the turn, with the summary in place of the text`, () => {
    const id = delegated();
    assert.deepEqual(declareOutcome(id, declared(outcome)), { ok: true, reported: 'at_turn_end', waiting_for: 0 });
    reconcileMissionReturns();
    assert.deepEqual(returnsOf(id), [], 'the turn is still open');
    ends(id);
    assert.deepEqual(told(id), [['completed', outcome, 'Two lines are enough.', null]]);
    nothingMore(id);
  });

  test(`${outcome}: reported even when a person opened the turn`, () => {
    const id = delegated();
    ends(id, 'First part done.');
    opens(id, 'person');
    declareOutcome(id, declared(outcome));
    ends(id, 'Private answer.');
    assert.deepEqual(told(id), [
      ['completed', null, null, 'First part done.'],
      ['completed', outcome, 'Two lines are enough.', null],
    ]);
    nothingMore(id, 2);
  });
}

test('done waits for the work still running, the last declaration wins', () => {
  const id = delegated();
  const work = task(id);
  assert.deepEqual(declareOutcome(id, declared('done', 'Too early.')), { ok: true, reported: 'after_pending_work', waiting_for: 1 });
  declareOutcome(id, declared('done', 'All delivered.'));
  ends(id);
  reconcileMissionReturns();
  assert.deepEqual(returnsOf(id), []);
  dbApi.updateTaskStatus(work, 'DONE');
  reconcileMissionReturns();
  assert.deepEqual(told(id), [['completed', 'done', 'All delivered.', null]]);
  nothingMore(id);
});

for (const outcome of ['blocked', 'needs_decision'] as const) {
  test(`${outcome} leaves while other work runs, and the results of that work open a new debt`, () => {
    const id = delegated();
    const work = task(id);
    declareOutcome(id, declared(outcome));
    ends(id);
    assert.deepEqual(told(id), [['completed', outcome, 'Two lines are enough.', null]]);
    nothingMore(id);

    dbApi.updateTaskStatus(work, 'DONE');
    const result = dbApi.enqueueMessage({
      id: randomUUID(), fromMission: id, fromAgent: 'orchestrator-wake', toAgent: WORKER, toMission: id, kind: 'notification',
      payload: JSON.stringify({ kind: 'task_closed', task_id: work }),
    });
    dbApi.pickMessage(result.id);
    const origin = { kind: 'system' as const, from: 'orchestrator-wake', message_ids: [result.id] };
    dbApi.openMissionTurn(id);
    dbApi.insertEvent(id, 'user', { type: 'user', message: { content: 'Results' }, origin });
    recordTurnInput(id, origin);
    ends(id, 'Everything is in.');
    assert.deepEqual(told(id).at(-1), ['completed', null, null, 'Everything is in.']);
    nothingMore(id, 2);
  });
}

test('a job left in the background reports from the call itself', () => {
  const id = delegated();
  const work = task(id);
  ends(id, 'Started.');
  assert.deepEqual(declareOutcome(id, declared('blocked')), { ok: true, reported: 'now', waiting_for: 1 });
  assert.deepEqual(told(id), [['completed', 'blocked', 'Two lines are enough.', null]]);
  dbApi.updateTaskStatus(work, 'DONE');
  nothingMore(id);
});

test('a report after the return of the turn is refused', () => {
  const id = delegated();
  ends(id, 'Done.');
  assert.deepEqual(declareOutcome(id, declared('done')), { ok: false, reason: 'already_reported' });
  nothingMore(id);
});

test('a new instruction of the pilot cancels what was declared before it', () => {
  const id = delegated();
  declareOutcome(id, declared('done'));
  dbApi.insertEvent(id, 'user', { type: 'user', message: { content: 'One more thing' }, origin: FROM_PILOT });
  recordTurnInput(id, FROM_PILOT);
  ends(id, 'That too.');
  assert.deepEqual(told(id), [['completed', null, null, 'That too.']]);
});

type Mail = Pick<Parameters<typeof dbApi.enqueueMessage>[0], 'fromAgent' | 'kind' | 'payload'>;
const closed = (taskId: string): Mail =>
  ({ fromAgent: 'orchestrator-wake', kind: 'notification', payload: JSON.stringify({ kind: 'task_closed', task_id: taskId }) });

/** The mission reads several messages at once, as a wake delivers them. */
function reads(id: string, mails: Mail[]): void {
  const sender = randomUUID();
  dbApi.createMission(sender, PILOT, 'Delegate.', { channel: 'chat' });
  const messages = mails.map((mail) => {
    const message = dbApi.enqueueMessage({ ...mail, id: randomUUID(), fromMission: sender, toAgent: WORKER, toMission: id });
    dbApi.pickMessage(message.id);
    return message;
  });
  const origin = originOfDigest(messages);
  dbApi.openMissionTurn(id);
  dbApi.insertEvent(id, 'user', { type: 'user', message: { content: 'Digest' }, origin });
  recordTurnInput(id, origin);
}

for (const [what, mail, cancels] of [
  ['a request of the pilot', { fromAgent: PILOT, kind: 'request', payload: 'Also do B.' }, true],
  ['a note of the pilot, its name in capitals', { fromAgent: PILOT.toUpperCase(), kind: 'notification', payload: 'Also do B.' }, true],
  ['a request of another agent', { fromAgent: PEER, kind: 'request', payload: 'Also do B.' }, false],
] as const) {
  test(`a done held back, then a digest with the last result and ${what}: ${cancels ? 'cancelled' : 'kept'}`, () => {
    const id = delegated();
    const work = task(id);
    declareOutcome(id, declared('done', 'OLD summary'));
    ends(id);
    dbApi.updateTaskStatus(work, 'DONE');
    reads(id, [closed(work), mail]);
    ends(id, 'B is done, here is B.');
    assert.deepEqual(told(id), [cancels
      ? ['completed', null, null, 'B is done, here is B.'] : ['completed', 'done', 'OLD summary', null]]);
    nothingMore(id);
  });
}

/* ── The pilot replies to what it received ─────────────────────────────── */

/** `from` replies to the message `to`, as `agent_reply` and `timon msg reply` do. */
function replies(from: string, to: string, payload: string): string {
  const sender = randomUUID();
  dbApi.createMission(sender, from, 'Delegate.', { channel: 'chat' });
  return sendAgentMessage({
    id: randomUUID(), fromMission: sender, fromAgent: from, toAgent: WORKER, kind: 'response', inReplyTo: to, payload,
  }).id;
}

/** The mission receives a message, in a turn of its own or in the one already open. */
function receives(id: string, messageId: string, inOpenTurn = false): void {
  dbApi.pickMessage(messageId);
  const origin = originOfDigest([dbApi.getMessage(messageId)!]);
  if (!inOpenTurn) dbApi.openMissionTurn(id);
  dbApi.insertEvent(id, 'user', { type: 'user', message: { content: 'Reply' }, origin });
  recordTurnInput(id, origin);
}

const says = (id: string, toAgent: string, kind: 'request' | 'msg') =>
  sendAgentMessage({ id: randomUUID(), fromMission: id, fromAgent: WORKER, toAgent, kind, payload: 'Which one?' }).id;
const lastReturn = (id: string) => (messagesOf(id).at(-1) as Message & { id: string }).id;

for (const first of ['needs_decision', 'an ordinary return'] as const) {
  /** The job reported, then a person wrote. */
  const reported = (): string => {
    const id = delegated();
    if (first === 'needs_decision') declareOutcome(id, declared('needs_decision', 'Postgres or SQLite?'));
    ends(id, 'First part done.');
    assert.equal(returnsOf(id).length, 1);
    opens(id, 'person');
    return id;
  };

  test(`${first}, a person's turn, then the pilot replies to the return: one new return, with its text`, () => {
    const id = reported();
    ends(id, 'Private answer.');
    receives(id, replies(PILOT, lastReturn(id), 'Take SQLite, go on.'));
    ends(id, 'SQLite is in, job finished.');
    assert.deepEqual(told(id).slice(1), [['completed', null, null, 'SQLite is in, job finished.']]);
    nothingMore(id, 2);
    quiet(id);
    nothingMore(id, 2);
  });

  test(`${first}, then the pilot replies to it in the middle of a person's turn: a return without the text`, () => {
    const id = reported();
    receives(id, replies(PILOT, lastReturn(id), 'Take SQLite, go on.'), true);
    ends(id, 'Private answer, and SQLite is in.');
    assert.deepEqual(told(id).slice(1), [['completed', 'no_conclusion', null, null]]);
    nothingMore(id, 2);
  });

  test(`${first}, then the pilot's reply starts work: its result belongs to the pilot`, () => {
    const id = reported();
    ends(id, 'Private answer.');
    receives(id, replies(PILOT, lastReturn(id), 'Take SQLite, go on.'));
    const work = task(id);
    ends(id, 'Started.');
    reconcileMissionReturns();
    assert.equal(returnsOf(id).length, 1, 'the work runs');
    dbApi.updateTaskStatus(work, 'DONE');
    reads(id, [closed(work)]);
    ends(id, 'SQLite is in.');
    assert.deepEqual(told(id).slice(1), [['completed', null, null, 'SQLite is in.']]);
    nothingMore(id, 2);
  });
}

test('an unread reply of the pilot holds the return, and cancels what was declared before it', () => {
  const id = delegated();
  ends(id, 'First part done.');
  opens(id, 'pilot');
  declareOutcome(id, declared('done', 'OLD summary'));
  const reply = replies(PILOT, lastReturn(id), 'Take SQLite, go on.');
  ends(id, 'Second part done.');
  reconcileMissionReturns();
  assert.equal(returnsOf(id).length, 1, 'the reply opens a turn first');
  receives(id, reply);
  ends(id, 'SQLite is in.');
  assert.deepEqual(told(id).slice(1), [['completed', null, null, 'SQLite is in.']]);
  nothingMore(id, 2);
});

for (const [who, kind] of [[PILOT, 'request'], [PEER, 'request'], [PEER, 'msg']] as const) {
  test(`the answer of ${who} to a ${kind} sent in a person's turn stays in that conversation`, () => {
    const id = delegated();
    ends(id, 'First part done.');
    opens(id, 'person');
    const question = says(id, who, kind);
    ends(id, 'Private answer.');
    receives(id, replies(who, question, 'Left.'));
    ends(id, 'Private result.');
    nothingMore(id);
  });
}

test('a reply of the pilot to a message that asked nothing is an instruction', () => {
  const id = delegated();
  const note = says(id, PILOT, 'msg');
  ends(id, 'First part done.');
  opens(id, 'person');
  ends(id, 'Private answer.');
  receives(id, replies(PILOT, note, 'Go on with B.'));
  ends(id, 'B is done.');
  assert.deepEqual(told(id).slice(1), [['completed', null, null, 'B is done.']]);
  nothingMore(id, 2);
});

/* ── Death and restart ─────────────────────────────────────────────────── */

test('declared, then the process dies in the same turn: one return, with the outcome and the failure', () => {
  const id = delegated();
  task(id);
  declareOutcome(id, declared('done'));
  dbApi.finishMission(id, 'failed', 1);
  assert.equal(enqueueMissionReturn(id, 'failed'), true);
  assert.deepEqual(told(id), [['failed', 'done', 'Two lines are enough.', null]]);
  nothingMore(id);
});

test('declared, reported, then the process dies: nothing more', () => {
  const id = delegated();
  declareOutcome(id, declared('done'));
  ends(id);
  dbApi.finishMission(id, 'terminated', 0);
  nothingMore(id);
});

test('a declaration survives a restart: the first sweep reports it', () => {
  const id = delegated();
  ends(id, 'First part done.');
  opens(id, 'person');
  declareOutcome(id, declared('needs_decision'));
  // The daemon stops here: only the rows are left.
  dbApi.finishMission(id, 'failed', null);
  reconcileMissionReturns();
  assert.deepEqual(told(id).slice(1), [['failed', 'needs_decision', 'Two lines are enough.', null]]);
  nothingMore(id, 2);
});

test('the sweep finds declared outcomes through its index', () => {
  const plan = db.prepare(`EXPLAIN QUERY PLAN SELECT id FROM missions WHERE (return_owed > 0 OR outcome IS NOT NULL)
    AND (return_owed <> 2 OR return_notified = 0 OR outcome IS NOT NULL)`).all() as { detail: string }[];
  assert.ok(plan.some((step) => step.detail.includes('idx_missions_return_open')), JSON.stringify(plan));
});

/* ── The safety net ────────────────────────────────────────────────────── */

const quiet = (id: string, ms = QUIET_MS + 1_000) =>
  db.prepare('UPDATE events SET timestamp = timestamp - ? WHERE mission_id = ?').run(ms, id);

/** A request of the mission that somebody took out of the inbox without a turn. */
function picked(id: string, ago: number): string {
  const question = dbApi.enqueueMessage({
    id: randomUUID(), fromMission: id, fromAgent: WORKER, toAgent: PEER, kind: 'request', payload: 'Ready?',
  });
  dbApi.pickMessage(question.id);
  db.prepare('UPDATE agent_messages SET picked_at = picked_at - ? WHERE id = ?').run(ago, question.id);
  return question.id;
}

test('a request picked without a turn holds the return for a while, not for ever', () => {
  const id = delegated();
  const question = picked(id, 0);
  ends(id, 'Asked the peer.');
  reconcileMissionReturns();
  assert.deepEqual(returnsOf(id), [], 'its answer may still come');
  db.prepare('UPDATE agent_messages SET picked_at = picked_at - ? WHERE id = ?').run(QUIET_MS + 1_000, question);
  reconcileMissionReturns();
  assert.deepEqual(told(id), [['completed', 'no_conclusion', null, 'Asked the peer.']]);
  nothingMore(id);
  assert.match(formatInboxDigest(messagesOf(id)), /job stopped without a conclusion: [\s\S]*Last message:\nAsked the peer\./);
});

test('a request a turn received holds the return as long as its answer is due', () => {
  const id = delegated();
  const question = picked(id, 10 * QUIET_MS);
  const peer = randomUUID();
  dbApi.createMission(peer, PEER, 'Answer.', { channel: 'agent' });
  db.prepare('INSERT INTO agent_request_deliveries (request_id, mission_id, event_id) VALUES (?, ?, 1)').run(question, peer);
  ends(id, 'Asked the peer.');
  quiet(id);
  reconcileMissionReturns();
  assert.deepEqual(returnsOf(id), []);
});

test('an answer to a request given up on reopens the job', () => {
  const id = delegated();
  const question = picked(id, QUIET_MS + 1_000);
  ends(id, 'Asked the peer.');
  assert.deepEqual(told(id), [['completed', null, null, 'Asked the peer.']], 'nothing holds the turn that ends later');
  const answer = dbApi.enqueueMessage({
    id: randomUUID(), fromMission: id, fromAgent: PEER, toMission: id, toAgent: WORKER, kind: 'response',
    inReplyTo: question, payload: 'Yes',
  });
  dbApi.pickMessage(answer.id);
  const origin = { kind: 'agent' as const, from: PEER, message_ids: [answer.id] };
  dbApi.openMissionTurn(id);
  dbApi.insertEvent(id, 'user', { type: 'user', message: { content: 'Yes' }, origin });
  recordTurnInput(id, origin);
  ends(id, 'Peer is ready.');
  assert.deepEqual(told(id).at(-1), ['completed', null, null, 'Peer is ready.']);
});

for (const cut of [false, true]) {
  test(`a stuck job a person took further is reported once it is quiet${cut ? ', across a restart' : ''}`, () => {
    const id = delegated();
    declareOutcome(id, declared('needs_decision'));
    ends(id);
    opens(id, 'person');
    reconcileMissionReturns();
    quiet(id);
    reconcileMissionReturns();
    assert.equal(returnsOf(id).length, 1, 'the turn is open');
    ends(id, 'Private answer.');
    reconcileMissionReturns();
    assert.equal(returnsOf(id).length, 1, 'the person may go on');
    if (cut) dbApi.finishMission(id, 'terminated', null);
    quiet(id);
    reconcileMissionReturns();
    assert.deepEqual(told(id).slice(1), [['completed', 'no_conclusion', null, null]]);
    nothingMore(id, 2);
    const digest = formatInboxDigest(messagesOf(id).slice(1));
    assert.match(digest, /Stopped without a conclusion/);
    assert.ok(digest.includes(`timon status ${id}`));
    assert.doesNotMatch(digest, /Private/);
  });
}

/** A stuck job creates a task for a person, whose result it then handles. */
function stuckThenPrivateResult(): string {
  const id = delegated();
  declareOutcome(id, declared('blocked'));
  ends(id);
  opens(id, 'person');
  const work = task(id);
  ends(id, 'Private answer.');
  dbApi.updateTaskStatus(work, 'DONE');
  reads(id, [closed(work)]);
  ends(id, 'Private result.');
  return id;
}

test('the result of what a person asked a stuck job stays private, the net reports the job once', () => {
  const id = stuckThenPrivateResult();
  nothingMore(id);
  quiet(id);
  reconcileMissionReturns();
  assert.deepEqual(told(id).slice(1), [['completed', 'no_conclusion', null, null]]);
  nothingMore(id, 2);
  assert.doesNotMatch(formatInboxDigest(messagesOf(id)), /Private/);
});

test('nor does it leave with a later instruction the agent answers without a word', () => {
  const id = stuckThenPrivateResult();
  opens(id, 'pilot');
  dbApi.insertEvent(id, 'result', { type: 'result', subtype: 'success' });
  handleMissionTurnComplete(id);
  assert.deepEqual(told(id).slice(1), [['completed', 'no_conclusion', null, null]]);
  nothingMore(id, 2);
});

test('a stuck job is not reported again while its pilot thinks, nor while work runs', () => {
  const id = delegated();
  declareOutcome(id, declared('blocked'));
  ends(id);
  quiet(id);
  reconcileMissionReturns();
  assert.equal(returnsOf(id).length, 1, 'the pilot has the last word');
  opens(id, 'person');
  const work = task(id);
  ends(id, 'Private answer.');
  quiet(id);
  reconcileMissionReturns();
  assert.equal(returnsOf(id).length, 1);
  dbApi.updateTaskStatus(work, 'DONE');
  reconcileMissionReturns();
  assert.deepEqual(told(id).at(-1), ['completed', 'no_conclusion', null, null]);
  nothingMore(id, 2);
});

test('a person talking to a job that already reported owes the pilot nothing', () => {
  const id = delegated();
  ends(id, 'Done.');
  opens(id, 'person');
  ends(id, 'Private answer.');
  quiet(id);
  nothingMore(id);
});

test('a job that ends on a person\'s turn, or without a word, is not taken for a success', () => {
  const id = delegated();
  const work = task(id);
  ends(id, 'Started.');
  opens(id, 'person');
  ends(id, 'Private answer.');
  dbApi.updateTaskStatus(work, 'DONE');
  reconcileMissionReturns();
  const silent = delegated();
  dbApi.insertEvent(silent, 'result', { type: 'result', subtype: 'success' });
  handleMissionTurnComplete(silent);
  for (const mission of [id, silent]) {
    assert.deepEqual(told(mission), [['completed', 'no_conclusion', null, null]]);
    nothingMore(mission);
  }
});

/* ── What the pilot reads ──────────────────────────────────────────────── */

test('the digest is short: outcome, summary and the command that opens the full report', () => {
  const id = delegated();
  declareOutcome(id, declared('needs_decision', 'Postgres or SQLite? I recommend SQLite.'));
  ends(id, 'x'.repeat(5_000));
  const digest = formatInboxDigest(messagesOf(id));
  assert.match(digest, /job needs a decision: mission /);
  assert.match(digest, /Summary: Postgres or SQLite\? I recommend SQLite\./);
  assert.ok(digest.includes(`Full report: timon status ${id}`));
  assert.doesNotMatch(digest, /Mission ended|xxx/);
  assert.ok(digest.length < 400, `${digest.length} characters`);
});

test('the digest still says that the process broke down', () => {
  const id = delegated();
  declareOutcome(id, declared('done'));
  enqueueMissionReturn(id, 'failed');
  assert.match(formatInboxDigest(messagesOf(id)), /job done: [\s\S]*Mission ended \(failed\)\./);
});

/* ── Who may declare ───────────────────────────────────────────────────── */

test('the body takes an outcome and a short summary, nothing else', () => {
  const ok = (body: unknown) => MissionReportSchema.safeParse(body).success;
  assert.ok(ok({ outcome: 'done', summary: 'x'.repeat(OUTCOME_SUMMARY_MAX) }));
  for (const body of [
    {}, { outcome: 'done' }, { summary: 'Hi' }, { outcome: 'finished', summary: 'Hi' }, { outcome: 'done', summary: '  ' },
    { outcome: 'done', summary: 'x'.repeat(OUTCOME_SUMMARY_MAX + 1) }, { outcome: 'done', summary: 'Hi', mission_id: 'other' },
  ]) assert.ok(!ok(body), JSON.stringify(body).slice(0, 80));
});

const alice = createTestAccount(dbApi, { email: 'report-alice@example.com', name: 'Alice', passwordHash: 'x', isSuperadmin: false });
const bob = createTestAccount(dbApi, { email: 'report-bob@example.com', name: 'Bob', passwordHash: 'x', isSuperadmin: false });
for (const user of [alice, bob]) grantTestPermissions(dbApi, user.id, ['missions:spawn', 'missions:read']);

const DAEMON_TOKEN = 'daemon-test-token';
const app = express();
app.use((req, res, next) => {
  if (req.header('x-test-session')) {
    req.auth = { kind: 'session', user: alice, isSuperadmin: true } satisfies RequestAuth;
    next();
    return;
  }
  createDaemonAuthMiddleware({ token: DAEMON_TOKEN, required: true })(req, res, next);
});
app.use(express.json());
registerRoutes(app);
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
after(() => { server.close(); });
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

async function send(id: string, headers: Record<string, string>, body: unknown = declared('done')) {
  const res = await fetch(`${base}/api/missions/${id}/report`, {
    method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body),
  });
  return { status: res.status, json: await res.json() as Record<string, unknown> };
}
const bearer = (token: string) => ({ authorization: `Bearer ${token}` });

test('the mission closes its own job with its own token', async () => {
  const id = delegated(alice.id);
  const r = await send(id, bearer(issueMissionApiToken(id)));
  assert.deepEqual([r.status, r.json], [200, { outcome: 'done', reported: 'at_turn_end', waiting_for: 0 }]);
  ends(id);
  assert.equal(returnsOf(id).length, 1);
});

test('nobody else closes it: anonymous, another mission, a session, the daemon token', async () => {
  const id = delegated(alice.id);
  const sibling = delegated(alice.id);
  const foreign = delegated(bob.id);
  assert.equal((await send(id, {})).status, 401);
  assert.equal((await send(id, bearer('not-a-token'))).status, 401);
  assert.equal((await send(id, bearer(issueMissionApiToken(sibling)))).status, 403);
  assert.equal((await send(id, bearer(issueMissionApiToken(foreign)))).status, 404);
  assert.equal((await send(id, { 'x-test-session': '1' })).status, 403);
  assert.equal((await send(id, bearer(DAEMON_TOKEN))).status, 403);
  assert.equal(dbApi.getMission(id)?.outcome, null, 'no refusal leaves a declaration');
});

test('a bad body is a 400, a mission that has another way to close is told which one', async () => {
  const id = delegated(alice.id);
  assert.equal((await send(id, bearer(issueMissionApiToken(id)), { outcome: 'ok', summary: 'Hi' })).status, 400);

  const work = randomUUID();
  dbApi.createTask(work, 'Kanban work', WORKER);
  const onTask = randomUUID();
  dbApi.createMission(onTask, WORKER, 'Work.', { channel: 'dispatcher', taskId: work }, alice.id);
  db.prepare('UPDATE missions SET task_id = ? WHERE id = ?').run(work, onTask);
  const refused = await send(onTask, bearer(issueMissionApiToken(onTask)));
  assert.equal(refused.status, 409);
  assert.match(String(refused.json.error), /kanban_mark_as_done/);

  const chat = randomUUID();
  dbApi.createMission(chat, WORKER, 'Hello', { channel: 'chat' }, alice.id);
  assert.match(String((await send(chat, bearer(issueMissionApiToken(chat)))).json.error), /no agent delegated/);
});

test('a job that waits on a stuck child is not held by it', () => {
  const id = delegated();
  const child = randomUUID();
  dbApi.createMission(child, PEER, 'Check', { channel: 'agent' });
  dbApi.setMissionLineage(child, { parentMissionId: id, parentAgent: WORKER });
  dbApi.openMissionTurn(child);
  const origin = { kind: 'agent' as const, from: WORKER };
  dbApi.insertEvent(child, 'user', { type: 'user', message: { content: 'Check' }, origin });
  recordTurnInput(child, origin);
  const work = task(child);
  declareOutcome(child, declared('blocked'));
  dbApi.insertEvent(child, 'result', { type: 'result', subtype: 'success' });
  handleMissionTurnComplete(child);
  const [delivery] = missionWaitingFor(id).filter((reason) => reason.kind === 'return');
  assert.ok(delivery, 'the outcome of the child is in the inbox');
  dbApi.pickMessage(delivery.id);
  assert.deepEqual(missionWaitingFor(id), [{ kind: 'mission', id: child }], 'the rest of its work still counts');
  dbApi.updateTaskStatus(work, 'DONE');
  assert.deepEqual(missionWaitingFor(id), []);
});
