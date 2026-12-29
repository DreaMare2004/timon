import '../../test-home.js';
/**
 * `PATCH /api/projects/:slug/roles/:role` and the role's MCP servers: a request
 * that does not name them (the agent editor, `timon project set-role`, the
 * `project_set_role` tool) keeps them, an explicit list replaces them.
 */
import assert from 'node:assert/strict';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';
import express from 'express';
import type { RequestAuth } from '../../users/identity.js';

await import('../../../tests/helpers/paid-license.js');
const { createTestAccount, grantTestPermissions } = await import('../../../tests/helpers/accounts.js');
const { dbApi } = await import('../../db.js');
const { createProject, readRoles, setRole } = await import('../../projects.js');
const { registerProjectRoutes } = await import('./project-routes.js');
const { createDaemonAuthMiddleware } = await import('../http/auth.js');

const reader = createTestAccount(dbApi, { email: 'role-reader@example.com', name: 'Reader', passwordHash: 'unused' });
grantTestPermissions(dbApi, reader.id, ['projects:read']);

const auths: Record<string, RequestAuth> = {
  operator: { kind: 'daemon-token', user: null, isSuperadmin: true },
  reader: { kind: 'session', user: reader, isSuperadmin: false },
};

// A caller known by name carries its identity; anybody else meets the real middleware.
const authenticate = createDaemonAuthMiddleware({ token: 'test-token', required: true });
const app = express();
app.use(express.json());
app.use((req, res, next) => {
  const auth = auths[req.header('x-test-who') ?? ''];
  if (!auth) { authenticate(req, res, next); return; }
  req.auth = auth;
  next();
});
registerProjectRoutes(app);
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const { port } = server.address() as AddressInfo;
test.after(() => { server.closeAllConnections(); server.close(); });

async function patch(slug: string, body: unknown, who = 'operator'): Promise<number> {
  const res = await fetch(`http://127.0.0.1:${port}/api/projects/${slug}/roles/review`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json', 'x-test-who': who },
    body: JSON.stringify(body),
  });
  await res.arrayBuffer();
  return res.status;
}

/** A project whose review role holds two servers, next to a role that must not move. */
function seed(slug: string): void {
  createProject(slug, {});
  setRole(slug, 'code', { agent: 'someone', mcp_servers: ['other'] });
  setRole(slug, 'review', { agent: 'linus', model: 'opus', mcp_servers: ['notes', 'docs'] });
}

test('a PATCH without `mcp_servers` keeps the ones the role holds', async () => {
  seed('keep');
  assert.equal(await patch('keep', { agent: 'linus', model: 'sonnet' }), 200);
  assert.deepEqual(readRoles('keep'), {
    code: { agent: 'someone', mcp_servers: ['other'] },
    review: { agent: 'linus', model: 'sonnet', mcp_servers: ['notes', 'docs'] },
  });
  // The servers belong to the role: another holder takes them over.
  assert.equal(await patch('keep', { agent: 'ada' }), 200);
  assert.deepEqual(readRoles('keep').review, { agent: 'ada', mcp_servers: ['notes', 'docs'] });
});

test('a role that holds no server gains none', async () => {
  createProject('bare', {});
  assert.equal(await patch('bare', { agent: 'linus' }), 200);
  assert.deepEqual(readRoles('bare').review, { agent: 'linus' });
});

test('an explicit list replaces them, and an empty one clears them', async () => {
  seed('explicit');
  assert.equal(await patch('explicit', { agent: 'linus', mcp_servers: ['docs'] }), 200);
  assert.deepEqual(readRoles('explicit').review?.mcp_servers, ['docs']);
  assert.equal(await patch('explicit', { agent: 'linus', mcp_servers: [] }), 200);
  assert.deepEqual(readRoles('explicit').review?.mcp_servers, []);
});

test('clearing the role drops its servers: a later pin starts from none', async () => {
  seed('cleared');
  assert.equal(await patch('cleared', { agent: '' }), 200);
  assert.equal(readRoles('cleared').review, undefined);
  assert.equal(await patch('cleared', { agent: 'linus' }), 200);
  assert.deepEqual(readRoles('cleared').review, { agent: 'linus' });
});

test('an anonymous caller and one without projects:manage are refused, and nothing changes', async () => {
  seed('guarded');
  const before = readRoles('guarded');
  assert.equal(await patch('guarded', { agent: 'linus', mcp_servers: [] }, 'nobody'), 401);
  assert.equal(await patch('guarded', { agent: 'linus', mcp_servers: [] }, 'reader'), 403);
  assert.deepEqual(readRoles('guarded'), before);
});
