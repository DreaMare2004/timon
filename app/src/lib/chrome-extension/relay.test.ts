/**
 * The relay a Chrome on another computer reaches the daemon through: only the extension's routes, only on its bearer
 * token (a cookie is nothing here), the daemon's CORS answer and its event streams passed through untouched.
 * The witness daemon counts what reaches it: a refusal is proven by nothing arriving.
 */
import assert from 'node:assert/strict';
import { createServer, type IncomingHttpHeaders } from 'node:http';
import type { AddressInfo } from 'node:net';
import test from 'node:test';

const ORIGIN = `chrome-extension://${'a'.repeat(32)}`;
const TOKEN = `tcx_${'f'.repeat(64)}`;
const seen: Array<{ method: string; url: string; headers: IncomingHttpHeaders; body: string }> = [];
let streamsOpen = 0;

const daemon = createServer((req, res) => {
  let body = '';
  req.on('data', (c) => { body += String(c); });
  req.on('close', () => { if (req.url?.endsWith('/stream')) streamsOpen -= 1; });
  req.on('end', () => {
    seen.push({ method: req.method ?? '', url: req.url ?? '', headers: req.headers, body });
    if (req.url?.endsWith('/stream')) {
      streamsOpen += 1;
      res.writeHead(200, { 'content-type': 'text/event-stream', 'access-control-allow-origin': ORIGIN, 'set-cookie': 'leak=1' });
      res.write('event: ready\ndata: {}\n\n');
      setTimeout(() => res.write('event: autonomous-command\ndata: {"id":"c1"}\n\n'), 50);
      return;
    }
    if (req.method === 'OPTIONS') { res.writeHead(204, { 'access-control-allow-origin': ORIGIN, 'access-control-allow-methods': 'GET, POST' }); res.end(); return; }
    res.writeHead(req.url?.includes('/pair') ? 201 : 200, { 'content-type': 'application/json', 'access-control-allow-origin': ORIGIN, vary: 'Origin', 'set-cookie': 'leak=1' });
    res.end(JSON.stringify({ ok: true, echoed: body }));
  });
});

let relay!: (req: Request) => Promise<Response>;
let isRelayedPath!: (path: string) => boolean;

test.before(async () => {
  await new Promise<void>((done) => daemon.listen(0, '127.0.0.1', () => done()));
  process.env.ORCHESTRATOR_URL = `http://127.0.0.1:${(daemon.address() as AddressInfo).port}`;
  ({ relayChromeExtension: relay, isRelayedPath } = await import('./relay'));
});
test.after(() => { daemon.closeAllConnections(); daemon.close(); });
test.beforeEach(() => { seen.length = 0; });

const ask = (path: string, init: RequestInit & { headers?: Record<string, string> } = {}) => relay(new Request(`https://timon.example.net${path}`, init));
const bearer = { authorization: `Bearer ${TOKEN}`, origin: ORIGIN };

test('only the extension\'s own routes are relayed: the person\'s routes and the local-disk pages are not', async () => {
  for (const path of ['/authorize', '/codes', '/tokens', '/tokens/abc', '/profiles', '/profiles/add', '/autonomy', '/pair-requests', '/connect-profiles', '/everywhere',
    '/pages/autopair', '/pages/install', '/autopair', '/autopair/requests', '/autopair/absent', '/nope', '/me/../codes']) {
    const res = await ask(`/api/chrome-extension${path}`, { method: 'POST', headers: bearer });
    assert.ok(res.status === 404 || res.status === 401 || res.status === 405, `${path} -> ${res.status}`);
  }
  assert.equal(seen.length, 0, 'none of them reached the daemon');
  assert.equal((await ask('/api/ui/chrome-extension/codes', { headers: bearer })).status, 404);
  assert.equal(isRelayedPath('/api/chrome-extension/autonomous/stream'), true);
  assert.equal(isRelayedPath('/api/chrome-extension/autonomous/presence'), true);
  assert.equal(isRelayedPath('/api/chrome-extension/watches/11111111-1111-4111-8111-111111111111/check'), true);
  assert.equal(isRelayedPath('/api/chrome-extension/pending/card:1/answer'), true);
});

test('anonymous, cookie-only, daemon-token and session-token requests are refused without reaching the daemon', async () => {
  assert.equal((await ask('/api/chrome-extension/me')).status, 401);
  assert.equal((await ask('/api/chrome-extension/me', { headers: { cookie: 'timon_session=abc' } })).status, 401, 'a cookie is not a credential here');
  assert.equal((await ask('/api/chrome-extension/messages', { method: 'POST', headers: { cookie: 'timon_session=abc', 'content-type': 'application/json' }, body: '{}' })).status, 401);
  assert.equal((await ask('/api/chrome-extension/me', { headers: { authorization: 'Bearer some-daemon-token' } })).status, 401, 'only an extension token');
  assert.equal((await ask('/api/chrome-extension/autonomous/stream', { headers: { authorization: 'Basic abc' } })).status, 401);
  assert.equal(seen.length, 0);
  assert.equal((await ask('/api/chrome-extension/me', { method: 'HEAD' })).status, 405);
});

test('a token request is forwarded with its Authorization and Origin, and never with a cookie', async () => {
  const res = await ask('/api/chrome-extension/messages?x=1', {
    method: 'POST', headers: { ...bearer, cookie: 'timon_session=abc', 'content-type': 'application/json', 'x-timon-machine': 'other' }, body: '{"message":"hi"}',
  });
  assert.equal(res.status, 200);
  assert.equal(seen.length, 1);
  assert.equal(seen[0]!.url, '/api/chrome-extension/messages?x=1');
  assert.equal(seen[0]!.headers.authorization, `Bearer ${TOKEN}`);
  assert.equal(seen[0]!.headers.origin, ORIGIN);
  assert.equal(seen[0]!.headers.cookie, undefined);
  assert.equal(seen[0]!.headers['x-timon-machine'], undefined);
  assert.equal(seen[0]!.body, '{"message":"hi"}');
  assert.deepEqual(await res.json(), { ok: true, echoed: '{"message":"hi"}' });
  // The daemon's CORS answer goes back as it is; a cookie it sets does not.
  assert.equal(res.headers.get('access-control-allow-origin'), ORIGIN);
  assert.equal(res.headers.get('vary'), 'Origin');
  assert.equal(res.headers.get('set-cookie'), null);
});

test('the daemon is told the request came through the relay, and never hears the client\'s own forwarding headers', async () => {
  await ask('/api/chrome-extension/me', { headers: { ...bearer, 'x-forwarded-for': '203.0.113.9', 'x-real-ip': '203.0.113.9', forwarded: 'for=203.0.113.9' } });
  assert.equal(seen[0]!.headers['x-timon-app-relay'], 'chrome-extension');
  assert.equal(seen[0]!.headers['x-forwarded-for'], undefined);
  assert.equal(seen[0]!.headers['x-real-ip'], undefined);
  assert.equal(seen[0]!.headers.forwarded, undefined);
  // A client that sends the mark itself (to dress a request up, or to hide it) cannot change what the daemon receives.
  await ask('/api/chrome-extension/me', { headers: { ...bearer, 'x-timon-app-relay': 'forged' } });
  assert.equal(seen[1]!.headers['x-timon-app-relay'], 'chrome-extension');
  // Public routes are marked too: the pairing is where the mark matters most.
  await ask('/api/chrome-extension/pair', { method: 'POST', headers: { origin: ORIGIN, 'content-type': 'application/json', 'x-timon-app-relay': '' }, body: '{}' });
  assert.equal(seen[2]!.headers['x-timon-app-relay'], 'chrome-extension');
});

test('pair and hello need no token (the code is pair\'s credential) and a preflight is the daemon\'s answer', async () => {
  const paired = await ask('/api/chrome-extension/pair', { method: 'POST', headers: { origin: ORIGIN, 'content-type': 'application/json' }, body: '{"code":"AAAAA-AAAAA","remote_origin":"https://timon.example.net"}' });
  assert.equal(paired.status, 201);
  assert.equal((await ask('/api/chrome-extension/hello', { headers: { origin: ORIGIN } })).status, 200);
  const preflight = await ask('/api/chrome-extension/messages', { method: 'OPTIONS', headers: { origin: ORIGIN, 'access-control-request-method': 'POST' } });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), ORIGIN);
  assert.equal(seen.length, 3);
});

test('the event stream is relayed as it comes, and closing it closes the daemon\'s side', async () => {
  const gone = new AbortController();
  const res = await relay(new Request('https://timon.example.net/api/chrome-extension/autonomous/stream', { headers: bearer, signal: gone.signal }));
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type') ?? '', /text\/event-stream/);
  assert.equal(res.headers.get('set-cookie'), null);
  assert.equal(res.headers.get('access-control-allow-origin'), ORIGIN);
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let text = '';
  const started = Date.now();
  while (!text.includes('autonomous-command')) {
    const { value, done } = await reader.read();
    assert.ok(!done, 'the stream ended early');
    text += decoder.decode(value);
  }
  assert.match(text, /event: ready/);
  assert.match(text, /"id":"c1"/);
  assert.ok(Date.now() - started < 3000);
  gone.abort();
  await reader.cancel().catch(() => {});
  const end = Date.now() + 2000;
  while (streamsOpen > 0 && Date.now() < end) await new Promise((r) => setTimeout(r, 20));
  assert.equal(streamsOpen, 0, 'the daemon stream was released');
});

test('a daemon that is down is a 502, not a hang', async () => {
  const keep = process.env.ORCHESTRATOR_URL;
  daemon.closeAllConnections();
  await new Promise<void>((done) => daemon.close(() => done()));
  const res = await ask('/api/chrome-extension/me', { headers: bearer });
  assert.equal(res.status, 502);
  process.env.ORCHESTRATOR_URL = keep;
});
