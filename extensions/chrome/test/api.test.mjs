import { test } from 'node:test';
import assert from 'node:assert/strict';
import { listAgents, ping, ApiError } from '../src/api.js';

const conn = { baseUrl: 'http://127.0.0.1:3000', token: 't'.repeat(20) };
const withFetch = async (impl, fn) => {
  const real = globalThis.fetch;
  globalThis.fetch = impl;
  try { return await fn(); } finally { globalThis.fetch = real; }
};
const json = (status, body) => async () => new Response(JSON.stringify(body), { status });

test('sends the bearer token to the extension route', async () => {
  let seen;
  await withFetch(async (url, init) => { seen = { url, init }; return new Response('{"projects":[]}'); }, () => listAgents(conn));
  assert.equal(seen.url, 'http://127.0.0.1:3000/api/chrome-extension/agents');
  assert.equal(seen.init.headers.authorization, `Bearer ${conn.token}`);
});

test('401 maps to unauthorized', async () => {
  await withFetch(json(401, {}), async () => {
    await assert.rejects(listAgents(conn), (e) => e instanceof ApiError && e.kind === 'unauthorized');
    assert.equal(await ping(conn), 'unauthorized');
  });
});

test('network error maps to unreachable', async () => {
  await withFetch(async () => { throw new TypeError('fetch failed'); }, async () => {
    await assert.rejects(listAgents(conn), (e) => e.kind === 'unreachable');
    assert.equal(await ping(conn), 'unreachable');
  });
});

test('ping is ok on success', async () => {
  await withFetch(json(200, { projects: [] }), async () => assert.equal(await ping(conn), 'ok'));
});
