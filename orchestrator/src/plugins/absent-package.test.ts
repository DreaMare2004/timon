/**
 * A command or a tool whose package is off says which plugin is missing and how
 * to bring it back, through the real CLI and the real MCP caller; a missing
 * object keeps the 404 of its own route.
 */
import '../test-home.js';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { Context } from '@deepseek-ai/cordis';

const { createHttpPlugin } = await import('../kernel/http-service.js');
const { createDaemonAuthMiddleware } = await import('../plugins-bundled/http/auth.js');
const { absentPackageAnswer } = await import('./absent-package.js');
const catalog = await import(new URL('../../bin/timon-mcp-catalog.mjs', import.meta.url).href) as {
  httpCaller: (base: string, headers: Record<string, string>) => (method: string, path: string, body?: unknown) => Promise<unknown>;
};

const TOKEN = 'witness-daemon-token';
const folder = mkdtempSync(join(tmpdir(), 'timon-absent-'));
/** A shipped package, as the build leaves it. */
function ship(id: string, label: string, code: string) {
  const dir = join(folder, id);
  mkdirSync(join(dir, 'lib'), { recursive: true });
  writeFileSync(join(dir, 'package.json'), JSON.stringify({
    name: `@timon-ai/plugin-${id}`, version: '0.1.0', type: 'module', exports: { '.': './lib/index.js' },
    timon: { id, apiVersion: 38, kind: ['behavior'], label, description: 'A test package.', author: 'Timon', permissions: [] },
  }));
  writeFileSync(join(dir, 'lib', 'index.js'), code);
  return { pkg: `@timon-ai/plugin-${id}`, dir, trust: { ok: true as const } };
}
const builtins = [
  ship('orchard', 'Orchard', 'app.get("/api/orchard/trees/:id", h); app.post(\'/api/notifications\', h); app.post("/api/notifications/:id/dismiss", h);'),
  ship('tide', 'Tide', 'app.get("/api/projects/:slug/usage", h);'),
];
const config = join(folder, 'timon.config.json');
writeFileSync(config, JSON.stringify({ plugins: { tide: { removed: true } } }));
let records: { id: string; state: 'active' | 'disabled' | 'skipped' | 'failed'; reason: string | null }[] | null = [];

const app = express();
app.use(createDaemonAuthMiddleware({ token: TOKEN, required: true }));
const ctx = new Context();
await ctx.plugin(createHttpPlugin(app, { unserved: absentPackageAnswer({ records: () => records, builtins: () => builtins, config }) }));
// Mounted after the answer, as every module and every plugin is.
let remove = () => {};
const mountOrchard = () => {
  const router = express.Router();
  router.get('/api/orchard/trees/:id', (_req, res) => { res.status(404).json({ error: 'tree not found' }); });
  remove = ctx.http.mount('/', router);
};
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
after(async () => { server.close(); await ctx.fiber.dispose(); });

const call = catalog.httpCaller(base, { Authorization: `Bearer ${TOKEN}` });
const said = (method: string, path: string) => call(method, path).then(() => 'served', (err: Error) => err.message);
const cli = (...args: string[]) => new Promise<{ code: number; out: string; err: string }>((resolve) => {
  const env = { ...process.env, TIMON_API: base, TIMON_API_TOKEN: TOKEN, TIMON_HOME: folder };
  execFile(process.execPath, [fileURLToPath(new URL('../../bin/timon', import.meta.url)), ...args], { env }, (error, out, err) => {
    resolve({ code: typeof error?.code === 'number' ? error.code : 0, out, err });
  });
});

test('an agent tool names the plugin and the way back, and a missing object keeps its own answer', async () => {
  records = [{ id: 'orchard', state: 'disabled', reason: 'disabled in timon.config.json' }];
  assert.match(await said('GET', '/api/orchard/trees/7'), /→ 404 The Orchard plugin is turned off\. Turn it on with `timon plugin enable orchard`\./);
  assert.match(await said('GET', '/api/projects/demo/usage?since=7d'), /The Tide plugin is not installed\. Put it back with `timon plugin restore tide`\./);
  records = [{ id: 'orchard', state: 'skipped', reason: 'skipped:unlicensed' }];
  assert.match(await said('GET', '/api/orchard/trees/7'), /The Orchard plugin is not running \(skipped:unlicensed\)\. See why with `timon plugin list`\./);

  records = [{ id: 'orchard', state: 'active', reason: null }];
  mountOrchard();
  assert.match(await said('GET', '/api/orchard/trees/7'), /→ 404 tree not found$/);
  remove();
  for (const [method, path] of [['GET', '/api/orchard/trees'], ['DELETE', '/api/orchard/trees/7'], ['GET', '/api/nowhere']] as const) {
    assert.doesNotMatch(await said(method, path), /plugin/, `${method} ${path} belongs to no package`);
  }
  records = null;
  assert.doesNotMatch(await said('GET', '/api/projects/demo/usage'), /plugin/, 'nothing is known before the plugins load');
});

test('the CLI prints the same sentence and keeps its exit codes', async () => {
  records = [{ id: 'orchard', state: 'disabled', reason: null }];
  const usage = await cli('project', 'usage', 'demo');
  assert.equal(usage.code, 2);
  assert.match(usage.err, /The Tide plugin is not installed\. Put it back with `timon plugin restore tide`\./);
  assert.doesNotMatch(usage.err, /Cannot GET|<html/);
  const dismiss = await cli('notify', 'dismiss', 'n1');
  assert.equal(dismiss.code, 2);
  assert.match(dismiss.err, /Turn it on with `timon plugin enable orchard`\./);
  assert.doesNotMatch(dismiss.err, /already dismissed/);
  // An agent that reports at the end of a task never fails for want of a notification centre.
  const notify = await cli('notify', 'report', 'Done');
  assert.equal(notify.code, 0, notify.err);
  assert.match(notify.out, /timon plugin enable orchard.*dropped: report Done/);
});

test('an anonymous request learns nothing of the plugins', async () => {
  const res = await fetch(`${base}/api/orchard/trees/7`);
  assert.equal(res.status, 401);
  assert.doesNotMatch(await res.text(), /Orchard/);
});
