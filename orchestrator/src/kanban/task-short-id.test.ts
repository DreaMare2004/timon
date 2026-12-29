import '../test-home.js';
/**
 * `GET /api/tasks/:id` with a shortened id, as logs and reports print it: a
 * unique prefix answers the task, an ambiguous one is refused, and a task the
 * caller may not read neither answers nor makes a prefix ambiguous.
 */
import assert from 'node:assert/strict';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { after, test } from 'node:test';
import express from 'express';
import type { RequestAuth } from '../users/identity.js';

await import('../../tests/helpers/paid-license.js');
await import('../../tests/helpers/claude-provider.js');
const { createTestAccount, grantTestPermissions } = await import('../../tests/helpers/accounts.js');
const { dbApi } = await import('../db.js');
const { createProject } = await import('../projects.js');
await import('../../tests/helpers/board.js');
const { registerRoutes } = await import('../../../plugins/kanban/src/routes.js');
const { registerProjectMembershipSource } = await import('../users/project-access.js');
const { createDaemonAuthMiddleware } = await import('../plugins-bundled/http/auth.js');

const alice = createTestAccount(dbApi, { email: 'short-alice@test.local', name: 'Alice', passwordHash: 'unused' });
const bob = createTestAccount(dbApi, { email: 'short-bob@test.local', name: 'Bob', passwordHash: 'unused' });
for (const account of [alice, bob]) grantTestPermissions(dbApi, account.id, ['kanban:read', 'kanban:write']);
const sessions: Record<string, RequestAuth> = {
  alice: { kind: 'session', user: alice, isSuperadmin: false },
  bob: { kind: 'session', user: bob, isSuperadmin: false },
};

const UNIQUE = 'a1b2c3d4-1111-4111-8111-111111111111';
const TWIN_1 = 'beefcafe-1111-4111-8111-111111111111';
const TWIN_2 = 'beefcafe-2222-4222-8222-222222222222';
const BOB_ONLY = 'b0bb0bb0-1111-4111-8111-111111111111';
const BOB_TWIN_1 = 'b0b2b0b2-1111-4111-8111-111111111111';
const BOB_TWIN_2 = 'b0b2b0b2-2222-4222-8222-222222222222';
const SHARED_ALICE = 'cafe0001-1111-4111-8111-111111111111';
const SHARED_BOB = 'cafe0001-2222-4222-8222-222222222222';
for (const id of [UNIQUE, TWIN_1, TWIN_2, SHARED_ALICE]) dbApi.createTask(id, `alice ${id}`, 'helper', { ownerUserId: alice.id });
for (const id of [BOB_ONLY, BOB_TWIN_1, BOB_TWIN_2, SHARED_BOB]) dbApi.createTask(id, `bob ${id}`, 'helper', { ownerUserId: bob.id });

async function serve(app: express.Express): Promise<string> {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  after(() => server.close());
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

const app = express();
app.use((req, _res, next) => { req.auth = sessions[req.header('x-test-who') ?? '']; next(); });
app.use(express.json());
registerRoutes(app);
const base = await serve(app);

type Body = { task?: { id: string }; error?: string; code?: string };
async function get(id: string, who: string): Promise<{ status: number; body: Body }> {
  const res = await fetch(`${base}/api/tasks/${id}`, { headers: { 'x-test-who': who } });
  return { status: res.status, body: await res.json() as Body };
}

test('the full id answers the task', async () => {
  const { status, body } = await get(UNIQUE, 'alice');
  assert.equal(status, 200);
  assert.equal(body.task?.id, UNIQUE);
});

test('a unique prefix of 8 characters or more answers the same task, in any case', async () => {
  for (const prefix of ['a1b2c3d4', 'A1B2C3D4', 'a1b2c3d4-1111', UNIQUE.slice(0, 35)]) {
    const { status, body } = await get(prefix, 'alice');
    assert.equal(status, 200, prefix);
    assert.equal(body.task?.id, UNIQUE, prefix);
  }
});

test('a prefix shared by two visible tasks is refused, a longer one tells them apart', async () => {
  const { status, body } = await get('beefcafe', 'alice');
  assert.equal(status, 409);
  assert.equal(body.code, 'task_body_invalid');
  assert.match(body.error ?? '', /several tasks have an id starting with beefcafe/);
  assert.equal(body.task, undefined);
  assert.equal((await get('beefcafe-2', 'alice')).body.task?.id, TWIN_2);
});

test('a prefix that is too short, unknown or not of a UUID is not found', async () => {
  for (const prefix of ['a1b2c3d', 'a1b2c3d5', 'a1b2c3d%25', 'a1b2c3d_', 'a1b2c3d4*', '--------', `${UNIQUE}0`]) {
    assert.equal((await get(prefix, 'alice')).status, 404, prefix);
  }
});

test('the tasks of another account neither answer nor make a prefix ambiguous', async () => {
  const missing = await get('00000000', 'alice');
  for (const prefix of ['b0bb0bb0', 'b0b2b0b2', BOB_ONLY]) {
    assert.deepEqual(await get(prefix, 'alice'), missing, prefix);
  }
  assert.equal((await get('b0b2b0b2', 'bob')).status, 409);
  assert.equal((await get('cafe0001', 'alice')).body.task?.id, SHARED_ALICE);
  assert.equal((await get('cafe0001', 'bob')).body.task?.id, SHARED_BOB);
});

test('an anonymous caller is refused by the real auth middleware', async () => {
  const guarded = express();
  guarded.use(createDaemonAuthMiddleware({ token: 'daemon-secret-for-test', required: true }));
  registerRoutes(guarded);
  const url = await serve(guarded);
  for (const id of [UNIQUE, 'a1b2c3d4', 'beefcafe', '00000000']) {
    assert.equal((await fetch(`${url}/api/tasks/${id}`)).status, 401, id);
  }
});

// Last: it turns the install members-only for the rest of the file.
test('once projects are shared, membership decides which tasks a prefix reaches', async () => {
  createProject('x', { name: 'X' });
  createProject('y', { name: 'Y' });
  dbApi.setProjectOwner('y', bob.id);
  const inX = 'dada0001-1111-4111-8111-111111111111';
  const inY = 'dada0001-2222-4222-8222-222222222222';
  dbApi.createTask(inX, 'bob on x', 'helper', { ownerUserId: bob.id, project: 'x' });
  dbApi.createTask(inY, 'bob on y', 'helper', { ownerUserId: bob.id, project: 'y' });
  const handle = registerProjectMembershipSource('acme-team', () => [{ project: 'x', role: 'reader' }]);
  after(() => handle.release());
  assert.equal((await get('dada0001', 'alice')).body.task?.id, inX);
  assert.equal((await get('dada0001-2', 'alice')).status, 404);
  assert.equal((await get('dada0001', 'bob')).status, 409);
});
