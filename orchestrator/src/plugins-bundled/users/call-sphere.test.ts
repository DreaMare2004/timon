/**
 * The look of the call sphere — GET / PUT /api/prefs/call-sphere. Anonymous is
 * refused, a daemon-token without an account reads null and cannot write, and
 * one account never reads or overwrites another's.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { createTestAccount } from '../../../tests/helpers/accounts.js';

process.env.TIMON_HOME = mkdtempSync(join(tmpdir(), 'timon-call-sphere-'));
await import('../../../tests/helpers/paid-license.js');
process.env.TIMON_RESOURCE_GUARD_ENABLED = '0';

const { createDaemonAuthMiddleware } = await import('../http/auth.js');
const { registerRoutes } = await import('./routes.js');
const { dbApi } = await import('../../db.js');
const { SESSION_COOKIE, hashSessionToken, issueSessionToken } = await import('../../users/session.js');

const TOKEN = 'witness-call-sphere-daemon-token';
const PATH = '/api/prefs/call-sphere';

const app = express();
app.use(createDaemonAuthMiddleware({ token: TOKEN, required: false }));
app.use(express.json());
registerRoutes(app, { setupPolicy: 'free' });
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const { port } = server.address() as AddressInfo;
assert.notEqual(port, 3000, 'the witness must not take the production port');
test.after(() => { server.close(); });

function sessionFor(userId: string): string {
  const raw = issueSessionToken();
  dbApi.createSession({ tokenHash: hashSessionToken(raw), userId, expiresAt: Date.now() + 60_000 });
  return raw;
}

async function call(method: string, opts: { body?: unknown; cookie?: string; bearer?: string } = {}) {
  const headers: Record<string, string> = {};
  if (opts.body !== undefined) headers['content-type'] = 'application/json';
  if (opts.cookie) headers.cookie = `${SESSION_COOKIE}=${encodeURIComponent(opts.cookie)}`;
  if (opts.bearer) headers.authorization = `Bearer ${opts.bearer}`;
  const res = await fetch(`http://127.0.0.1:${port}${PATH}`, {
    method, headers, ...(opts.body === undefined ? {} : { body: JSON.stringify(opts.body) }),
  });
  return { status: res.status, json: await res.json() as { style?: unknown } };
}

test('anonymous is refused, a daemon-token without an account reads null and cannot write', async () => {
  assert.equal((await call('GET')).status, 401);
  assert.equal((await call('PUT', { body: { style: 'bars' } })).status, 401);
  const get = await call('GET', { bearer: TOKEN });
  assert.equal(get.status, 200);
  assert.equal(get.json.style, null);
  assert.equal((await call('PUT', { bearer: TOKEN, body: { style: 'bars' } })).status, 403);
});

test('each account keeps its own style, Timon\'s or a plugin\'s; null goes back to the default', async () => {
  const ada = createTestAccount(dbApi, { email: 'ada@example.com', name: 'Ada', passwordHash: 'x', isSuperadmin: false });
  const bob = createTestAccount(dbApi, { email: 'bob@example.com', name: 'Bob', passwordHash: 'x', isSuperadmin: false });
  const cookie = sessionFor(ada.id);
  const bobCookie = sessionFor(bob.id);
  assert.equal((await call('GET', { cookie })).json.style, null);

  for (const style of ['bars', 'acme:tide', '@acme/calls:tide-2']) {
    const put = await call('PUT', { cookie, body: { style } });
    assert.equal(put.status, 200);
    assert.equal(put.json.style, style);
  }
  assert.equal((await call('GET', { cookie: bobCookie })).json.style, null);

  for (const body of [{}, { style: '' }, { style: 7 }, { style: 'a b' }, { style: 'acme:' }, { style: 'a:b:c' },
    { style: 'x'.repeat(256) }, { style: 'bars', extra: 1 }]) {
    assert.equal((await call('PUT', { cookie, body })).status, 400, JSON.stringify(body));
  }
  assert.equal((await call('GET', { cookie })).json.style, '@acme/calls:tide-2', 'a refused write changes nothing');

  assert.equal((await call('PUT', { cookie, body: { style: null } })).json.style, null);
  assert.equal((await call('GET', { cookie })).json.style, null);
});
