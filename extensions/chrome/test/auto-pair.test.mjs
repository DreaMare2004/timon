import { test } from 'node:test';
import assert from 'node:assert/strict';
import { redeemWithRetry, requestAndWait } from '../src/auto-pair.js';

const noWait = () => Promise.resolve();
const err = (code, status = 409) => Object.assign(new Error(code), { code, status });

test('redeemWithRetry asks again while the daemon cannot read the profile key yet, and gives up on a refusal', async () => {
  let calls = 0;
  const api = { redeemAutopair: async () => { calls += 1; if (calls < 3) throw err('profile_unverified'); return 'tcx_ok'; } };
  assert.equal(await redeemWithRetry({ api, baseUrl: 'http://127.0.0.1:1', code: 'C', profileKey: 'k', name: 'n', sleep: noWait }), 'tcx_ok');
  assert.equal(calls, 3);
  const refused = { redeemAutopair: async () => { throw err('invalid_code', 401); } };
  assert.equal(await redeemWithRetry({ api: refused, baseUrl: 'b', code: 'C', profileKey: 'k', name: 'n', sleep: noWait }), null);
  const never = { redeemAutopair: async () => { throw err('profile_unverified'); } };
  assert.equal(await redeemWithRetry({ api: never, baseUrl: 'b', code: 'C', profileKey: 'k', name: 'n', sleep: noWait, tries: 4 }), null);
});

test('requestAndWait waits for a person: approved gives the token, denied and a forgotten request end it', async () => {
  const run = (answers) => {
    const queue = [...answers];
    return requestAndWait({
      api: { requestPairing: async () => ({ id: 'i', secret: 's' }), claimPairing: async () => { const a = queue.shift(); if (a instanceof Error) throw a; return a; } },
      baseUrl: 'b', profileKey: 'k', label: 'L', sleep: noWait,
    });
  };
  assert.deepEqual(await run([{ status: 'pending' }, new Error('blip'), { status: 'approved', token: 'tcx_x' }]), { status: 'approved', token: 'tcx_x' });
  assert.deepEqual(await run([{ status: 'denied' }]), { status: 'denied' });
  assert.deepEqual(await run([err('pair_request_not_found', 404)]), { status: 'timeout' });
  const abort = new AbortController();
  abort.abort();
  assert.deepEqual(await requestAndWait({ api: { requestPairing: async () => ({ id: 'i', secret: 's' }), claimPairing: async () => ({ status: 'pending' }) }, baseUrl: 'b', profileKey: 'k', label: 'L', sleep: noWait, signal: abort.signal }), { status: 'timeout' });
});
