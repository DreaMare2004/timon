import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildClip, cleanClipUrl, clipSnippet, composeSynthesis, pendingClipOf, TITLE_MAX } from '../src/clips.js';
import { addClip, listClips, deleteClip } from '../src/api.js';

const conn = { baseUrl: 'http://127.0.0.1:3000', token: 't'.repeat(20) };
const withFetch = async (impl, fn) => {
  const real = globalThis.fetch;
  globalThis.fetch = impl;
  try { return await fn(); } finally { globalThis.fetch = real; }
};

test('only web addresses are kept, without credentials or fragment', () => {
  assert.equal(cleanClipUrl('https://user:pw@example.com/a?b=1#frag'), 'https://example.com/a?b=1');
  for (const bad of ['javascript:alert(1)', 'file:///etc/passwd', 'chrome://settings', 'nope', '', undefined]) assert.equal(cleanClipUrl(bad), null, String(bad));
  assert.equal(cleanClipUrl(`https://example.com/${'a'.repeat(2100)}`), null);
});

test('the clip body: title falls back to the address, empty parts are left out', () => {
  assert.deepEqual(buildClip({ title: '  ', url: 'https://example.com/x', excerpt: ' ', note: '', project: '' }), { title: 'https://example.com/x', url: 'https://example.com/x' });
  assert.deepEqual(buildClip({ title: 'T', url: 'https://example.com/', excerpt: ' text ', note: ' mine ', project: 'p' }), { title: 'T', url: 'https://example.com/', excerpt: 'text', note: 'mine', project: 'p' });
  assert.equal(buildClip({ title: 'T', url: 'chrome://x' }), null);
  assert.ok(buildClip({ title: 'x'.repeat(1000), url: 'https://example.com/' }).title.length <= TITLE_MAX);
});

test('the snippet prefers the note, collapses spaces and is bounded', () => {
  assert.equal(clipSnippet({ note: 'my  note', excerpt: 'text' }), 'my note');
  assert.equal(clipSnippet({ excerpt: 'a\n\nb' }), 'a b');
  assert.equal(clipSnippet({ excerpt: 'x'.repeat(500) }, 20).length, 20);
  assert.equal(clipSnippet({}), '');
});

test('the question to an agent lists every clip and always fits one message', () => {
  const clips = Array.from({ length: 60 }, (_, i) => ({ title: `Page ${i}`, url: `https://example.com/${i}`, note: 'n'.repeat(500), excerpt: 'e'.repeat(5000) }));
  const message = composeSynthesis('Summarize.', clips);
  assert.ok(message.length <= 20_000, String(message.length));
  assert.ok(message.startsWith('Summarize.'));
  for (let i = 0; i < 60; i += 1) assert.ok(message.includes(`https://example.com/${i}\n`) || message.endsWith(`https://example.com/${i}`), `clip ${i} named`);
  const one = composeSynthesis('Q', [{ title: 'T', url: 'https://e.com/', note: 'mine', excerpt: 'some\ntext' }]);
  assert.equal(one, 'Q\n\n### T\nhttps://e.com/\nNote: mine\n> some text');
});

test('the context menu hands over web pages only', () => {
  assert.deepEqual(pendingClipOf({ pageUrl: 'https://example.com/a#x', selectionText: 'sel' }, { title: 'Hello', url: 'https://other/' }), { url: 'https://example.com/a', title: 'Hello', selection: 'sel' });
  assert.equal(pendingClipOf({}, { url: 'chrome://settings', title: 'x' }), null);
  assert.deepEqual(pendingClipOf({}, { url: 'https://example.com/', title: 't' }), { url: 'https://example.com/', title: 't', selection: '' });
});

test('the api keeps, lists with a search, and deletes on the clips route with the token', async () => {
  const seen = [];
  const impl = async (url, init) => {
    seen.push({ url, method: init.method, auth: init.headers.authorization, body: init.body });
    if (init.method === 'POST') return new Response(JSON.stringify({ clip: { id: 'c1' } }), { status: 201 });
    if (init.method === 'DELETE') return new Response('{"ok":true}');
    return new Response(JSON.stringify({ clips: [{ id: 'c1' }] }));
  };
  await withFetch(impl, async () => {
    assert.equal((await addClip(conn, { title: 'T', url: 'https://e.com/' })).id, 'c1');
    assert.deepEqual(await listClips(conn, { query: ' résumé  ', project: 'p', limit: 5 }), [{ id: 'c1' }]); // french-ok: accent fixture
    assert.deepEqual(await listClips(conn), [{ id: 'c1' }]);
    await deleteClip(conn, 'c1');
  });
  assert.deepEqual(seen.map((s) => [s.method, s.url]), [
    ['POST', 'http://127.0.0.1:3000/api/chrome-extension/clips'],
    ['GET', 'http://127.0.0.1:3000/api/chrome-extension/clips?q=r%C3%A9sum%C3%A9&project=p&limit=5'],
    ['GET', 'http://127.0.0.1:3000/api/chrome-extension/clips'],
    ['DELETE', 'http://127.0.0.1:3000/api/chrome-extension/clips/c1'],
  ]);
  for (const s of seen) assert.equal(s.auth, `Bearer ${conn.token}`);
});

test('a refused token or an unreachable daemon is told apart', async () => {
  await withFetch(async () => new Response('{}', { status: 401 }), async () => {
    await assert.rejects(listClips(conn), { kind: 'unauthorized' });
  });
  await withFetch(async () => { throw new TypeError('fetch failed'); }, async () => {
    await assert.rejects(listClips(conn), { kind: 'unreachable' });
  });
  await withFetch(async () => new Response('{"error":"clips_limit"}', { status: 429 }), async () => {
    await assert.rejects(addClip(conn, { title: 't', url: 'https://e.com/' }), { kind: 'http', code: 'clips_limit' });
  });
});
