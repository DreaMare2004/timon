/**
 * POST /api/prefs/notices-first-opened — when the account first opened the
 * app, the start of the notices scheduled "after N days". Anonymous is
 * refused by the route itself, a daemon token with no account cannot write,
 * the date is the server's and never moves, and each account has its own.
 *
 * Witness server on 127.0.0.1:0, never :3000.
 */
import { createTestAccount } from '../../../tests/helpers/accounts.js';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';

process.env.TIMON_HOME = mkdtempSync(join(tmpdir(), 'timon-notices-first-opened-'));
await import('../../../tests/helpers/paid-license.js');
process.env.TIMON_RESOURCE_GUARD_ENABLED = '0';

const { createDaemonAuthMiddleware } = await import('../http/auth.js');
const { registerRoutes } = await import('./routes.js');
const { dbApi } = await import('../../db.js');
const { SESSION_COOKIE, hashSessionToken, issueSessionToken } = await import('../../users/session.js');

const TOKEN = 'witness-first-opened-daemon-token';
const PATH = '/api/prefs/notices-first-opened';

const app = express();
// `required: false`: anonymous reaches the route while no account exists, so
// the refusal tested first is the route's own, not the middleware's.
app.use(createDaemonAuthMiddleware({ token: TOKEN, required: false }));
app.use(express.json());
registerRoutes(app, { setupPolicy: 'free' });

const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const { port } = server.address() as AddressInfo;
assert.notEqual(port, 3000, 'the witness must not take the production port');
const base = `http://127.0.0.1:${port}`;

test.after(() => { server.close(); });

function sessionFor(userId: string): string {
  const raw = issueSessionToken();
  dbApi.createSession({ tokenHash: hashSessionToken(raw), userId, expiresAt: Date.now() + 60_000 });
  return raw;
}

async function post(opts: { body?: unknown; cookie?: string; bearer?: string } = {}): Promise<{ status: number; json: { firstOpenedAt?: unknown } }> {
  const headers: Record<string, string> = {};
  if (opts.body !== undefined) headers['content-type'] = 'application/json';
  if (opts.cookie) headers.cookie = `${SESSION_COOKIE}=${encodeURIComponent(opts.cookie)}`;
  if (opts.bearer) headers.authorization = `Bearer ${opts.bearer}`;
  const res = await fetch(`${base}${PATH}`, { method: 'POST', headers, ...(opts.body === undefined ? {} : { body: JSON.stringify(opts.body) }) });
  return { status: res.status, json: await res.json() as { firstOpenedAt?: unknown } };
}

test('anonymous is refused by the route; a daemon token with no account cannot write', async () => {
  assert.equal(dbApi.countUsers(), 0, 'the middleware lets anonymous through only with no account');
  assert.equal((await post()).status, 401);
  assert.equal((await post({ bearer: TOKEN })).status, 403);
});

test('the first call records the server\'s time; later ones return it unchanged, on every client of the account', async () => {
  const ada = createTestAccount(dbApi, { email: 'ada@example.com', name: 'Ada', passwordHash: 'x', isSuperadmin: false });
  const before = Date.now();
  const first = await post({ cookie: sessionFor(ada.id) });
  assert.equal(first.status, 200);
  const at = Date.parse(String(first.json.firstOpenedAt));
  assert.ok(at >= before && at <= Date.now());
  await new Promise((resolve) => setTimeout(resolve, 5));
  const again = await post({ cookie: sessionFor(ada.id) });
  assert.equal(again.json.firstOpenedAt, first.json.firstOpenedAt, 'another client reads the same date');
  // The chrome prefs of a row created by this call stay the defaults.
  assert.equal(dbApi.userPrefsGet(ada.id).scheme, dbApi.userPrefsGet(null).scheme);
  // Showing the closed cards again does not restart the count.
  dbApi.userDismissedNoticesClear(ada.id);
  assert.equal((await post({ cookie: sessionFor(ada.id) })).json.firstOpenedAt, first.json.firstOpenedAt);
});

test('a client cannot choose the date; each account has its own', async () => {
  const bob = createTestAccount(dbApi, { email: 'bob@example.com', name: 'Bob', passwordHash: 'x', isSuperadmin: false });
  const cookie = sessionFor(bob.id);
  assert.equal((await post({ cookie, body: { firstOpenedAt: '2020-01-01T00:00:00.000Z' } })).status, 400);
  const own = await post({ cookie });
  assert.notEqual(own.json.firstOpenedAt, '2020-01-01T00:00:00.000Z');
  const dbExisting = dbApi.userNoticesFirstOpenedMark(bob.id, 1);
  assert.equal(new Date(dbExisting).toISOString(), own.json.firstOpenedAt, 'set once, never moved');
});
