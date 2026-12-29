/**
 * #602 — `POST /api/tasks/:id/continue` runs one more repair round for a chain
 * stopped on its review limit. Who may ask for it, what it creates, and that it
 * never starts two rounds. The whole chain on a real repository, down to the
 * merge, is in `kanban-chain-scenarios.test.ts`.
 */
import '../test-home.js';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { after, test } from 'node:test';
import express from 'express';
import { dbApi } from '../db.js';
import { decodeDaemonMessage } from '../daemon-message.js';
import { chainCapHold, runVerificationChain, VERIFICATION_MAX_ITERATIONS } from '../verification-loop.js';
import '../../tests/helpers/board.js';
import { registerRoutes } from '../../../plugins/kanban/src/routes.js';
await import('../../tests/helpers/claude-provider.js');

const OWNER = randomUUID();
const WRITE = ['kanban:read', 'kanban:write'];
const AGENT_MISSION = randomUUID();
dbApi.createMission(AGENT_MISSION, 'pilot', 'pilots the series', undefined, OWNER);
const ACTORS: Record<string, { actor: string; permissions: string[]; missionId?: string }> = {
  person: { actor: OWNER, permissions: WRITE },
  reader: { actor: OWNER, permissions: ['kanban:read'] },
  stranger: { actor: randomUUID(), permissions: WRITE },
  agent: { actor: OWNER, permissions: WRITE, missionId: AGENT_MISSION },
};

const app = express();
app.use((req, _res, next) => {
  const who = ACTORS[req.header('x-test-as') ?? ''];
  if (who) {
    req.auth = {
      kind: 'api-token', isSuperadmin: false, actorId: who.actor, permissions: who.permissions,
      ...(who.missionId ? { missionId: who.missionId } : {}),
    };
  }
  next();
});
app.use(express.json());
registerRoutes(app);
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
after(() => { server.closeAllConnections(); server.close(); });
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

type Answer = { code?: string; error?: string; task?: { id: string }; root_task_id?: string; review_task_id?: string };

async function goOn(id: string, as: string | null, body: unknown = {}): Promise<{ status: number; json: Answer }> {
  const res = await fetch(`${base}/api/tasks/${id}/continue`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(as ? { 'x-test-as': as } : {}) },
    body: JSON.stringify(body),
  });
  return { status: res.status, json: await res.json() as Answer };
}

/** A chain of `full` whose last allowed review asked for changes. */
async function cappedChain(): Promise<{ rootId: string; reviewId: string }> {
  const rootId = randomUUID();
  dbApi.createTask(rootId, 'Build the parser', 'witness', {
    ownerUserId: OWNER, type: 'code', pipeline: 'full', description: 'Brief of the parser.', baseBranch: 'main',
  });
  dbApi.setTaskWorktree(rootId, '/tmp/parser', `timon/task/${rootId}`, 'main');
  dbApi.updateTaskStatus(rootId, 'DONE', { doneComment: 'first report' });
  const reviewId = randomUUID();
  dbApi.createTask(reviewId, 'Review', 'witness', { ownerUserId: OWNER, type: 'review', deps: [rootId] });
  dbApi.setTaskVerificationMeta(reviewId, VERIFICATION_MAX_ITERATIONS, rootId);
  dbApi.updateTaskStatus(reviewId, 'DONE', { doneComment: 'verdict: changes_requested\n{"suggested_fixes":"Handle tabs."}' });
  await runVerificationChain(dbApi.getTask(reviewId)!);
  assert.equal(dbApi.getTask(rootId)?.status, 'BLOCKED');
  return { rootId, reviewId };
}

const chainOf = (rootId: string) => ({ root: dbApi.getTask(rootId), rounds: dbApi.listTasksByVerificationRoot(rootId) });

test('anonymous 401, read-only 403, another account and an unknown task 404: nothing changes', async () => {
  const { rootId } = await cappedChain();
  const before = chainOf(rootId);
  assert.equal((await goOn(rootId, null)).status, 401);
  assert.equal((await goOn(rootId, 'reader')).status, 403);
  assert.equal((await goOn(rootId, 'stranger')).status, 404);
  assert.equal((await goOn(randomUUID(), 'person')).status, 404);
  assert.equal((await goOn(rootId, 'person', { rounds: 5 })).json.code, 'task_body_invalid');
  assert.deepEqual(chainOf(rootId), before);
});

test('an agent cannot grant itself a round', async () => {
  const { rootId, reviewId } = await cappedChain();
  const before = chainOf(rootId);
  for (const id of [rootId, reviewId]) {
    const refused = await goOn(id, 'agent');
    assert.equal(refused.status, 403);
    assert.equal(refused.json.code, 'task_continue_person_only');
  }
  assert.deepEqual(chainOf(rootId), before);
});

test('one repair round, from the latest review, on the branch of the chain', async () => {
  const { rootId, reviewId } = await cappedChain();
  assert.match(dbApi.getTask(rootId)?.blocked_reason ?? '', /timon task continue TASK_ID/, 'the card says how');

  // Any task of the chain names it: here, its latest review.
  const { status, json } = await goOn(reviewId, 'person');
  assert.equal(status, 200, JSON.stringify(json));
  assert.equal(json.root_task_id, rootId);
  assert.equal(json.review_task_id, reviewId);

  const repair = dbApi.getTask(json.task?.id ?? '');
  assert.equal(repair?.status, 'PENDING');
  assert.equal(repair?.type, 'code');
  assert.equal(repair?.iteration, VERIFICATION_MAX_ITERATIONS + 1);
  assert.equal(repair?.verification_root_id, rootId);
  assert.deepEqual(JSON.parse(repair?.deps ?? '[]'), [reviewId]);
  assert.equal(repair?.branch_name, `timon/task/${rootId}`);
  assert.equal(repair?.worktree_path, '/tmp/parser');
  assert.match(repair?.description ?? '', /Brief of the parser\.[\s\S]*Handle tabs\./);

  const root = dbApi.getTask(rootId);
  assert.equal(root?.status, 'DONE', 'where the root stands while its chain runs');
  assert.equal(root?.blocked_reason, null);
  assert.equal(root?.done_comment, 'first report');
  assert.equal(chainCapHold(repair!), null, 'the dispatcher lets the round start');
});

test('asked twice at once, it starts one round', async () => {
  const { rootId } = await cappedChain();
  const answers = await Promise.all([goOn(rootId, 'person'), goOn(rootId, 'person'), goOn(rootId, 'person')]);
  assert.deepEqual(answers.map((a) => a.status).sort(), [200, 409, 409]);
  assert.equal(answers.find((a) => a.status === 409)?.json.code, 'task_continue_refused');
  assert.equal(dbApi.listTasksByVerificationRoot(rootId).filter((t) => t.type === 'code').length, 1);
});

test('a late replay of the capped review leaves the granted round alone', async () => {
  const { rootId, reviewId } = await cappedChain();
  assert.equal((await goOn(rootId, 'person')).status, 200);
  const before = chainOf(rootId);
  await runVerificationChain(dbApi.getTask(reviewId)!);
  assert.deepEqual(chainOf(rootId), before);
});

test('refused while an earlier round of the chain still writes on its branch', async () => {
  const { rootId } = await cappedChain();
  const earlier = randomUUID();
  dbApi.createTask(earlier, 'Earlier round', 'witness', { ownerUserId: OWNER, type: 'code' });
  dbApi.setTaskVerificationMeta(earlier, VERIFICATION_MAX_ITERATIONS, rootId);
  const refused = await goOn(rootId, 'person');
  assert.equal(refused.status, 409);
  assert.match(refused.json.error ?? '', new RegExp(earlier));
  assert.equal(dbApi.getTask(rootId)?.status, 'BLOCKED');
});

test('refused on a task that is not stopped on its review limit', async () => {
  const quota = randomUUID();
  dbApi.createTask(quota, 'Waits for its quota', 'witness', { ownerUserId: OWNER, type: 'code' });
  dbApi.setTaskInterrupted(quota, 'rate_limit', 'Quota reached', Date.now() + 3_600_000);
  const running = randomUUID();
  dbApi.createTask(running, 'Pending', 'witness', { ownerUserId: OWNER, type: 'code' });
  for (const id of [quota, running]) {
    const before = dbApi.getTask(id);
    const refused = await goOn(id, 'person');
    assert.equal(refused.status, 409);
    assert.equal(refused.json.code, 'task_continue_refused');
    assert.deepEqual(dbApi.getTask(id), before);
  }
});

test('a chain stopped by a step\'s visit budget is not offered a round, and is refused one', async () => {
  const { rootId } = await cappedChain();
  const code = decodeDaemonMessage(dbApi.getTask(rootId)?.blocked_reason_code)!;
  dbApi.updateTaskStatus(rootId, 'BLOCKED', {
    blockedReason: 'budget spent', blockedReasonCode: { ...code, params: { ...code.params, bound: 'visits', step: 'code' } },
  });
  assert.doesNotMatch(chainCapHold(dbApi.getTask(rootId)!)?.reason ?? '', /task continue/);
  const refused = await goOn(rootId, 'person');
  assert.equal(refused.status, 409);
  assert.match(refused.json.error ?? '', /visit budget/);
  assert.equal(dbApi.getTask(rootId)?.status, 'BLOCKED');
});
