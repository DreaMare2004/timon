/**
 * What the `call` package serves: a call for a signed-in person holding
 * `missions:spawn`, driven by its owner alone, over missions they may read, and
 * its spoken turns written into them. Isolated TIMON_HOME, witness on
 * 127.0.0.1:0.
 */
import { createTestAccount, grantTestPermissions } from '../../tests/helpers/accounts.js';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';

process.env.TIMON_HOME = mkdtempSync(join(tmpdir(), 'timon-call-'));
await import('../../tests/helpers/paid-license.js');
process.env.TIMON_RESOURCE_GUARD_ENABLED = '0';

const { createDaemonAuthMiddleware } = await import('../plugins-bundled/http/auth.js');
const { registerRoutes: registerUserRoutes } = await import('../plugins-bundled/users/routes.js');
const { registerRoutes } = await import('../../../plugins/call/src/routes.js');
const { createCalls } = await import('../../../plugins/call/src/calls.js');
const { setPackagedStates } = await import('../kernel/module-state.js');
const { issueMissionApiToken } = await import('../users/api-tokens.js');
const { setSetting } = await import('../settings.js');
const { SESSION_COOKIE } = await import('../users/session.js');
const { dbApi } = await import('../db.js');
const { hashPassword } = await import('../users/password.js');
const { useTimon } = await import('../../../plugins/call/src/timon.js');
const { systemApi } = await import('../../tests/helpers/system-api.js');
const system = await systemApi('call');
useTimon(system);

const TOKEN = 'witness-daemon-token';

const app = express();
app.use(createDaemonAuthMiddleware({ token: TOKEN, required: true }));
app.use(express.json());
registerUserRoutes(app, { setupPolicy: 'free' });
const calls = createCalls({ voice: system.voice, changed: () => {}, live: () => {} });
registerRoutes(app, calls);

const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const { port } = server.address() as AddressInfo;
const base = `http://127.0.0.1:${port}`;
test.after(() => { server.close(); calls.dispose(); });

async function call(method: string, path: string, opts: { body?: unknown; cookie?: string; bearer?: string } = {}) {
  const headers: Record<string, string> = {};
  if (opts.body !== undefined) headers['content-type'] = 'application/json';
  if (opts.cookie) headers.cookie = `${SESSION_COOKIE}=${encodeURIComponent(opts.cookie)}`;
  if (opts.bearer) headers.authorization = `Bearer ${opts.bearer}`;
  const res = await fetch(`${base}${path}`, {
    method,
    headers,
    ...(opts.body === undefined ? {} : { body: JSON.stringify(opts.body) }),
  });
  const text = await res.text();
  return { status: res.status, text, json: text.startsWith('{') ? JSON.parse(text) as Record<string, unknown> : null, res };
}

function sessionCookie(res: Response): string {
  const line = res.headers.getSetCookie().find((l) => l.startsWith(`${SESSION_COOKIE}=`));
  assert.ok(line);
  return decodeURIComponent(line.split(';')[0]!.slice(SESSION_COOKIE.length + 1));
}

const setup = await call('POST', '/api/auth/setup', {
  body: { email: 'admin@example.com', name: 'Admin', password: 'admin-secret' },
});
assert.equal(setup.status, 201);
const admin = sessionCookie(setup.res);

async function person(name: string, ...permissions: string[]): Promise<{ id: string; cookie: string }> {
  const email = `${name}@example.com`;
  const user = createTestAccount(dbApi, { email, name, passwordHash: await hashPassword('a-long-secret'), isSuperadmin: false });
  grantTestPermissions(dbApi, user.id, permissions);
  const login = await call('POST', '/api/auth/login', { body: { email, password: 'a-long-secret' } });
  assert.equal(login.status, 200);
  return { id: user.id, cookie: sessionCookie(login.res) };
}
const eve = await person('eve', 'missions:spawn');
const mute = await person('mute', 'missions:spawn', '-missions:spawn');
dbApi.createMission('eve-mission', 'demo.agent', 'voice', undefined, eve.id);
dbApi.createMission('private-mission', 'demo.agent', 'private', undefined, null);

const ID = '00000000-0000-4000-8000-000000000000';
const engine = { pluginId: 'gpt-live', engineId: 'gpt-live' };
const asks = (missionId: string, extra: Record<string, unknown> = {}) =>
  ({ requestId: 'r1', missionId, text: 'run the tests', fallback: 'Nothing.', ...extra });
const ROUTES: Array<[string, string, unknown?]> = [
  ['GET', '/api/call/status'],
  ['POST', '/api/call', { engine }],
  ['POST', `/api/call/${ID}/conversation`, { missionId: 'eve-mission' }],
  ['POST', `/api/call/${ID}/requests`, asks('eve-mission')],
  ['GET', `/api/call/${ID}/events`],
  ['POST', `/api/call/${ID}/visibility`, { hidden: true }],
  ['POST', `/api/call/${ID}/news`, { again: 'More on that:' }],
  ['PUT', `/api/call/${ID}/news`],
  ['DELETE', `/api/call/${ID}/news`],
  ['DELETE', `/api/call/${ID}`],
  ['POST', '/api/call/diagnostics', {}],
];

test('an anonymous caller, the daemon, an agent and an account without the right are refused everywhere', async () => {
  const agent = issueMissionApiToken('eve-mission')!;
  for (const [method, path, body] of ROUTES) {
    assert.equal((await call(method, path, { body })).status, 401, `${method} ${path}`);
    assert.equal((await call(method, path, { body, bearer: TOKEN })).status, 403, `${method} ${path}`);
    assert.equal((await call(method, path, { body, bearer: agent })).status, 403, `${method} ${path}`);
    assert.equal((await call(method, path, { body, cookie: mute.cookie })).status, 403, `${method} ${path}`);
  }
});

test('GPT-Live is the chosen engine for whoever had it on, and for nobody else', async () => {
  const chosen = async () => (await call('GET', '/api/call/status', { cookie: eve.cookie })).json?.engine;
  assert.equal(await chosen(), null);
  assert.deepEqual(setSetting('TIMON_GPT_LIVE_ENABLED', '1'), { ok: true });
  assert.deepEqual(await chosen(), engine);
  setPackagedStates(new Map());
  assert.equal(await chosen(), null, 'the package was removed');
  setPackagedStates(new Map([['@timon/gpt-live', { active: true, reason: null, options: {} }]]));
  assert.deepEqual(await chosen(), engine);
  assert.deepEqual(setSetting('TIMON_GPT_LIVE_ENABLED', '0'), { ok: true });
  assert.equal(await chosen(), null);
});

test('the owner drives the call; another account, superadmin included, finds none', async () => {
  for (const body of [{}, { engine: { pluginId: 'gpt-live' } }, { engine, person: 'x' }]) {
    assert.equal((await call('POST', '/api/call', { cookie: eve.cookie, body })).status, 400);
  }
  assert.equal((await call('POST', '/api/call', { cookie: eve.cookie, body: { engine, missionId: 'private-mission' } })).status, 404);
  const started = await call('POST', '/api/call', { cookie: eve.cookie, body: { engine, missionId: 'eve-mission' } });
  assert.equal(started.status, 201);
  const url = `/api/call/${started.json?.callId as string}`;

  for (const [method, path, body] of ROUTES.filter(([, path]) => path.includes(ID))) {
    const res = await call(method, path.replace(`/api/call/${ID}`, url), { cookie: admin, body: path.endsWith('requests') ? asks('private-mission') : body });
    assert.deepEqual([res.status, res.json?.code], [404, 'call_not_found'], `${method} ${path}`);
  }

  const second = await call('POST', '/api/call', { cookie: eve.cookie, body: { engine } });
  assert.deepEqual([second.status, second.json?.code], [409, 'call_in_progress']);
  assert.deepEqual((await call('GET', `${url}/events`, { cookie: eve.cookie })).json, { events: [], ended: null });
  assert.equal((await call('GET', `${url}/events?after=-1`, { cookie: eve.cookie })).status, 400);
  assert.equal((await call('POST', `${url}/visibility`, { cookie: eve.cookie, body: { hidden: 'yes' } })).status, 400);
  assert.equal((await call('POST', `${url}/visibility`, { cookie: eve.cookie, body: { hidden: true } })).status, 204);

  const replaced = await call('POST', '/api/call', { cookie: eve.cookie, body: { engine, replace: true } });
  assert.equal(replaced.status, 201);
  assert.equal((await call('GET', `${url}/events`, { cookie: eve.cookie })).json?.ended, 'replaced');
  assert.equal((await call('DELETE', `/api/call/${replaced.json?.callId as string}`, { cookie: eve.cookie })).status, 204);
});

test('the news of a job are taken once, by the person of the call, about their own mission', async () => {
  const me = dbApi.getUserByEmail('admin@example.com')!;
  const settled = (missionId: string) => calls.jobSettled({
    missionId, job: { kind: 'task', id: `job-of-${missionId}` }, title: 'Floating sphere', outcome: 'done', merged: true, summary: null, at: Date.now(),
  });
  const started = await call('POST', '/api/call', { cookie: eve.cookie, body: { engine, missionId: 'eve-mission' } });
  const url = `/api/call/${started.json?.callId as string}`;
  const take = (body: unknown = { again: 'More on that:' }) => call('POST', `${url}/news`, { cookie: eve.cookie, body });
  for (const body of [{}, { again: '' }, { again: 'x'.repeat(201) }, { again: 'x', missionId: 'private-mission' }]) assert.equal((await take(body)).status, 400);
  settled('private-mission');
  settled('eve-mission');
  assert.deepEqual((await call('GET', `${url}/events`, { cookie: eve.cookie })).json?.events, [{ seq: 1, type: 'news' }]);
  assert.deepEqual((await take()).json, { news: [{ title: 'Floating sphere', outcome: 'done', merged: true, summary: null }] });
  assert.deepEqual((await take()).json, { news: [] });
  settled('eve-mission');
  assert.equal(((await take()).json?.news as unknown[]).length, 1);
  assert.equal((await call('PUT', `${url}/news`, { cookie: eve.cookie })).status, 204);
  assert.equal(((await take()).json?.news as unknown[]).length, 1, 'given back, it can be taken again');
  assert.equal((await call('DELETE', `${url}/news`, { cookie: eve.cookie })).status, 204);
  await call('DELETE', url, { cookie: eve.cookie });

  // A superadmin may talk about anyone's mission: its news stay with whoever it belongs to.
  const other = await call('POST', '/api/call', { cookie: admin, body: { engine, missionId: 'eve-mission' } });
  assert.equal(other.status, 201);
  settled('eve-mission');
  const theirs = `/api/call/${other.json?.callId as string}`;
  assert.deepEqual((await call('POST', `${theirs}/news`, { cookie: admin, body: { again: 'x' } })).json, { news: [] });
  await call('DELETE', theirs, { cookie: admin });

  dbApi.createMission('admin-mission', 'demo.agent', 'theirs', undefined, me.id);
  const own = await call('POST', '/api/call', { cookie: admin, body: { engine, missionId: 'admin-mission' } });
  settled('admin-mission');
  const mine = `/api/call/${own.json?.callId as string}`;
  assert.equal(((await call('POST', `${mine}/news`, { cookie: admin, body: { again: 'x' } })).json?.news as unknown[]).length, 1);
  await call('DELETE', mine, { cookie: admin });
});

test('a request is answered from a mission the caller may read, and from no other', async () => {
  const started = await call('POST', '/api/call', { cookie: eve.cookie, body: { engine } });
  const url = `/api/call/${started.json?.callId as string}`;
  const ask = (body: unknown) => call('POST', `${url}/requests`, { cookie: eve.cookie, body });
  for (const missionId of ['private-mission', 'no-such-mission']) {
    const res = await ask(asks(missionId));
    assert.deepEqual([res.status, res.json?.code], [404, 'mission_not_found'], missionId);
  }
  assert.equal((await ask(asks('eve-mission', { note: 'x' }))).status, 400);

  dbApi.insertEvent('eve-mission', 'user', { type: 'user', message: { role: 'user', content: 'run the tests' } });
  dbApi.insertEvent('eve-mission', 'assistant', { type: 'assistant', message: { content: [{ type: 'text', text: '**All** green.' }] } });
  assert.equal((await ask(asks('eve-mission', { askedMsAgo: 200 }))).status, 204);
  calls.turnEnded('eve-mission');
  // No engine here to say it: the page is asked to.
  const { json } = await call('GET', `${url}/events`, { cookie: eve.cookie });
  assert.deepEqual(json, {
    events: [{ seq: 1, type: 'utterance', utterance: { id: 'r1', kind: 'answer', text: 'All green.' }, said: false }], ended: null,
  });
  await call('DELETE', url, { cookie: eve.cookie });
});

test('a late registration acknowledges a quick answer already sent as a note, even on retry', async (t) => {
  const missionId = 'quick-mission';
  dbApi.createMission(missionId, 'demo.agent', 'quick', undefined, eve.id);
  const started = await call('POST', '/api/call', { cookie: eve.cookie, body: { engine, missionId } });
  const url = `/api/call/${started.json?.callId as string}`;
  t.after(async () => { await call('DELETE', url, { cookie: eve.cookie }); });
  dbApi.insertEvent(missionId, 'user', { type: 'user', message: { content: 'run the tests' } });
  dbApi.insertEvent(missionId, 'assistant', { type: 'assistant', message: { content: 'All green.' } });
  dbApi.insertEvent(missionId, 'result', { type: 'result' });
  calls.turnEnded(missionId);
  for (let i = 0; i < 2; i += 1) {
    const res = await call('POST', `${url}/requests`, { cookie: eve.cookie, body: asks(missionId) });
    assert.deepEqual(res.json, { noted: true });
  }
  const { json } = await call('GET', `${url}/events`, { cookie: eve.cookie });
  assert.deepEqual(json?.events, [{ seq: 1, type: 'utterance', utterance: { id: 'note-1', kind: 'note', text: 'All green.' }, said: false }]);
});

test('a call joins the mission its thread became, when the caller may read it', async () => {
  const started = await call('POST', '/api/call', { cookie: eve.cookie, body: { engine } });
  const url = `/api/call/${started.json?.callId as string}`;
  const joins = (body: unknown) => call('POST', `${url}/conversation`, { cookie: eve.cookie, body });
  const hidden = await joins({ missionId: 'private-mission' });
  assert.deepEqual([hidden.status, hidden.json?.code], [404, 'mission_not_found']);
  assert.equal((await joins({})).status, 400);

  dbApi.createMission('typed-mission', 'demo.agent', 'typed', undefined, eve.id);
  assert.equal((await joins({ missionId: 'typed-mission' })).status, 204);
  dbApi.insertEvent('typed-mission', 'user', { type: 'user', message: { role: 'user', content: 'hello' } });
  dbApi.insertEvent('typed-mission', 'assistant', { type: 'assistant', message: { content: [{ type: 'text', text: 'Hello, Eve.' }] } });
  calls.turnEnded('typed-mission');
  const { json } = await call('GET', `${url}/events`, { cookie: eve.cookie });
  assert.deepEqual((json?.events as Array<{ utterance: unknown }>).map((event) => event.utterance), [{ id: 'note-1', kind: 'note', text: 'Hello, Eve.' }]);
  await call('DELETE', url, { cookie: eve.cookie });
});

test('a playback report is logged for a signed-in person, content-free and bounded', async (t) => {
  const info = t.mock.method(console, 'info', () => {});
  const sphere = { images: 1_800, fps: 58.7, worstMs: 420, slowShare: 0.031, rung: 1, targetFps: 60, drawMs: 1.24, longTasks: 3, longTaskMs: 610 };
  const hidden = { periods: 2, seconds: 95, longestGap: 61, bytes: 380_000, energy: 1.2, playedSeconds: 94, micMuted: false };
  const report = {
    when: 'end', verdict: 'received_not_played', refusal: 'NotAllowedError',
    attached: true, paused: true, muted: false, silenced: false, readyState: 4, advancing: false,
    trackMuted: false, bytes: 4_200, energy: 0.4, spoke: true, blocked: true, seconds: 12,
    mic: 'speakerphone', inputs: ['speakerphone', 'bluetooth'], sink: 'default', visibility: 'visible', sphere: null,
  };
  const post = async (extra: Record<string, unknown> = {}) =>
    (await call('POST', '/api/call/diagnostics', { cookie: admin, body: { ...report, ...extra } })).status;
  // Nothing that could carry speech: an extra key or a free label is refused, at every level.
  for (const wrong of [
    { transcript: 'hello' }, { mic: 'Jane’s headphones' }, { sphere: { ...sphere, note: 'hello' } }, { sphere: { fps: 60 } },
    { hidden: { ...hidden, said: 'hello' } }, { hidden: { ...hidden, micMuted: 'no' } },
  ]) assert.equal(await post(wrong), 400, JSON.stringify(wrong));
  assert.equal(info.mock.callCount(), 0);

  for (const extra of [{}, { sphere }, { sphere: { ...sphere, longTasks: null, longTaskMs: null } }, { hidden }]) {
    assert.equal(await post(extra), 204);
    assert.equal(info.mock.calls.at(-1)?.arguments[0], `[call] playback: ${JSON.stringify({ ...report, ...extra })}`);
  }
  for (let i = 0; i < 20; i += 1) assert.equal(await post(), 204);
  assert.equal(info.mock.callCount(), 10);
});

test('a spoken turn is written into the mission history, without waking its agent', async () => {
  const me = dbApi.getUserByEmail('admin@example.com')!;
  const missionId = 'mission-voice-1';
  dbApi.createMission(missionId, 'demo.agent', 'voice mission', undefined, me.id);
  const body = { role: 'user', text: '  Où en est le build ?  ', startMs: 1000, endMs: 2400, clientId: 'v_1', engine: 'Acme Voice' }; // french-ok: a spoken sample

  assert.equal((await call('POST', `/api/missions/${missionId}/voice-transcript`, { body })).status, 401);
  assert.equal((await call('POST', '/api/missions/nope/voice-transcript', { cookie: admin, body })).status, 404);
  assert.equal((await call('POST', `/api/missions/${missionId}/voice-transcript`, { cookie: admin, body: { ...body, text: '   ' } })).status, 400);
  assert.equal((await call('POST', `/api/missions/${missionId}/voice-transcript`, { cookie: admin, body: { ...body, role: 'agent' } })).status, 400);
  assert.equal(dbApi.listEvents(missionId).length, 0);

  const ok = await call('POST', `/api/missions/${missionId}/voice-transcript`, { cookie: admin, body });
  assert.equal(ok.status, 201);
  const events = dbApi.listEvents(missionId);
  assert.equal(events.length, 1);
  assert.equal(events[0]!.type, 'voice_transcript');
  assert.deepEqual(JSON.parse(events[0]!.payload), {
    type: 'voice_transcript', role: 'user', text: 'Où en est le build ?', start_ms: 1000, end_ms: 2400, client_id: 'v_1', engine: 'Acme Voice', // french-ok: a spoken sample
  });
});

test('a voice turn reading out the agent answer is journaled with its relay mark', async () => {
  const me = dbApi.getUserByEmail('admin@example.com')!;
  const missionId = 'mission-voice-relay';
  dbApi.createMission(missionId, 'demo.agent', 'voice mission', undefined, me.id);
  const url = `/api/missions/${missionId}/voice-transcript`;

  const body = { role: 'voice', text: 'Done.', relay: true, engine: 'Acme Voice' };
  assert.equal((await call('POST', url, { body })).status, 401);
  assert.equal((await call('POST', url, { cookie: admin, body: { ...body, relay: 'yes' } })).status, 400);
  assert.equal(dbApi.listEvents(missionId).length, 0);

  assert.equal((await call('POST', url, { cookie: admin, body })).status, 201);
  // Only the voice can read an answer out: a user turn never carries the mark.
  assert.equal((await call('POST', url, { cookie: admin, body: { ...body, role: 'user', text: 'Thanks' } })).status, 201);
  const [voice, user] = dbApi.listEvents(missionId).map((event) => JSON.parse(event.payload) as { relay?: unknown });
  assert.equal(voice!.relay, true);
  assert.equal(user!.relay, undefined);
});

test('a turn names the engine that spoke it', async () => {
  const url = '/api/missions/eve-mission/voice-transcript';
  const write = (body: Record<string, unknown>) => call('POST', url, { cookie: eve.cookie, body: { role: 'voice', text: 'Hello.', ...body } });
  assert.equal((await write({})).status, 400);
  assert.equal((await write({ engine: ' ' })).status, 400);
  assert.equal((await write({ engine: 'Acme Voice' })).status, 201);
  assert.equal((JSON.parse(dbApi.listEvents('eve-mission').at(-1)!.payload) as { engine?: string }).engine, 'Acme Voice');
});

test('a signed-in user without the right to talk to missions is refused and writes nothing', async () => {
  const missionId = 'mission-voice-2';
  dbApi.createMission(missionId, 'demo.agent', 'someone else');
  createTestAccount(dbApi, { email: 'ada@example.com', name: 'Ada', passwordHash: await hashPassword('ada-secret'), isSuperadmin: false });
  const login = await call('POST', '/api/auth/login', { body: { email: 'ada@example.com', password: 'ada-secret' } });
  assert.equal(login.status, 200);
  const ada = sessionCookie(login.res);
  const res = await call('POST', `/api/missions/${missionId}/voice-transcript`, { cookie: ada, body: { role: 'voice', text: 'hello', engine: 'Acme Voice' } });
  assert.ok(res.status === 403 || res.status === 404, `got ${res.status}`);
  assert.equal(dbApi.listEvents(missionId).length, 0);
});
