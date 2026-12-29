/**
 * The MCP tool `mission_rename`, from the server process to the database: the
 * real daemon authentication, the real `POST /api/missions/:id/title` and the
 * token of a real mission. A rename is saved as `manual` and says which mission
 * made it; a mission the token's account does not own answers 404 and keeps
 * its name.
 *
 * `npm test -- src/mcp-mission-rename.test.ts`
 */
import './test-home.js';
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import express from 'express';
import type { BusEvent } from './bus.js';
import { createTestAccount } from '../tests/helpers/accounts.js';
import { session } from '../tests/helpers/mcp-cli-parity.js';

await import('../tests/helpers/paid-license.js');
const { dbApi } = await import('./db.js');
const { bus } = await import('./bus.js');
const { issueMissionApiToken } = await import('./users/api-tokens.js');
const { createDaemonAuthMiddleware } = await import('./plugins-bundled/http/auth.js');
const { registerRoutes } = await import('./plugins-bundled/missions/routes.js');

const owner = createTestAccount(dbApi, { email: 'rename-owner@test.local', name: 'Owner', passwordHash: 'unused' });
const other = createTestAccount(dbApi, { email: 'rename-other@test.local', name: 'Other', passwordHash: 'unused' });

function mission(userId: string): string {
  const id = randomUUID();
  dbApi.createMission(id, 'acme.main', 'Plan the release', undefined, userId);
  return id;
}
/** The mission that calls the tool, and its token. */
const caller = mission(owner.id);
const token = issueMissionApiToken(caller);

const app = express();
app.use(express.json());
app.use(createDaemonAuthMiddleware({ token: 'the-daemon-token', required: true }));
registerRoutes(app);
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
after(() => { server.closeAllConnections(); server.close(); });

async function rename(args: Record<string, unknown>, bearer = token): Promise<{ isError: boolean; text: string }> {
  const [reply] = await session(base, [{ method: 'tools/call', params: { name: 'mission_rename', arguments: args } }], false, { TIMON_API_TOKEN: bearer });
  return { isError: reply?.result?.isError === true, text: reply?.result?.content?.[0]?.text ?? '' };
}
const saved = (id: string) => [dbApi.getMission(id)?.title ?? null, dbApi.getMission(id)?.title_source ?? null];

test('an agent renames a mission of its account: manual, signed by the calling mission, never overwritten by a generated title', async () => {
  const id = mission(owner.id);
  dbApi.setMissionTitleIfUnclaimed(id, 'Generated', 'generated');
  const origins: unknown[] = [];
  const on = (ev: BusEvent) => { if (ev.kind === 'mission_title_changed' && ev.missionId === id) origins.push(ev.origin); };
  bus.on('event', on);
  try {
    const reply = await rename({ mission_id: id, title: '  Release   plan ' });
    assert.equal(reply.isError, false, reply.text);
    assert.deepEqual(JSON.parse(reply.text), { ok: true, title: 'Release plan', title_source: 'manual' });
  } finally { bus.off('event', on); }
  assert.deepEqual(saved(id), ['Release plan', 'manual']);
  assert.deepEqual(origins, [{ kind: 'agent', id: caller }]);
  assert.equal(dbApi.setMissionTitleIfUnclaimed(id, 'Generated again', 'generated'), false);
});

test('null and an empty string both clear the name and its source', async () => {
  for (const title of [null, '']) {
    const id = mission(owner.id);
    dbApi.setMissionTitle(id, 'Release plan');
    const reply = await rename({ mission_id: id, title });
    assert.deepEqual(JSON.parse(reply.text), { ok: true, title: null, title_source: null });
    assert.deepEqual(saved(id), [null, null]);
  }
});

test('a mission of another account answers like one that does not exist, and keeps its name', async () => {
  const theirs = mission(other.id);
  dbApi.setMissionTitle(theirs, 'Private');
  for (const id of [theirs, randomUUID()]) {
    const reply = await rename({ mission_id: id, title: 'Taken over' });
    assert.equal(reply.isError, true);
    assert.match(reply.text, /404/);
    assert.match(reply.text, /mission_not_found/);
  }
  assert.deepEqual(saved(theirs), ['Private', 'manual']);
});

test('without a valid token the rename is refused', async () => {
  const id = mission(owner.id);
  const reply = await rename({ mission_id: id, title: 'Anonymous' }, 'not-a-token');
  assert.equal(reply.isError, true);
  assert.match(reply.text, /401/);
  const anonymous = await fetch(`${base}/api/missions/${id}/title`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: 'Anonymous' }),
  });
  assert.equal(anonymous.status, 401);
  assert.deepEqual(saved(id), [null, null]);
});

test('a title that is too long, not a string or forgotten is refused, and the name stays', async () => {
  const id = mission(owner.id);
  dbApi.setMissionTitle(id, 'Release plan');
  for (const title of ['x'.repeat(201), 42]) {
    const reply = await rename({ mission_id: id, title });
    assert.equal(reply.isError, true);
    assert.match(reply.text, /400/);
    assert.match(reply.text, /title_invalid/);
  }
  const forgotten = await rename({ mission_id: id });
  assert.equal(forgotten.isError, true);
  assert.match(forgotten.text, /title is required/);
  assert.deepEqual(saved(id), ['Release plan', 'manual']);
});
