/**
 * Pairing the Chrome extension from the web app: the id rule, the message the
 * extension gets, and that a token is never kept or shown.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { authorizeExtension, extensionIdFromSearch, isExtensionId, listExtensionTokens, sendPairToken } from './pairing';

const ID = 'abcdefghijklmnopabcdefghijklmnop';
const g = globalThis as Record<string, unknown>;

async function withGlobals(env: Record<string, unknown>, run: () => Promise<void>): Promise<void> {
  const saved = Object.fromEntries(Object.keys(env).map((key) => [key, g[key]]));
  for (const [key, value] of Object.entries(env)) Object.defineProperty(g, key, { value, configurable: true, writable: true });
  try { await run(); } finally {
    for (const [key, value] of Object.entries(saved)) Object.defineProperty(g, key, { value, configurable: true, writable: true });
  }
}

test('an extension id is 32 letters from a to p', () => {
  assert.equal(isExtensionId(ID), true);
  assert.equal(isExtensionId(ID.slice(1)), false);
  assert.equal(isExtensionId(`${ID.slice(1)}z`), false);
  assert.equal(extensionIdFromSearch(`?extension_id=${ID}`), ID);
  assert.equal(extensionIdFromSearch('?extension_id=nope'), '');
  assert.equal(extensionIdFromSearch(''), '');
});

test('without chrome.runtime the hand-over says so', async () => {
  await withGlobals({ chrome: undefined }, async () => {
    assert.equal(await sendPairToken(ID, 'tcx_secret', 'http://localhost'), 'unavailable');
  });
});

test('authorize posts the id, sends the token to the extension and returns none of it', async () => {
  const sent: unknown[] = [];
  const calls: { url: string; body: unknown }[] = [];
  const chrome = { runtime: {
    lastError: undefined,
    sendMessage: (id: string, message: unknown, cb: (r?: unknown) => void) => { sent.push([id, message]); cb({ ok: true }); },
  } };
  const fetchStub = async (url: string, init: RequestInit) => {
    calls.push({ url, body: JSON.parse(String(init.body)) });
    return new Response(JSON.stringify({ id: 'x', token: 'tcx_secret', base_url: 'http://127.0.0.1:3200' }), { status: 201 });
  };
  await withGlobals({ chrome, fetch: fetchStub, location: { origin: 'http://localhost:3000' } }, async () => {
    const result = await authorizeExtension({ extensionId: ID, name: '  Laptop ' });
    assert.deepEqual(result, { ok: true });
  });
  assert.deepEqual(calls, [{ url: '/api/ui/chrome-extension/authorize', body: { extension_id: ID, name: 'Laptop' } }]);
  assert.deepEqual(sent, [[ID, { type: 'timon-pair', token: 'tcx_secret', base_url: 'http://127.0.0.1:3200' }]]);
});

test('an absent extension (lastError) is reported, not thrown', async () => {
  const chrome = { runtime: {
    lastError: { message: 'Could not establish connection' },
    sendMessage: (_id: string, _m: unknown, cb: (r?: unknown) => void) => { cb(undefined); },
  } };
  await withGlobals({ chrome }, async () => {
    assert.equal(await sendPairToken(ID, 'tcx_secret', 'http://localhost'), 'no_extension');
  });
});

test('an invalid id never reaches the daemon', async () => {
  let called = false;
  await withGlobals({ fetch: async () => { called = true; return new Response('{}'); } }, async () => {
    assert.deepEqual(await authorizeExtension({ extensionId: 'bad', name: '' }), { ok: false, reason: 'invalid_id' });
  });
  assert.equal(called, false);
});

test('the list hides revoked tokens', async () => {
  const rows = [
    { id: 'a', name: 'A', extension_id: ID, created_at: 1, last_seen_at: null, revoked_at: null },
    { id: 'b', name: 'B', extension_id: ID, created_at: 1, last_seen_at: null, revoked_at: 5 },
  ];
  await withGlobals({ fetch: async () => new Response(JSON.stringify({ tokens: rows })) }, async () => {
    assert.deepEqual((await listExtensionTokens())?.map((r) => r.id), ['a']);
  });
});

test('an extension refusal with a reason is reported as that reason', async () => {
  for (const [reason, expected] of [['verify', 'rejected_verify'], ['existing', 'rejected_existing'], ['origin', 'rejected_origin'], ['unreachable', 'rejected_unreachable'], ['whatever', 'rejected']] as const) {
    const chrome = { runtime: { lastError: undefined, sendMessage: (_id: string, _m: unknown, cb: (r?: unknown) => void) => cb({ ok: false, reason }) } };
    await withGlobals({ chrome }, async () => {
      assert.equal(await sendPairToken(ID, 'tcx_secret', 'http://127.0.0.1:3000'), expected);
    });
  }
});
