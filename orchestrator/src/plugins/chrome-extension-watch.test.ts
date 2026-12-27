/**
 * The page-watch routes: every refusal first (anonymous, daemon token, session,
 * another account), then the paths that must pass. Witness server on
 * 127.0.0.1:0, never :3000.
 */
import { createTestAccount } from '../../tests/helpers/accounts.js';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';

const HOME = mkdtempSync(join(tmpdir(), 'timon-chrome-ext-'));
process.env.TIMON_HOME = HOME;
process.env.TIMON_RESOURCE_GUARD_ENABLED = '0';
writeFileSync(join(HOME, 'timon.config.json'), JSON.stringify({
  version: 1,
  authThrottle: { maxAttempts: 50, windowMs: 60_000, lockoutMs: 150, maxLockoutMs: 300 },
}));

await import('../../tests/helpers/paid-license.js');
const { createDaemonAuthMiddleware } = await import('../plugins-bundled/http/auth.js');
const { registerRoutes: registerUserRoutes } = await import('../plugins-bundled/users/routes.js');
const { systemApi } = await import('../../tests/helpers/system-api.js');
(await import('../../../plugins/chrome-extension/src/timon.js')).useTimon(await systemApi('chrome-extension'));
const { registerChromeExtensionRoutes } = await import('../../../plugins/chrome-extension/src/routes.js');
const { registerWatchRoutes } = await import('../../../plugins/chrome-extension/src/watch-routes.js');
const { dbApi } = await import('../db.js');
const { hashPassword } = await import('../users/password.js');
const { SESSION_COOKIE } = await import('../users/session.js');

const TOKEN = 'witness-daemon-token';
const PASSWORD = 'super-secret';
const EXT = 'a'.repeat(32);
const EXT_ORIGIN = `chrome-extension://${EXT}`;

const app = express();
app.use(createDaemonAuthMiddleware({ token: TOKEN, required: true }));
app.use(express.json());
registerUserRoutes(app, { setupPolicy: 'free' });
registerChromeExtensionRoutes(app);
registerWatchRoutes(app);

const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const { port } = server.address() as AddressInfo;
assert.notEqual(port, 3000, 'the witness must not take the production port');
const base = `http://127.0.0.1:${port}`;
test.after(() => { server.close(); });

type Call = { status: number; json: Record<string, unknown>; res: Response };
async function call(
  method: string,
  path: string,
  opts: { body?: unknown; cookie?: string; bearer?: string; origin?: string } = {},
): Promise<Call> {
  const headers: Record<string, string> = {};
  if (opts.body !== undefined) headers['content-type'] = 'application/json';
  if (opts.cookie) headers.cookie = `${SESSION_COOKIE}=${encodeURIComponent(opts.cookie)}`;
  if (opts.bearer) headers.authorization = `Bearer ${opts.bearer}`;
  if (opts.origin) headers.origin = opts.origin;
  const res = await fetch(`${base}${path}`, { method, headers, ...(opts.body === undefined || method === 'GET' ? {} : { body: JSON.stringify(opts.body) }) });
  const text = await res.text();
  return { status: res.status, json: text ? JSON.parse(text) as Record<string, unknown> : {}, res };
}

const setup = await call('POST', '/api/auth/setup', { body: { email: 'robin@example.com', name: 'Robin', password: PASSWORD } });
assert.equal(setup.status, 201);
createTestAccount(dbApi, { email: 'bob@example.com', name: 'Bob', passwordHash: await hashPassword(PASSWORD), status: 'active' });
async function login(email: string): Promise<string> {
  const res = await call('POST', '/api/auth/login', { body: { email, password: PASSWORD } });
  assert.equal(res.status, 200);
  for (const line of res.res.headers.getSetCookie()) {
    const match = new RegExp(`^${SESSION_COOKIE}=([^;]+)`).exec(line);
    if (match?.[1]) return decodeURIComponent(match[1]);
  }
  throw new Error('no session cookie');
}
const robin = await login('robin@example.com');
const bob = await login('bob@example.com');

async function authorize(cookie: string, extensionId = EXT): Promise<{ id: string; token: string }> {
  const res = await call('POST', '/api/chrome-extension/authorize', { cookie, body: { extension_id: extensionId } });
  assert.equal(res.status, 201, JSON.stringify(res.json));
  assert.match(String(res.json.base_url), /^http:\/\/[^/]+:\d+$/, 'authorize returns the daemon address');
  return { id: String(res.json.id), token: String(res.json.token) };
}


const W = '/api/chrome-extension/watches';
const ID0 = '00000000-0000-4000-8000-000000000000';
const watchBody = (extra: Record<string, unknown> = {}) => ({
  name: 'Shoes', url: 'https://shop.example/shoes', mode: 'browser', target: 'price', selector: '#main > span.price', condition: 'below', value: '100',
  interval_min: 60, reading: { text: '120,00 €' }, ...extra,
});
type Watch = { id: string; paused: boolean; last_excerpt: string | null; last_met: boolean | null; last_error: string | null; alert: { seq: number; pending: boolean }; due: boolean };
const watchOf = (res: Call): Watch => res.json.watch as Watch;

test('anonymous callers, the daemon token and a session are refused on every watch route', async () => {
  const routes: Array<[string, string]> = [
    ['GET', W], ['POST', W], ['PATCH', `${W}/${ID0}`], ['DELETE', `${W}/${ID0}`], ['POST', `${W}/${ID0}/check`],
    ['GET', `${W}/${ID0}/history`], ['POST', `${W}/${ID0}/reading`], ['POST', `${W}/${ID0}/ack`],
  ];
  for (const [method, path] of routes) {
    assert.equal((await call(method, path, { body: {} })).status, 401, `${method} ${path} anonymous`);
    assert.equal((await call(method, path, { body: {}, bearer: TOKEN })).status, 401, `${method} ${path} daemon token`);
    assert.equal((await call(method, path, { body: {}, cookie: robin })).status, 401, `${method} ${path} session`);
  }
});

test('the preflight of a paired extension admits PATCH and DELETE', async () => {
  await authorize(robin);
  const res = await fetch(`${base}${W}/${ID0}`, { method: 'OPTIONS', headers: { origin: EXT_ORIGIN, 'access-control-request-method': 'DELETE' } });
  assert.equal(res.headers.get('access-control-allow-origin'), EXT_ORIGIN);
  const methods = res.headers.get('access-control-allow-methods') ?? '';
  assert.ok(methods.includes('PATCH') && methods.includes('DELETE'), methods);
});

test('a malformed watch is refused with 400', async () => {
  const { token } = await authorize(robin);
  const bad: Array<Record<string, unknown>> = [
    { url: 'ftp://x.example/' }, { url: 'https://user:pw@x.example/' }, { selector: undefined }, { selector: 'div:hover' },
    { value: 'cheap' }, { value: undefined }, { interval_min: 7 }, { target: 'page', condition: 'below' }, { mode: 'daemon', reading: { text: 'x' } },
    { condition: 'nope' }, { extra: 1 },
  ];
  for (const extra of bad) {
    const res = await call('POST', W, { bearer: token, body: watchBody(extra) });
    assert.equal(res.status, 400, JSON.stringify(extra));
  }
});

test('a page on this machine is never fetched by the daemon', async () => {
  const { token } = await authorize(robin);
  for (const url of [`${base}/api/chrome-extension/agents`, 'http://169.254.169.254/latest/meta-data/', 'http://localhost:9/', 'http://192.168.1.1/']) {
    const res = await call('POST', W, { bearer: token, body: watchBody({ mode: 'daemon', reading: undefined, url, target: 'page', selector: undefined, condition: 'change', value: undefined }) });
    assert.equal(res.status, 422, url);
    assert.equal(res.json.reason, 'blocked_destination', url);
  }
  assert.equal(((await call('GET', W, { bearer: token })).json.watches as unknown[]).length, 0, 'a refused watch is not created');
});

test('a watch lives its life: baseline, change, alert, ack, history, pause, delete', async () => {
  const { token } = await authorize(robin);
  const created = await call('POST', W, { bearer: token, body: watchBody() });
  assert.equal(created.status, 201, JSON.stringify(created.json));
  const w = watchOf(created);
  assert.equal(w.last_excerpt, '120,00 €');
  assert.equal(w.alert.seq, 0);

  // Still above 100: quiet.
  let r = watchOf(await call('POST', `${W}/${w.id}/reading`, { bearer: token, body: { text: '110 €' } }));
  assert.equal(r.alert.seq, 0);
  // Falls under: one alert, which the extension has not shown yet.
  r = watchOf(await call('POST', `${W}/${w.id}/reading`, { bearer: token, body: { text: '89,90 €' } }));
  assert.deepEqual([r.alert.seq, r.alert.pending, r.last_met], [1, true, true]);
  // Stays under: no second alert.
  r = watchOf(await call('POST', `${W}/${w.id}/reading`, { bearer: token, body: { text: '85 €' } }));
  assert.equal(r.alert.seq, 1);

  assert.equal((await call('POST', `${W}/${w.id}/ack`, { bearer: token, body: { seq: 1 } })).status, 200);
  const listed = (await call('GET', W, { bearer: token })).json.watches as Watch[];
  assert.equal(listed.length, 1);
  assert.equal(listed[0]!.alert.pending, false);

  const history = (await call('GET', `${W}/${w.id}/history`, { bearer: token })).json.readings as Array<{ excerpt: string; triggered: boolean }>;
  assert.deepEqual(history.map((h) => [h.excerpt, h.triggered]), [['85 €', false], ['89,90 €', true], ['110 €', false], ['120,00 €', false]]);

  // A page the browser could not read is recorded as an error, the last good reading is kept.
  r = watchOf(await call('POST', `${W}/${w.id}/reading`, { bearer: token, body: { error: 'element_not_found' } }));
  assert.deepEqual([r.last_error, r.last_excerpt], ['element_not_found', '85 €']);

  assert.equal(watchOf(await call('PATCH', `${W}/${w.id}`, { bearer: token, body: { paused: true } })).paused, true);
  assert.equal(watchOf(await call('PATCH', `${W}/${w.id}`, { bearer: token, body: { paused: false } })).due, true, 'resumed: due at once');
  assert.equal((await call('PATCH', `${W}/${w.id}`, { bearer: token, body: { paused: 'yes' } })).status, 400);

  // A browser-read watch is not checked by the daemon, and a reading is refused on the others.
  assert.equal((await call('POST', `${W}/${w.id}/check`, { bearer: token })).status, 409);
  assert.equal((await call('POST', `${W}/${w.id}/reading`, { bearer: token, body: { text: 'x'.repeat(10), error: 'fetch_failed' } })).status, 400);

  assert.equal((await call('DELETE', `${W}/${w.id}`, { bearer: token })).status, 200);
  assert.equal((await call('GET', `${W}/${w.id}/history`, { bearer: token })).status, 404);
});

test("another account's watch is a 404 on every route, and absent from the list", async () => {
  const mine = await authorize(robin);
  const theirs = await authorize(bob);
  const w = watchOf(await call('POST', W, { bearer: mine.token, body: watchBody() }));
  for (const [method, path, body] of [
    ['PATCH', `${W}/${w.id}`, { paused: true }], ['DELETE', `${W}/${w.id}`, undefined], ['POST', `${W}/${w.id}/check`, undefined],
    ['GET', `${W}/${w.id}/history`, undefined], ['POST', `${W}/${w.id}/reading`, { text: 'x' }], ['POST', `${W}/${w.id}/ack`, { seq: 1 }],
  ] as const) {
    assert.equal((await call(method, path, { bearer: theirs.token, ...(body ? { body } : {}) })).status, 404, `${method} ${path}`);
  }
  assert.equal(((await call('GET', W, { bearer: theirs.token })).json.watches as unknown[]).length, 0);
  assert.equal((await call('DELETE', `${W}/${ID0}`, { bearer: mine.token })).status, 404);
  await call('DELETE', `${W}/${w.id}`, { bearer: mine.token });
});

test('an agent that does not exist is refused; the number of watches is bounded', async () => {
  const { token } = await authorize(robin);
  assert.equal((await call('POST', W, { bearer: token, body: watchBody({ agent: 'nobody-here' }) })).status, 404);
  const { WATCHES_PER_USER } = await import('../chrome-extension/watch-store.js');
  const existing = ((await call('GET', W, { bearer: token })).json.watches as unknown[]).length;
  for (let i = existing; i < WATCHES_PER_USER; i++) assert.equal((await call('POST', W, { bearer: token, body: watchBody() })).status, 201);
  assert.equal((await call('POST', W, { bearer: token, body: watchBody() })).status, 429);
});
