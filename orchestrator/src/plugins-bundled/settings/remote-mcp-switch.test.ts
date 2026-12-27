/**
 * Turning on the MCP access for outside AI apps: off by default, and only the
 * administrator does it, signed in. Every other caller is refused.
 */
import { createTestAccount, grantTestPermissions } from '../../../tests/helpers/accounts.js';
import '../../test-home.js';
import '../../../tests/helpers/paid-license.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { registerRoutes } from './routes.js';
import { createDaemonAuthMiddleware } from '../http/auth.js';
import { dbApi } from '../../db.js';
import { remoteMcpEnabled } from '../../remote-mcp/switch.js';
import { issueMissionApiToken } from '../../users/api-tokens.js';
import { hashSessionToken, SESSION_COOKIE } from '../../users/session.js';

process.env.TIMON_RESOURCE_GUARD_ENABLED = '0';
delete process.env.TIMON_REMOTE_MCP;

const app = express();
app.use(createDaemonAuthMiddleware({ token: 'test-daemon', required: true }));
app.use(express.json());
registerRoutes(app);
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
test.after(() => { server.close(); });

const account = (name: string, isSuperadmin = false) => {
  const row = createTestAccount(dbApi, { email: `${name}@example.test`, name, passwordHash: 'unused', isSuperadmin });
  if (!isSuperadmin) grantTestPermissions(dbApi, row.id, ['settings:write', 'page:/settings']);
  dbApi.createSession({ userId: row.id, tokenHash: hashSessionToken(`${name}-session`), expiresAt: Date.now() + 60_000 });
  return row;
};
const admin = account('admin', true);
account('settings');

const session = (name: string) => ({ cookie: `${SESSION_COOKIE}=${name}-session` });
const put = async (headers: Record<string, string>, value: unknown): Promise<number> => (await fetch(`${base}/api/settings/TIMON_REMOTE_MCP`, {
  method: 'PUT', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify({ value }),
})).status;

test('off by default', () => { assert.equal(remoteMcpEnabled(), false); });

test('nobody but the signed-in administrator turns it on', async () => {
  const missionId = randomUUID();
  dbApi.createMission(missionId, 'dev.agent', 'work', undefined, admin.id);
  const mission = { authorization: `Bearer ${issueMissionApiToken(missionId)}` };
  assert.equal(await put({}, 'true'), 401, 'anonymous');
  for (const value of ['true', true, '1', 'on', ' TRUE ']) {
    assert.equal(await put(session('settings'), value), 403, 'a member who writes settings');
    assert.equal(await put({ authorization: 'Bearer test-daemon' }, value), 403, 'the daemon token');
    assert.equal(await put(mission, value), 403, "a superadmin's mission");
  }
  assert.equal(remoteMcpEnabled(), false);
});

test('the administrator turns it on, and whoever writes the settings turns it off', async () => {
  assert.equal(await put(session('admin'), 'true'), 200);
  assert.equal(remoteMcpEnabled(), true);
  assert.equal(await put({}, 'false'), 401);
  assert.equal(remoteMcpEnabled(), true);
  assert.equal(await put(session('settings'), 'false'), 200);
  assert.equal(remoteMcpEnabled(), false);
});
