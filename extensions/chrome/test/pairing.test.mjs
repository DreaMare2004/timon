import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeBaseUrl, parseExternalPairing, checkExternalPairing, acceptExternalPairing } from '../src/pairing.js';

const token = 'a'.repeat(32);

test('normalizeBaseUrl accepts only loopback http origins', () => {
  assert.equal(normalizeBaseUrl('127.0.0.1:3000/x'), 'http://127.0.0.1:3000');
  assert.equal(normalizeBaseUrl('http://localhost:3100'), 'http://localhost:3100');
  assert.equal(normalizeBaseUrl('https://localhost'), null);
  assert.equal(normalizeBaseUrl('http://evil.example'), null);
  assert.equal(normalizeBaseUrl('http://127.0.0.1.evil.example'), null);
  assert.equal(normalizeBaseUrl(''), null);
});

test('parseExternalPairing accepts a loopback sender', () => {
  const out = parseExternalPairing({ type: 'timon-pair', token }, { origin: 'http://127.0.0.1:3000' });
  assert.deepEqual(out, { token, baseUrl: 'http://127.0.0.1:3000' });
});

test('parseExternalPairing reads the app\'s message exactly as API.md documents it (base_url)', () => {
  const sender = { origin: 'http://127.0.0.1:3000' };
  assert.deepEqual(parseExternalPairing({ type: 'timon-pair', token, base_url: 'http://127.0.0.1:3000' }, sender), { token, baseUrl: 'http://127.0.0.1:3000' });
  assert.equal(parseExternalPairing({ type: 'timon-pair', token, base_url: 'https://evil.example' }, sender), null);
});

test('parseExternalPairing refuses a foreign origin, a mismatched daemon and weak tokens', () => {
  assert.equal(parseExternalPairing({ type: 'timon-pair', token }, { origin: 'https://evil.example' }), null);
  assert.equal(parseExternalPairing({ type: 'timon-pair', token, baseUrl: 'http://evil.example:9' }, { origin: 'http://127.0.0.1:3000' }), null);
  assert.equal(parseExternalPairing({ type: 'timon-pair', token: 'short' }, { origin: 'http://127.0.0.1:3000' }), null);
  assert.equal(parseExternalPairing({ type: 'other', token }, { origin: 'http://127.0.0.1:3000' }), null);
  assert.equal(parseExternalPairing(null, {}), null);
});

test('canReplaceConnection refuses to repoint an existing pairing', async () => {
  const { canReplaceConnection } = await import('../src/pairing.js');
  const p = { token, baseUrl: 'http://127.0.0.1:3000' };
  assert.equal(canReplaceConnection(null, p), true);
  assert.equal(canReplaceConnection({ token: 'x', baseUrl: 'http://127.0.0.1:3000' }, p), true);
  assert.equal(canReplaceConnection({ token: 'x', baseUrl: 'http://127.0.0.1:4000' }, p), false);
});

import { parseExternalAutopair } from '../src/pairing.js';

test('parseExternalAutopair takes a one-time code from the daemon\'s own loopback page only', () => {
  const sender = { origin: 'http://127.0.0.1:3100' };
  assert.deepEqual(parseExternalAutopair({ type: 'timon-autopair', code: 'ABCDE-FGHJK', base_url: 'http://127.0.0.1:3100' }, sender), { code: 'ABCDE-FGHJK', baseUrl: 'http://127.0.0.1:3100' });
  assert.deepEqual(parseExternalAutopair({ type: 'timon-autopair', code: 'ABCDEFGHJK' }, sender), { code: 'ABCDEFGHJK', baseUrl: 'http://127.0.0.1:3100' });
  // The code is redeemed at the origin that served the page: a page cannot point the extension at another daemon.
  assert.equal(parseExternalAutopair({ type: 'timon-autopair', code: 'ABCDE-FGHJK', base_url: 'http://127.0.0.1:9' }, sender), null);
  assert.equal(parseExternalAutopair({ type: 'timon-autopair', code: 'ABCDE-FGHJK' }, { origin: 'https://evil.example' }), null);
  assert.equal(parseExternalAutopair({ type: 'timon-autopair', code: 'short' }, sender), null);
  assert.equal(parseExternalAutopair({ type: 'timon-autopair', code: 'ABCDE-FGHJK; DROP' }, sender), null);
  assert.equal(parseExternalAutopair({ type: 'timon-pair', code: 'ABCDE-FGHJK' }, sender), null);
});

test('the app and the daemon are on two loopback ports: the daemon address is kept, not the page origin', () => {
  const sender = { origin: 'http://127.0.0.1:3100' };
  assert.deepEqual(parseExternalPairing({ type: 'timon-pair', token, base_url: 'http://127.0.0.1:3000' }, sender), { token, baseUrl: 'http://127.0.0.1:3000' });
  assert.deepEqual(parseExternalPairing({ type: 'timon-pair', token, base_url: 'http://localhost:3000' }, sender), { token, baseUrl: 'http://localhost:3000' });
});

test('checkExternalPairing says why it refuses', () => {
  const sender = { origin: 'http://127.0.0.1:3100' };
  assert.deepEqual(checkExternalPairing({ type: 'timon-pair', token }, { origin: 'https://evil.example' }), { reason: 'origin' });
  assert.deepEqual(checkExternalPairing({ type: 'timon-pair', token, base_url: 'http://10.0.0.5:3000' }, sender), { reason: 'base_url' });
  assert.deepEqual(checkExternalPairing({ type: 'timon-pair', token: 'short' }, sender), { reason: 'token' });
  assert.equal(checkExternalPairing({ type: 'other' }, sender), null);
});

test('acceptExternalPairing stores only when the daemon vouches for the token (/me)', async () => {
  const pairing = { token, baseUrl: 'http://127.0.0.1:3000' };
  const seen = [];
  const ok = await acceptExternalPairing(pairing, { existing: null, verify: async (b, t) => { seen.push([b, t]); } });
  assert.deepEqual(ok, { ok: true });
  assert.deepEqual(seen, [['http://127.0.0.1:3000', token]]);
  const refused = Object.assign(new Error('unauthorized'), { kind: 'unauthorized' });
  assert.deepEqual(await acceptExternalPairing(pairing, { existing: null, verify: async () => { throw refused; } }), { ok: false, reason: 'verify' });
  const down = Object.assign(new Error('unreachable'), { kind: 'unreachable' });
  assert.deepEqual(await acceptExternalPairing(pairing, { existing: null, verify: async () => { throw down; } }), { ok: false, reason: 'unreachable' });
});

test('acceptExternalPairing never repoints an existing pairing, and does not even call the daemon', async () => {
  let called = false;
  const out = await acceptExternalPairing({ token, baseUrl: 'http://127.0.0.1:3000' }, { existing: { token: 'x', baseUrl: 'http://127.0.0.1:4000' }, verify: async () => { called = true; } });
  assert.deepEqual(out, { ok: false, reason: 'existing' });
  assert.equal(called, false);
  assert.deepEqual(await acceptExternalPairing({ token, baseUrl: 'http://127.0.0.1:3000' }, { existing: { token: 'x', baseUrl: 'http://127.0.0.1:3000' }, verify: async () => {} }), { ok: true });
});
