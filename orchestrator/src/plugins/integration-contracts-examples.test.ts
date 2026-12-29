/**
 * The two contract templates of `examples/` on the real host: installed as
 * files, mounted by the loader and driven through the owner's routes, signed in
 * like a browser. `integration-contracts.test.ts` holds the rules of
 * `ctx.contracts` itself; this suite holds what a plugin author copies.
 */
import { createTestAccount, grantTestPermissions } from '../../tests/helpers/accounts.js';
import '../test-home.js';
import '../../tests/helpers/paid-license.js';
import assert from 'node:assert/strict';
import { test, afterEach } from 'node:test';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { Context } from '@deepseek-ai/cordis';
import { PluginLoader } from './loader.js';
import { daemonHost } from './context.js';
import { createHttpPlugin } from '../kernel/http-service.js';
import { createDaemonAuthMiddleware } from '../plugins-bundled/http/auth.js';
import { issueSessionToken, hashSessionToken, SESSION_COOKIE } from '../users/session.js';
import { dbApi } from '../db.js';

const EXAMPLES = fileURLToPath(new URL('../../../examples', import.meta.url));
const OWNER = 'contract-owner-example';
const BASE64 = 'contract-implementer-example';
const SECOND = 'second-codec';

const cleanup: (() => void | Promise<void>)[] = [];
afterEach(async () => { for (const stop of cleanup.splice(0).reverse()) await stop(); });

type Reply = { text: string };
/** What the second implementer does, set by each test: its module reads it from the global scope. */
const HOOK = Symbol.for('timon-test-second-codec');
const hooks = globalThis as typeof globalThis & { [HOOK]?: (signal: AbortSignal, text: string) => Reply | Promise<Reply> };

/**
 * The second implementer is the template with another id and another body, as
 * the README tells an author to do.
 */
function writeSecondImplementer(dir: string): void {
  cpSync(join(EXAMPLES, 'plugin-contract-implementer'), dir, { recursive: true });
  const file = join(dir, 'package.json');
  const manifest = JSON.parse(readFileSync(file, 'utf8')) as { name: string; timon: { id: string; label: string } };
  manifest.name = SECOND;
  manifest.timon.id = SECOND;
  manifest.timon.label = 'Second codec';
  writeFileSync(file, JSON.stringify(manifest));
  writeFileSync(join(dir, 'lib', 'index.js'), `
    export function apply(ctx) {
      ctx.contracts.implement('${OWNER}:codec@1', (context, request) =>
        globalThis[Symbol.for('timon-test-second-codec')](context.signal, request.text));
    }
  `);
}

async function daemon() {
  const dir = mkdtempSync(join(tmpdir(), 'timon-contract-examples-'));
  cleanup.push(() => rmSync(dir, { recursive: true, force: true }));
  const modules = join(dir, 'node_modules');
  mkdirSync(modules, { recursive: true });
  // Listed before its owner on purpose: `requires` settles the order, not the installation.
  cpSync(join(EXAMPLES, 'plugin-contract-implementer'), join(modules, BASE64), { recursive: true });
  cpSync(join(EXAMPLES, 'plugin-contract-owner'), join(modules, OWNER), { recursive: true });
  writeSecondImplementer(join(modules, SECOND));
  const dependencies = Object.fromEntries([BASE64, OWNER, SECOND].map((id) => [id, 'file:example']));
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'timon-plugins', private: true, dependencies }));

  const app = express();
  app.use(createDaemonAuthMiddleware({ token: 'daemon-only-token', required: true }));
  app.use(express.json());
  const root = new Context();
  await root.plugin(createHttpPlugin(app));
  const off = new Set<string>();
  const loader = new PluginLoader(root, {
    dir, host: daemonHost(root),
    plugins: () => Object.fromEntries([OWNER, BASE64, SECOND].map((id) => [id, { enabled: !off.has(id) }])),
    // The templates carry no signature; the host then admits `contracts:implement` in developer mode only.
    allowUnsigned: () => true,
  });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  cleanup.push(async () => {
    await loader.dispose();
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
      server.closeAllConnections();
    });
    await root.fiber.dispose();
    delete hooks[HOOK];
  });

  const states = async () => Object.fromEntries((await loader.update()).map((record) => [record.id, record.reason ?? record.state]));
  assert.deepEqual(await states(), { [OWNER]: 'active', [BASE64]: 'active', [SECOND]: 'active' });

  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/plugins/${OWNER}`;
  return {
    /** Switches a plugin off, as Settings does, and returns the state of each one. */
    async unload(id: string) { off.add(id); return states(); },
    async request(path: string, cookie: string, body?: unknown): Promise<{ status: number; body: unknown }> {
      const response = await fetch(base + path, {
        method: body === undefined ? 'GET' : 'POST',
        headers: { cookie, 'content-type': 'application/json' },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      return { status: response.status, body: await response.json() };
    },
  };
}

/** A signed-in account allowed to use `plugins`; returns its cookie. */
function signIn(plugins: string[] = [OWNER, BASE64, SECOND]): string {
  const user = createTestAccount(dbApi, { email: `${randomUUID()}@example.test`, name: 'Codec user', passwordHash: 'unused' });
  grantTestPermissions(dbApi, user.id, plugins.map((id) => `plugin:${id}`));
  const token = issueSessionToken();
  dbApi.createSession({ tokenHash: hashSessionToken(token), userId: user.id, expiresAt: Date.now() + 3_600_000 });
  return `${SESSION_COOKIE}=${token}`;
}

const call = (implementer: string, text: string, operation = 'encode') => ({ implementer, operation, text });

test('the owner template lists the implementer template and gets its validated reply', async () => {
  const { request } = await daemon();
  const alice = signIn([OWNER, BASE64]);
  assert.deepEqual(await request('/implementers', alice), {
    status: 200, body: { implementers: [{ pluginId: BASE64, label: 'Base64 codec (contract template)', ready: true }] },
  });
  assert.deepEqual(await request('/call', alice, call(BASE64, 'Hello')), { status: 200, body: { text: 'SGVsbG8=' } });
  assert.deepEqual(await request('/call', alice, call(BASE64, 'SGVsbG8=', 'decode')), { status: 200, body: { text: 'Hello' } });
  for (const body of [call(BASE64, 'x', 'delete'), { implementer: BASE64, operation: 'encode', text: 1 }, { implementer: BASE64, operation: 'encode' }]) {
    assert.deepEqual(await request('/call', alice, body), { status: 400, body: { error: 'invalid' } });
  }
});

test('an anonymous request is refused, and an account only reaches the implementers it may use', async () => {
  const { request } = await daemon();
  for (const [path, body] of [['/implementers', undefined], ['/call', call(BASE64, 'x')]] as const) {
    assert.equal((await request(path, '', body)).status, 401);
  }
  const ownerOnly = signIn([OWNER]);
  assert.deepEqual(await request('/implementers', ownerOnly), { status: 200, body: { implementers: [] } });
  assert.deepEqual(await request('/call', ownerOnly, call(BASE64, 'x')), { status: 403, body: { error: 'forbidden' } });
});

test('a reply outside the contract is refused by the owner\'s schema', async () => {
  const { request } = await daemon();
  hooks[HOOK] = () => ({ text: 42 } as unknown as Reply);
  assert.deepEqual(await request('/call', signIn(), call(SECOND, 'x')), { status: 502, body: { error: 'failed' } });
});

test('with two implementers a call reaches only the one named, and never falls back when it is gone', async () => {
  const { request, unload } = await daemon();
  const alice = signIn();
  const second: string[] = [];
  hooks[HOOK] = (_signal, text) => { second.push(text); return { text: `second:${text}` }; };
  const ids = async () => ((await request('/implementers', alice)).body as { implementers: { pluginId: string }[] }).implementers.map((entry) => entry.pluginId).sort();
  assert.deepEqual(await ids(), [BASE64, SECOND].sort());

  assert.deepEqual((await request('/call', alice, call(BASE64, 'Hello'))).body, { text: 'SGVsbG8=' });
  assert.deepEqual(second, [], 'the other implementer hears nothing');
  assert.deepEqual((await request('/call', alice, call(SECOND, 'Hello'))).body, { text: 'second:Hello' });
  assert.deepEqual(second, ['Hello']);

  assert.deepEqual(await unload(BASE64), { [OWNER]: 'active', [BASE64]: 'disabled in timon.config.json', [SECOND]: 'active' });
  assert.deepEqual(await ids(), [SECOND]);
  assert.deepEqual(await request('/call', alice, call(BASE64, 'Hello')), { status: 404, body: { error: 'not_found' } });
  assert.deepEqual(second, ['Hello'], 'no silent fallback on the implementer that remains');
});

for (const leaving of [SECOND, OWNER]) {
  test(`unloading ${leaving === OWNER ? 'the owner' : 'the implementer'} aborts the call in flight with \`unloaded\``, async () => {
    const { request, unload } = await daemon();
    let started!: (signal: AbortSignal) => void;
    const running = new Promise<AbortSignal>((resolve) => { started = resolve; });
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    hooks[HOOK] = async (signal) => { started(signal); await gate; return { text: 'late' }; };

    const pending = request('/call', signIn(), call(SECOND, 'x'));
    const signal = await running;
    assert.equal(signal.aborted, false);
    const states = await unload(leaving);
    assert.deepEqual(await pending, { status: 503, body: { error: 'unloaded' } });
    assert.ok(signal.aborted, 'the handler is told to stop');
    // Without its owner an implementer waits, as its manifest's `requires` says.
    assert.equal(states[BASE64], leaving === OWNER ? 'skipped:dependency' : 'active');
    release();
  });
}
