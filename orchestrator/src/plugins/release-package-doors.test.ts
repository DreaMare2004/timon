/**
 * The voice packages of the release open with `missions:spawn`, as calling did
 * before they were packages: their line in the gallery, their browser half and
 * their own router. Nothing else opens, and nobody else's package does. A real
 * loader and real requests: the proof that a package comes with the release has
 * to reach each of the three doors.
 */
import '../test-home.js';
import '../../tests/helpers/paid-license.js';
import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { Context } from '@deepseek-ai/cordis';

const { createHttpPlugin } = await import('../kernel/http-service.js');
const { createDaemonAuthMiddleware } = await import('../plugins-bundled/http/auth.js');
const { registerRoutes } = await import('../plugins-bundled/plugins/routes.js');
const { PluginLoader } = await import('./loader.js');
const { attachPluginLoader } = await import('./runtime.js');
const { daemonHost } = await import('./context.js');
const { PLUGIN_API_VERSION } = await import('./manifest.js');
const { surfacesForViewer } = await import('../users/surfaces.js');
const { publicPlugins } = await import('./runtime.js');
const { hashPassword } = await import('../users/password.js');
const { registerRoutes: registerUserRoutes } = await import('../plugins-bundled/users/routes.js');
const { SESSION_COOKIE } = await import('../users/session.js');
const { dbApi } = await import('../db.js');
const { createTestAccount, grantTestPermissions } = await import('../../tests/helpers/accounts.js');

const IDS = ['call', 'gpt-live', 'acme-voice'] as const;
/** Where the files come from, as the loader finds them. */
type Origin = 'shipped' | 'altered' | 'installed';

function writePackage(dir: string, id: string): void {
  mkdirSync(join(dir, 'lib'), { recursive: true });
  writeFileSync(join(dir, 'package.json'), JSON.stringify({
    name: `@fixtures/${id}`, version: '1.0.0', private: true, type: 'module', main: 'lib/index.js',
    exports: { '.': './lib/index.js', './client': './lib/client.js' },
    timon: {
      id, apiVersion: PLUGIN_API_VERSION, kind: ['page'], label: id, description: 'doors fixture', permissions: [], route: `/${id}`,
      // Said by the package of itself: worth nothing.
      author: 'Timon', client: { slots: ['page', 'nav.item'], external: ['react'], mode: 'esm' },
    },
  }));
  writeFileSync(join(dir, 'lib', 'index.js'), [
    `export const name = '${id}'`,
    "export function apply(ctx) { ctx.router().get('/who', (_req, res) => res.json({ user: ctx.user()?.id ?? null })) }",
    '',
  ].join('\n'));
  writeFileSync(join(dir, 'lib', 'client.js'), `export const name = '${id}'\n`);
}

async function daemon(t: TestContext, origin: Origin) {
  const root = mkdtempSync(join(tmpdir(), 'timon-doors-'));
  const installed = join(root, 'installed');
  mkdirSync(installed, { recursive: true });
  const dirs = IDS.map((id) => ({ id, dir: origin === 'installed' ? join(installed, 'node_modules', '@fixtures', id) : join(root, 'release', id) }));
  for (const { id, dir } of dirs) writePackage(dir, id);
  writeFileSync(join(installed, 'package.json'), JSON.stringify({
    dependencies: origin === 'installed' ? Object.fromEntries(IDS.map((id) => [`@fixtures/${id}`, 'file:fixture'])) : {},
  }));

  const app = express();
  app.use(createDaemonAuthMiddleware({ token: 'witness-daemon-token', required: true }));
  app.use(express.json());
  registerUserRoutes(app, { setupPolicy: 'free' });
  const ctx = new Context();
  await ctx.plugin(createHttpPlugin(app));
  const loader = new PluginLoader(ctx, {
    dir: installed, host: daemonHost(ctx), publicKeys: [], allowUnsigned: () => true,
    builtins: () => (origin === 'installed' ? [] : dirs.map(({ id, dir }) => ({
      pkg: `@fixtures/${id}`, dir, trust: origin === 'shipped' ? { ok: true as const } : { ok: false as const, message: 'lib/index.js does not match the release manifest' },
    }))),
  });
  attachPluginLoader(app, loader);
  registerRoutes(app);
  for (const status of await loader.update()) assert.equal(status.state, 'active', status.error ?? '');
  const server = app.listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  t.after(async () => { await loader.dispose(); server.close(); await ctx.fiber.dispose(); });
  const get = (path: string, cookie?: string) => fetch(`${base}${path}`, { headers: cookie ? { cookie } : {} });
  return {
    loader, base, get,
    /** What each door answers: listed or not, then two statuses. */
    async doors(id: string, cookie?: string): Promise<[boolean | number, number, number]> {
      const gallery = await get('/api/plugins', cookie);
      const listed = gallery.ok ? ((await gallery.json()) as { plugins: { id: string }[] }).plugins.some((p) => p.id === id) : gallery.status;
      return [listed, (await get(`/plugins/${id}/client.js`, cookie)).status, (await get(`/api/plugins/${id}/who`, cookie)).status];
    },
  };
}

let accounts = 0;
async function member(base: string, permissions: string[]): Promise<string> {
  const email = `member-${accounts += 1}@example.com`;
  const user = createTestAccount(dbApi, { email, name: email, passwordHash: await hashPassword('a-long-secret'), isSuperadmin: false });
  grantTestPermissions(dbApi, user.id, permissions);
  const login = await fetch(`${base}/api/auth/login`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: 'a-long-secret' }),
  });
  assert.equal(login.status, 200);
  const line = login.headers.getSetCookie().find((l) => l.startsWith(`${SESSION_COOKIE}=`));
  assert.ok(line);
  return line.split(';')[0]!;
}

const OPEN = [true, 200, 200] as const;
const SHUT = [false, 404, 404] as const;
// With an account on the machine, nobody is the operator by default any more.
createTestAccount(dbApi, { email: 'admin@example.com', name: 'Admin', passwordHash: await hashPassword('a-long-secret'), isSuperadmin: true });

test('the voice packages of the release open the three doors to who may start a mission, and to nobody else', async (t) => {
  const { base, doors } = await daemon(t, 'shipped');
  const caller = await member(base, ['missions:spawn']);
  const reader = await member(base, ['missions:read', 'page:/chat']);
  for (const id of ['call', 'gpt-live']) {
    assert.deepEqual(await doors(id, caller), OPEN, id);
    assert.deepEqual(await doors(id, reader), SHUT, id);
    assert.deepEqual(await doors(id), [401, 401, 401], `${id}, nobody signed in`);
  }
});

test('a refusal wins, by name, under the former name or of every plugin', async (t) => {
  const { base, doors } = await daemon(t, 'shipped');
  for (const [refusal, shut] of [
    ['-plugin:call', ['call']], ['-plugin:gpt-live', ['gpt-live']], ['-plugin:@timon/gpt-live', ['gpt-live']],
    ['-plugin:*', ['call', 'gpt-live']], ['-missions:spawn', ['call', 'gpt-live']],
  ] as const) {
    const cookie = await member(base, ['missions:spawn', refusal]);
    for (const id of ['call', 'gpt-live'] as const) {
      assert.deepEqual(await doors(id, cookie), (shut as readonly string[]).includes(id) ? SHUT : OPEN, `${id} with ${refusal}`);
    }
  }
});

test('the same id gets nothing from another source, nor from files the release no longer vouches for', async (t) => {
  for (const origin of ['installed', 'altered'] as const) {
    const { base, doors } = await daemon(t, origin);
    const caller = await member(base, ['missions:spawn']);
    const granted = await member(base, ['missions:spawn', 'plugin:call']);
    for (const id of ['call', 'gpt-live']) assert.deepEqual(await doors(id, caller), SHUT, `${id}, ${origin}`);
    assert.deepEqual(await doors('call', granted), OPEN, `${origin}: its own grant still opens it`);
  }
});

test('any other package keeps asking for its own grant, shipped or not', async (t) => {
  const { base, doors } = await daemon(t, 'shipped');
  assert.deepEqual(await doors('acme-voice', await member(base, ['missions:spawn'])), SHUT);
  assert.deepEqual(await doors('acme-voice', await member(base, ['missions:spawn', 'plugin:acme-voice'])), OPEN);
});

test('the three doors are all it opens: no page, no menu entry, no plugin the interface counts as granted', async (t) => {
  const { loader, base, get } = await daemon(t, 'shipped');
  const view = surfacesForViewer({ id: 'caller', isSuperadmin: false, permissions: ['missions:spawn'] }, publicPlugins(loader));
  assert.ok(view.all !== true);
  assert.deepEqual([view.pages, view.nav, view.plugins], [[], [], []]);
  const caller = await member(base, ['missions:spawn']);
  assert.ok([403, 404].includes((await get('/api/plugins/call/settings', caller)).status), 'its settings');
  const off = await fetch(`${base}/api/plugins/call/enabled`, {
    method: 'POST', headers: { cookie: caller, 'content-type': 'application/json' }, body: JSON.stringify({ enabled: false }),
  });
  assert.ok([403, 404].includes(off.status), 'its switch');
});
