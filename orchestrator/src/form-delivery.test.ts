/**
 * A person who writes while a form holds the turn sets it aside, and their
 * message goes through at once, once, in order. Nobody else closes a form, and
 * no message ever answers an Allow/Deny card.
 */
import './test-home.js';
import '../tests/helpers/trusted-members.js';
import '../tests/helpers/paid-license.js';
import '../tests/helpers/no-load-gate.js';
import assert from 'node:assert/strict';
import { after, afterEach, test } from 'node:test';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { createTestAccount, grantTestPermissions } from '../tests/helpers/accounts.js';

const { emit, finishTurn, launches, LIVE, ONE_SHOT, until } = await import('../tests/helpers/fake-cli.js');
const { getTurnState, killAgent, sendToAgent, spawnAgent, upsertAgent } = await import('./agent.js');
const { dbApi } = await import('./db.js');
const { DENY_REASONS, expirePendingForMission, listPending, requestPermission } = await import('./permissions.js');
const { registerRoutes } = await import('./plugins-bundled/missions/routes.js');

for (const backend of [LIVE, ONE_SHOT]) {
  upsertAgent({ name: `form.${backend}`, system_prompt: 'Test agent.',
    config: { cwd: process.env.TIMON_HOME, backend, skills: [], mcp_servers: [], memory_scope: 'NONE' } });
}
const person = (name: string) => {
  const user = createTestAccount(dbApi, { email: `${name}@example.com`, name, passwordHash: 'x' });
  grantTestPermissions(dbApi, user.id, ['missions:spawn', 'missions:kill']);
  return user;
};
const ada = person('ada');
const bob = person('bob');

const app = express();
app.use((req, _res, next) => {
  const who = req.header('x-who');
  if (who === 'daemon') req.auth = { kind: 'daemon-token', user: null, isSuperadmin: true };
  else if (who?.startsWith('mission:')) {
    req.auth = { kind: 'api-token', user: ada, isSuperadmin: false, permissions: ['missions:spawn'], missionId: who.slice(8) };
  } else req.auth = { kind: 'session', user: who === 'bob' ? bob : ada, isSuperadmin: false };
  next();
});
app.use(express.json({ limit: '5mb' }));
/** The messages in the order the daemon received them. */
const arrived: string[] = [];
app.use((req, _res, next) => {
  if (req.path.endsWith('/send')) arrived.push(String(req.body.input));
  next();
});
registerRoutes(app);
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
after(() => { server.closeAllConnections(); server.close(); });

async function post(path: string, body: unknown, who = 'ada') {
  const res = await fetch(`${base}${path}`, {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-who': who }, body: JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() as Record<string, unknown> };
}

const started: string[] = [];
const waiting: Promise<unknown>[] = [];
/** A card left open would hold its request, and the process, past the test. */
afterEach(async () => {
  for (const id of started.splice(0)) {
    expirePendingForMission(id);
    killAgent(id, { source: 'test' });
  }
  await Promise.all(waiting.splice(0));
});

/** A conversation of Ada's whose agent is in the middle of a turn. */
async function conversation(backend: string): Promise<string> {
  const id = await spawnAgent(`form.${backend}`, 'Hello.', { channel: 'chat' }, { explicitResume: null, ownerUserId: ada.id });
  started.push(id);
  emit(id, { type: 'system', payload: { subtype: 'init', session_id: `session-${id}` } });
  await until(() => dbApi.getMission(id)?.session_id === `session-${id}`, 'the session');
  assert.equal(getTurnState(id)?.turnActive, true);
  return id;
}

const FORM = { message: 'Before I start.', questions: [{ question: 'Which road?', options: [{ label: 'Left' }, { label: 'Right' }] }] };
let calls = 0;
/** What the MCP shim of the agent does: a tool call that waits for its result. */
function toolCall(missionId: string, tool = 'ask_user', input: unknown = FORM) {
  calls += 1;
  const known = new Set(listPending(missionId).map((card) => card.id));
  const answer = post('/api/permissions/request', {
    mission_id: missionId, agent: 'form', tool_name: tool, input, tool_use_id: `tool-${calls}`,
  }, `mission:${missionId}`).then((res) => res.body as { behavior: string; message?: string });
  waiting.push(answer);
  const card = async () => {
    const found = () => listPending(missionId).find((pending) => !known.has(pending.id));
    await until(() => !!found(), 'the card');
    return found()!;
  };
  return { answer, card };
}
const typed = (missionId: string) => dbApi.listEvents(missionId).filter((event) => event.type === 'user')
  .map((event) => (JSON.parse(event.payload) as { message: { content: string } }).message.content);
const resolved = (missionId: string) => dbApi.listEvents(missionId).filter((event) => event.type === 'permission_resolved')
  .map((event) => JSON.parse(event.payload) as { behavior: string; origin: string; resolved_by?: unknown });

test('a CLI that reads its input between two steps gets the message, and the form is set aside', async () => {
  const id = await conversation(LIVE);
  const form = toolCall(id);
  assert.equal((await form.card()).form_message, 'Before I start.', 'a voice reads it before the questions');

  assert.equal((await post(`/api/agents/${id}/send`, { input: 'Forget it, look at the logs.' })).status, 200);
  assert.deepEqual(await form.answer, { behavior: 'deny', message: DENY_REASONS.formSetAside });
  assert.deepEqual(typed(id).slice(1), ['Forget it, look at the logs.']);
  assert.deepEqual(resolved(id).map(({ behavior, origin, resolved_by }) => ({ behavior, origin, resolved_by })),
    [{ behavior: 'deny', origin: 'user_message', resolved_by: { kind: 'user', id: ada.id } }]);
  const order = dbApi.listEvents(id).map((event) => event.type);
  assert.ok(order.lastIndexOf('user') < order.indexOf('permission_resolved'), 'already on its input when the call returns');
});

test('a CLI that reads nothing during its turn finds the message in the result of its call', async () => {
  const id = await conversation(ONE_SHOT);
  const form = toolCall(id);
  await form.card();
  const before = launches.length;

  assert.equal((await post(`/api/agents/${id}/send`, { input: 'Forget it, look at the logs.' })).status, 200);
  const result = await form.answer;
  assert.equal(result.behavior, 'deny');
  assert.match(result.message ?? '', /did not answer the form[^]*Forget it, look at the logs\.$/);
  assert.deepEqual(typed(id).slice(1), ['Forget it, look at the logs.'], 'in the thread, once');
  assert.equal(launches.length, before, 'the turn goes on, no new process');
  assert.equal(getTurnState(id)?.turnActive, true);
});

test('an image cannot travel in a result: the turn is redirected with it', async () => {
  const id = await conversation(ONE_SHOT);
  const form = toolCall(id);
  await form.card();
  const before = launches.length;
  const images = [{ media_type: 'image/png', data: 'iVBORw0KGgo=' }];
  assert.equal((await post(`/api/agents/${id}/send`, { input: 'Look at this.', images })).status, 200);
  assert.equal((await form.answer).message, DENY_REASONS.formSetAside);
  assert.deepEqual(launches.slice(before).map(({ message, resume }) => ({ message, resume })),
    [{ message: 'Look at this.', resume: `session-${id}` }]);
});

test('two messages at once, to a CLI that reads during its turn: each once, in the order they came', async () => {
  const id = await conversation(LIVE);
  const form = toolCall(id);
  await form.card();
  arrived.length = 0;
  const [first, second] = await Promise.all([
    post(`/api/agents/${id}/send`, { input: 'one' }),
    post(`/api/agents/${id}/send`, { input: 'two' }),
  ]);
  assert.deepEqual([first.status, second.status], [200, 200]);
  await form.answer;
  assert.equal(arrived.length, 2);
  assert.deepEqual(typed(id).slice(1), arrived);
  assert.equal(resolved(id).length, 1);
});

test('two messages in a row, one process per turn: the second is refused, and taken when the turn ends', async () => {
  const id = await conversation(ONE_SHOT);
  const form = toolCall(id);
  await form.card();
  const before = launches.length;
  // What the chat and a call both do: the oldest first, kept while the daemon says 409, sent again after the turn.
  const queue = ['one', 'two'];
  const drain = async () => {
    const statuses: number[] = [];
    while (queue.length > 0) {
      const { status } = await post(`/api/agents/${id}/send`, { input: queue[0] });
      statuses.push(status);
      if (status !== 200) break;
      queue.shift();
    }
    return statuses;
  };
  assert.deepEqual(await drain(), [200, 409]);
  assert.match((await form.answer).message ?? '', /one$/, 'the first releases the call');
  assert.deepEqual(typed(id).slice(1), ['one']);
  assert.equal(launches.length, before);

  await finishTurn(id, 'Done with one.');
  assert.deepEqual(await drain(), [200]);
  assert.deepEqual(typed(id).slice(1), ['one', 'two'], 'each once, in order');
  assert.deepEqual(launches.slice(before).map(({ message, resume }) => ({ message, resume })),
    [{ message: 'two', resume: `session-${id}` }]);
  assert.equal(resolved(id).length, 1);
});

test('"send now" releases the form the same way, without stopping the turn', async () => {
  const id = await conversation(ONE_SHOT);
  const form = toolCall(id);
  await form.card();
  const before = launches.length;
  const answered = await post(`/api/missions/${id}/steer`, { input: 'This way instead.' });
  assert.deepEqual([answered.status, answered.body.ok], [200, true]);
  assert.match((await form.answer).message ?? '', /This way instead\.$/);
  assert.equal(launches.length, before);
});

test('a click that comes after the release changes nothing', async () => {
  const id = await conversation(LIVE);
  const form = toolCall(id);
  const card = await form.card();
  await post(`/api/agents/${id}/send`, { input: 'Never mind.' });
  await form.answer;
  const late = await post(`/api/permissions/${card.id}/resolve`, {
    behavior: 'allow', mission_id: id, updatedInput: { ...FORM, answers: { 'Which road?': 'Left' } }, origin: 'ui_form_submit',
  });
  assert.deepEqual([late.status, late.body.code], [404, 'permission_request_gone']);
  assert.equal(resolved(id).length, 1);
  assert.deepEqual(typed(id).slice(1), ['Never mind.']);
});

test('nothing but a person closes a form', async () => {
  const id = await conversation(LIVE);
  const other = await conversation(LIVE);
  const form = toolCall(id);
  const card = await form.card();
  const waits = (what: string) => assert.deepEqual(listPending(id).map((pending) => pending.id), [card.id], what);

  // A mission's return, a wake: the daemon's own turns, which name their sender.
  await sendToAgent(id, 'A mission came back.', undefined, { kind: 'agent', from: 'form.other', mission_id: other });
  waits('an automatic return');
  assert.equal((await post(`/api/agents/${id}/send`, { input: 'From an agent.' }, `mission:${other}`)).status, 200);
  waits('another agent');
  assert.equal((await post(`/api/agents/${id}/send`, { input: 'From a script.' }, 'daemon')).status, 200);
  waits('the daemon token');
  assert.equal((await post(`/api/agents/${id}/send`, { input: 'From somebody else.' }, 'bob')).status, 404);
  assert.equal((await post(`/api/permissions/${card.id}/resolve`, { behavior: 'deny', mission_id: id }, 'bob')).status, 404);
  waits('another account');
  assert.equal(resolved(id).length, 0);
});

test('a message is never the answer of an Allow/Deny card', async () => {
  const id = await conversation(LIVE);
  const consent = toolCall(id, 'Bash', { command: 'git push' });
  const card = await consent.card();
  const form = toolCall(id);
  await form.card();
  assert.equal((await post(`/api/agents/${id}/send`, { input: 'Yes, go ahead.' })).status, 200);
  await form.answer;
  assert.deepEqual(listPending(id).map((pending) => pending.id), [card.id], 'the form is gone, the consent still waits');
});

test('a form whose waiter does not relay the refusal leaves the message out of it', async () => {
  const id = await conversation(ONE_SHOT);
  const asked = requestPermission({ mission_id: id, agent: 'form', tool_name: 'ask_user', input: FORM, tool_use_id: 'native-1' });
  const before = launches.length;
  assert.equal((await post(`/api/agents/${id}/send`, { input: 'Something else.' })).status, 200);
  assert.deepEqual(await asked, { behavior: 'deny', message: DENY_REASONS.formSetAside });
  assert.equal(launches.length, before + 1, 'the turn restarts on the message');
  assert.deepEqual(typed(id).slice(1), ['Something else.']);
});
