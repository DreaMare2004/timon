import { test } from 'node:test';
import assert from 'node:assert/strict';
import { listWatches, createWatch, setWatchPaused, deleteWatch, checkWatch, postWatchReading, ackWatch, ApiError } from '../src/api.js';

const conn = { baseUrl: 'http://127.0.0.1:3000', token: 't'.repeat(20) };
async function withFetch(impl, fn) {
  const real = globalThis.fetch;
  globalThis.fetch = impl;
  try { return await fn(); } finally { globalThis.fetch = real; }
}

test('the watch calls use the right verbs, paths and bearer token', async () => {
  const seen = [];
  const answer = async (url, init) => { seen.push([init.method ?? 'GET', url.replace(conn.baseUrl, ''), init.body && JSON.parse(init.body), init.headers.authorization]); return new Response(JSON.stringify({ watches: [], watch: { id: 'w' } })); };
  await withFetch(answer, async () => {
    assert.deepEqual(await listWatches(conn), []);
    assert.deepEqual(await createWatch(conn, { name: 'x' }), { id: 'w' });
    await setWatchPaused(conn, 'a/b', true);
    await deleteWatch(conn, 'w');
    await checkWatch(conn, 'w');
    await postWatchReading(conn, 'w', { text: 't' });
    await ackWatch(conn, 'w', 3);
  });
  assert.deepEqual(seen.map((s) => `${s[0]} ${s[1]}`), [
    'GET /api/chrome-extension/watches', 'POST /api/chrome-extension/watches', 'PATCH /api/chrome-extension/watches/a%2Fb', 'DELETE /api/chrome-extension/watches/w',
    'POST /api/chrome-extension/watches/w/check', 'POST /api/chrome-extension/watches/w/reading', 'POST /api/chrome-extension/watches/w/ack',
  ]);
  assert.deepEqual(seen[2][2], { paused: true });
  assert.deepEqual(seen[6][2], { seq: 3 });
  assert.ok(seen.every((s) => s[3] === `Bearer ${conn.token}`));
});

test('a page the daemon cannot read carries its reason', async () => {
  const body = { error: 'watch_unreadable', message: 'x', reason: 'login_required' };
  await withFetch(async () => new Response(JSON.stringify(body), { status: 422 }), async () => {
    await assert.rejects(createWatch(conn, {}), (err) => err instanceof ApiError && err.code === 'watch_unreadable' && err.reason === 'login_required');
  });
});
