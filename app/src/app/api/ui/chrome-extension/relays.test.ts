/**
 * Pairing from the web app, end to end through the app's own relays: the page
 * functions (`pairing.ts`) call the Next routes, which forward to a witness
 * daemon. The app relays only `/api/ui/**`: a page path with no route under it
 * falls to the catch-all and answers 404, as it does in production — which is
 * how the page once failed with every call while the daemon alone was fine.
 */
import assert from 'node:assert/strict';
import { AsyncLocalStorage } from 'node:async_hooks';
import { createServer, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';
import test from 'node:test';

(globalThis as unknown as { AsyncLocalStorage: unknown }).AsyncLocalStorage = AsyncLocalStorage;

const ID = 'abcdefghijklmnopabcdefghijklmnop';
const DAEMON_URL = 'http://127.0.0.1:3200';
const seen: { method: string; path: string; body: string }[] = [];

async function bodyOf(req: IncomingMessage): Promise<string> {
  let text = '';
  for await (const chunk of req) text += String(chunk);
  return text;
}

const daemon = createServer((req, res) => {
  void bodyOf(req).then((body) => {
    const path = req.url ?? '';
    seen.push({ method: req.method ?? '', path, body });
    const send = (status: number, json: unknown) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(json)); };
    if (req.method === 'POST' && path === '/api/chrome-extension/authorize') return send(201, { id: 't1', token: 'tcx_secret', base_url: DAEMON_URL });
    if (req.method === 'POST' && path === '/api/chrome-extension/codes') return send(201, { code: 'ABCDE-FGHIJ', expires_at: 123, base_url: DAEMON_URL });
    if (req.method === 'GET' && path === '/api/chrome-extension/tokens') return send(200, { tokens: [{ id: 't1', name: 'Chrome', extension_id: ID, created_at: 1, last_seen_at: null, revoked_at: null }] });
    if (req.method === 'DELETE' && path === '/api/chrome-extension/tokens/t1') return send(200, { ok: true, revoked: true });
    return send(404, { error: 'not_found' });
  });
});

type Handler = (req: Request, props: { params: Promise<{ id: string }> }) => Promise<Response>;
const routes = new Map<string, Partial<Record<'GET' | 'POST' | 'DELETE', Handler>>>();

test.before(async () => {
  await new Promise<void>((done) => daemon.listen(0, '127.0.0.1', () => done()));
  process.env.ORCHESTRATOR_URL = `http://127.0.0.1:${(daemon.address() as AddressInfo).port}`;
  // Under the test loader a module can arrive as its namespace or wrapped in `default`.
  const load = async (module: Promise<unknown>) => { const m = await module as { default?: object }; return (m.default ?? m) as never; };
  routes.set('/api/ui/chrome-extension/authorize', await load(import('./authorize/route')));
  routes.set('/api/ui/chrome-extension/codes', await load(import('./codes/route')));
  routes.set('/api/ui/chrome-extension/tokens', await load(import('./tokens/route')));
  routes.set('/api/ui/chrome-extension/tokens/[id]', await load(import('./tokens/[id]/route')));
});

test.after(() => { daemon.closeAllConnections(); daemon.close(); });

/** The browser's `fetch`, answered by the app: a known relay runs its handler, anything else is the catch-all's 404. */
const realFetch = globalThis.fetch;
function appFetch(url: string | URL | Request, init: RequestInit = {}): Promise<Response> {
  // The relays' own upstream calls (absolute URLs) still go to the witness daemon.
  if (typeof url !== 'string' || !url.startsWith('/')) return realFetch(url, init);
  const path = url;
  const method = (init.method ?? 'GET') as 'GET' | 'POST' | 'DELETE';
  const tokenId = /^\/api\/ui\/chrome-extension\/tokens\/([^/]+)$/.exec(path)?.[1];
  const key = tokenId ? '/api/ui/chrome-extension/tokens/[id]' : path;
  const handler = routes.get(key)?.[method];
  if (!handler) return Promise.resolve(new Response(JSON.stringify({ error: 'not_found' }), { status: 404 }));
  return handler(new Request(`http://app.test${path}`, init), { params: Promise.resolve({ id: tokenId ?? '' }) });
}

test('the page reaches the daemon through the app relays, and hands the extension the daemon address', async () => {
  const g = globalThis as Record<string, unknown>;
  const sent: unknown[] = [];
  const chrome = { runtime: { lastError: undefined, sendMessage: (_id: string, message: unknown, cb: (r?: unknown) => void) => { sent.push(message); cb({ ok: true }); } } };
  const saved = { fetch: g.fetch, chrome: g.chrome, location: g.location };
  Object.defineProperty(g, 'fetch', { value: appFetch, configurable: true, writable: true });
  Object.defineProperty(g, 'chrome', { value: chrome, configurable: true, writable: true });
  Object.defineProperty(g, 'location', { value: { origin: 'http://localhost:3300' }, configurable: true, writable: true });
  try {
    const { authorizeExtension, createPairingCode, listExtensionTokens, revokeExtensionToken } = await import('../../../../../../plugins/chrome-extension/src/pairing');
    assert.deepEqual(await authorizeExtension({ extensionId: ID, name: '' }), { ok: true });
    // The daemon's address, never the app's origin (3300).
    assert.deepEqual(sent, [{ type: 'timon-pair', token: 'tcx_secret', base_url: DAEMON_URL }]);
    assert.deepEqual(await createPairingCode(), { code: 'ABCDE-FGHIJ', expires_at: 123, baseUrl: DAEMON_URL });
    assert.equal((await listExtensionTokens())?.length, 1);
    assert.equal(await revokeExtensionToken('t1'), true);
  } finally {
    for (const [key, value] of Object.entries(saved)) Object.defineProperty(g, key, { value, configurable: true, writable: true });
  }
  assert.deepEqual(seen.map((c) => `${c.method} ${c.path}`), [
    'POST /api/chrome-extension/authorize',
    'POST /api/chrome-extension/codes',
    'GET /api/chrome-extension/tokens',
    'DELETE /api/chrome-extension/tokens/t1',
  ]);
});

test('a page path outside /api/ui is a 404, the failure this test exists to catch', async () => {
  assert.equal((await appFetch('/api/chrome-extension/codes', { method: 'POST' })).status, 404);
});
