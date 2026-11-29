/**
 * `GET /api/plugins/:id/-/team`: the team document of an active team pack,
 * served to a signed-in person who may create agents, from the file the
 * loader admitted. Refusals first: anonymous (401), a token — what an agent
 * or the CLI holds — and an account without `agents:manage` (403), then a
 * pack the caller does not see, an unknown id, a disabled pack (404).
 */
import { createTestAccount, grantTestPermissions } from '../../tests/helpers/accounts.js';
import '../test-home.js';
import '../../tests/helpers/paid-license.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash, randomUUID } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import express from 'express';
import { Context } from '@deepseek-ai/cordis';
import type { ModuleSetting } from '../config/schema.js';

const { createHttpPlugin } = await import('../kernel/http-service.js');
const { PluginLoader } = await import('./loader.js');
const { daemonHost } = await import('./context.js');
const { registerRoutes } = await import('../plugins-bundled/plugins/routes.js');
const { attachPluginLoader } = await import('./runtime.js');
const { dbApi } = await import('../db.js');

const PACK_ID = 'acme-writing-team';
const DOCUMENT = `${JSON.stringify({
  format: 'timon-agent-import',
  version: 1,
  source: { app: 'timon' },
  agents: [{ key: 'editor', displayName: 'Editor', sourceRef: 'editor' }],
}, null, 2)}\n`;

/** Pure by default; a combined pack adds a page and its client half. */
let packTimon: Record<string, unknown> = { kind: 'team' };

function writePack(root: string): void {
  const dir = join(root, 'node_modules', '@acme', 'team-writing');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'package.json'), JSON.stringify({
    name: '@acme/team-writing',
    version: '1.0.0',
    timon: { id: PACK_ID, apiVersion: 21, label: 'Writing team', author: 'Acme', permissions: [], team: { manifest: 'team.json' }, ...packTimon },
  }));
  writeFileSync(join(dir, 'team.json'), DOCUMENT);
  writeFileSync(join(dir, 'client.js'), 'export default {};\n');
  writeFileSync(join(root, 'package.json'), JSON.stringify({ name: 'timon-plugins', private: true, dependencies: { '@acme/team-writing': 'file:pack' } }));
}

function account(permissions: string[]): string {
  const id = randomUUID();
  createTestAccount(dbApi, { id, email: `team-${id}@example.test`, name: 'Ada', passwordHash: 'unused', status: 'active' });
  grantTestPermissions(dbApi, id, permissions);
  return id;
}

/** What `developer.unsignedPlugins` says; the packs of these tests are unsigned. */
let unsignedLoads = true;

async function withDaemon(plugins: Record<string, ModuleSetting>, body: (get: (headers?: Record<string, string>, id?: string) => Promise<Response>, update: () => Promise<void>) => Promise<void>): Promise<void> {
  const app = express();
  // What the daemon's auth middleware sets: a session named by a test header, or a token.
  app.use((req, _res, next) => {
    const user = dbApi.getUserById(String(req.headers['x-test-user'] ?? ''));
    if (user) req.auth = { kind: 'session', user, isSuperadmin: user.is_superadmin };
    if (req.headers['x-test-token'] === 'daemon') req.auth = { kind: 'daemon-token', user: null, isSuperadmin: true };
    if (req.headers['x-test-token'] === 'mission') {
      const owner = dbApi.getUserById(String(req.headers['x-test-owner'] ?? '')) ?? null;
      req.auth = { kind: 'api-token', user: owner, isSuperadmin: false, actorId: 'agent', permissions: ['agents:manage', `plugin:${PACK_ID}`] };
    }
    next();
  });
  const ctx = new Context();
  await ctx.plugin(createHttpPlugin(app));
  registerRoutes(ctx.http.router());
  const dir = mkdtempSync(join(tmpdir(), 'timon-team-route-'));
  writePack(dir);
  const loader = new PluginLoader(ctx, { dir, host: daemonHost(ctx), plugins: () => plugins, allowUnsigned: () => unsignedLoads });
  attachPluginLoader(app, loader);
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    await loader.update();
    await body((headers = {}, id = PACK_ID) => fetch(`${base}/api/plugins/${id}/-/team`, { headers }), () => loader.update());
  } finally {
    await loader.dispose();
    await new Promise((resolve) => server.close(resolve));
    await ctx.fiber.dispose();
    rmSync(dir, { recursive: true, force: true });
  }
}

test('-/team: anonymous 401, any token 403, an account without agents:manage 403', async () => {
  await withDaemon({}, async (get) => {
    const anonymous = await get();
    assert.equal(anonymous.status, 401);
    assert.deepEqual(await anonymous.json(), { error: 'unauthorized' }, 'nothing of the pack');

    // An agent proposes a team; it never fetches one to install, with any token.
    const owner = account(['agents:manage', `plugin:${PACK_ID}`]);
    for (const headers of [{ 'x-test-token': 'daemon' }, { 'x-test-token': 'mission', 'x-test-owner': owner }]) {
      const res = await get(headers);
      assert.equal(res.status, 403, JSON.stringify(headers));
      assert.equal(((await res.json()) as { code?: string }).code, 'person_required');
    }

    const reader = account(['agents:read', `plugin:${PACK_ID}`]);
    const refused = await get({ 'x-test-user': reader });
    assert.equal(refused.status, 403);
    assert.doesNotMatch(await refused.text(), /Editor/, 'no part of the document');
  });
});

test('-/team: a person who may create agents gets the document as shipped, with its SHA-256', async () => {
  await withDaemon({}, async (get) => {
    const ada = account(['agents:manage', `plugin:${PACK_ID}`]);
    const res = await get({ 'x-test-user': ada });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await res.json(), {
      pluginId: PACK_ID,
      version: '1.0.0',
      sha256: createHash('sha256').update(DOCUMENT).digest('hex'),
      document: DOCUMENT,
    });
  });
});

test('-/team: a pack the account does not see, an unknown id, a disabled pack: 404', async () => {
  const plugins: Record<string, ModuleSetting> = {};
  await withDaemon(plugins, async (get, update) => {
    const hidden = account(['agents:manage']);
    assert.equal((await get({ 'x-test-user': hidden })).status, 404);
    const ada = account(['agents:manage', `plugin:${PACK_ID}`, 'plugin:absent-pack']);
    assert.equal((await get({ 'x-test-user': ada }, 'absent-pack')).status, 404);
    assert.equal((await get({ 'x-test-user': ada }, '..%2F..%2Fetc')).status, 404);
    plugins[PACK_ID] = false;
    await update();
    assert.equal((await get({ 'x-test-user': ada })).status, 404);
  });
});

test('-/team: outside developer mode an unsigned pure pack loads and its team is read; a pack with code is not loaded (docs: plugins/team.md)', async () => {
  unsignedLoads = false;
  try {
    await withDaemon({}, async (get) => {
      const ada = account(['agents:manage', `plugin:${PACK_ID}`]);
      assert.equal((await get({ 'x-test-user': ada })).status, 200);
    });
    packTimon = { kind: ['team', 'page'], route: '/writing', client: { entry: 'client.js', slots: ['page'] }, permissions: ['agents:read'] };
    await withDaemon({}, async (get) => {
      const ada = account(['agents:manage', `plugin:${PACK_ID}`]);
      const res = await get({ 'x-test-user': ada });
      assert.equal(res.status, 404);
      assert.doesNotMatch(await res.text(), /Editor/);
    });
  } finally {
    unsignedLoads = true;
    packTimon = { kind: 'team' };
  }
});
