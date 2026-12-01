import { test } from 'node:test';
import assert from 'node:assert/strict';
import { candidateOrigins, findTimon, isHello } from '../src/discovery.js';
import { normalizeBaseUrl } from '../src/pairing.js';

test('the candidates are the configured address first, then the default ports, without repeats', () => {
  assert.deepEqual(candidateOrigins(undefined, normalizeBaseUrl), ['http://127.0.0.1:3000', 'http://127.0.0.1:3100']);
  assert.deepEqual(candidateOrigins('localhost:4000', normalizeBaseUrl), ['http://localhost:4000', 'http://127.0.0.1:3000', 'http://127.0.0.1:3100']);
  assert.deepEqual(candidateOrigins('127.0.0.1:3000', normalizeBaseUrl), ['http://127.0.0.1:3000', 'http://127.0.0.1:3100']);
});

test('an address that is not loopback is never probed', () => {
  assert.deepEqual(candidateOrigins('http://evil.example', normalizeBaseUrl), ['http://127.0.0.1:3000', 'http://127.0.0.1:3100']);
});

test('only an answer that names Timon counts', () => {
  assert.equal(isHello({ product: 'timon', pairing: true }), true);
  assert.equal(isHello({ product: 'other', pairing: true }), false);
  assert.equal(isHello({ product: 'timon' }), false);
  assert.equal(isHello({ product: 'timon', pairing: false }), false, 'the web app relaying to its daemon');
  assert.equal(isHello(null), false);
});

test('findTimon returns the first candidate that answers, ignoring closed ports and look-alikes', async () => {
  const answers = {
    'http://127.0.0.1:3000': () => { throw new Error('connection refused'); },
    'http://127.0.0.1:3100': () => ({ ok: true, json: async () => ({ product: 'timon', pairing: true }) }),
  };
  const fetchImpl = async (url) => answers[url.replace('/api/chrome-extension/hello', '')]();
  assert.equal(await findTimon(['http://127.0.0.1:3000', 'http://127.0.0.1:3100'], { fetchImpl }), 'http://127.0.0.1:3100');
  const another = async () => ({ ok: true, json: async () => ({ product: 'nginx' }) });
  assert.equal(await findTimon(['http://127.0.0.1:3000'], { fetchImpl: another }), null);
  const refused = async () => { throw new Error('refused'); };
  assert.equal(await findTimon(['http://127.0.0.1:3000'], { fetchImpl: refused }), null);
  const notOk = async () => ({ ok: false, json: async () => ({}) });
  assert.equal(await findTimon(['http://127.0.0.1:3000'], { fetchImpl: notOk }), null);
});

test('the web app answering through its relay is skipped for the daemon behind it', async () => {
  const answers = {
    'http://127.0.0.1:3100': { product: 'timon', pairing: false },
    'http://127.0.0.1:4000': { product: 'timon', pairing: true },
  };
  const fetchImpl = async (url) => ({ ok: true, json: async () => answers[url.replace('/api/chrome-extension/hello', '')] });
  assert.equal(await findTimon(['http://127.0.0.1:3100', 'http://127.0.0.1:4000'], { fetchImpl }), 'http://127.0.0.1:4000');
  assert.equal(await findTimon(['http://127.0.0.1:3100'], { fetchImpl }), null);
});

test('with two answers, the order of the candidates decides', async () => {
  const fetchImpl = async () => ({ ok: true, json: async () => ({ product: 'timon', pairing: true }) });
  assert.equal(await findTimon(['http://127.0.0.1:3100', 'http://127.0.0.1:3000'], { fetchImpl }), 'http://127.0.0.1:3100');
});
