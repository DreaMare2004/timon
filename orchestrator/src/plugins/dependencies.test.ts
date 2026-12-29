/** `requires` (API 38): what a plugin needs before it runs, in the manifest, the loader and the uninstall. */
import '../test-home.js';
import '../../tests/helpers/paid-license.js';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { Context } from '@deepseek-ai/cordis';
import express from 'express';
import type { ModuleSetting } from '../config/schema.js';

const { createHttpPlugin } = await import('../kernel/http-service.js');
const { daemonHost } = await import('./context.js');
const { dependencyOrder, versionAtLeast } = await import('./dependencies.js');
const { PluginLoader } = await import('./loader.js');
const { readManifest } = await import('./manifest.js');
const { PACKAGED_MODULES } = await import('../kernel/legacy-ids.js');
const { planUninstall, UninstallRefusal } = await import('./uninstall-plan.js');

type Fake = { id: string; version?: string; requires?: Record<string, string>; hostCapabilities?: string[] };

/** A plugins folder holding packages whose `apply` records that it ran, in order. */
function installed(t: TestContext, plugins: readonly Fake[]): string {
  const root = mkdtempSync(join(tmpdir(), 'timon-requires-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dependencies: Record<string, string> = {};
  for (const { id, version = '1.0.0', requires, hostCapabilities } of plugins) {
    const dir = join(root, 'node_modules', id);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'package.json'), JSON.stringify({
      name: id, version, type: 'module', main: 'index.js',
      timon: { id, apiVersion: 38, kind: 'behavior', permissions: [], ...(requires ? { requires } : {}), ...(hostCapabilities ? { hostCapabilities } : {}) },
    }));
    writeFileSync(join(dir, 'index.js'), `export function apply() { (globalThis.__requiresTrace ??= []).push(${JSON.stringify(id)}); }\n`);
    dependencies[id] = 'file:fake';
  }
  writeFileSync(join(root, 'package.json'), JSON.stringify({ dependencies }));
  return root;
}

async function loaderOn(t: TestContext, dir: string, opts: { plugins?: () => Record<string, ModuleSetting>; modules?: () => Map<string, string>; hostCapabilities?: () => string[] } = {}) {
  const ctx = new Context();
  await ctx.plugin(createHttpPlugin(express()));
  const loader = new PluginLoader(ctx, { dir, host: daemonHost(ctx), allowUnsigned: () => true, plugins: () => ({}), ...opts });
  t.after(async () => { await loader.dispose(); await ctx.fiber.dispose(); });
  return loader;
}

function trace(): string[] {
  const all = ((globalThis as Record<string, unknown>).__requiresTrace ??= []) as string[];
  return all.splice(0);
}

const states = (records: readonly { id: string; state: string; reason: string | null }[]) =>
  Object.fromEntries(records.map((r) => [r.id, r.reason ?? r.state]));

test('versions compare on the release line, a prerelease included', () => {
  assert.equal(versionAtLeast('1.4.0', '1.4.0'), true);
  assert.equal(versionAtLeast('1.10.0', '1.9.9'), true);
  assert.equal(versionAtLeast('0.9.9', '1.0.0'), false);
  assert.equal(versionAtLeast('0.1.19-rc.2', '0.1.19'), true);
  assert.equal(versionAtLeast('workspace', '1.0.0'), false);
});

test('the order puts what is required first and keeps the rest', () => {
  const manifests: Fake[] = [{ id: 'aaa', requires: { ccc: '1.0.0' } }, { id: 'bbb' }, { id: 'ccc' }];
  const { ordered, loops } = dependencyOrder(manifests, (m) => m);
  assert.deepEqual(ordered.map((m) => m.id), ['ccc', 'aaa', 'bbb']);
  assert.equal(loops.size, 0);
});

test('the manifest refuses a malformed `requires`', () => {
  const read = (requires: unknown, apiVersion = 38) =>
    readManifest({ timon: { id: 'acme-crm', apiVersion, kind: 'behavior', requires } });
  assert.equal(read({ 'acme-calendar': '1.4.0', '@timon/kanban': '0.1.19' }).ok, true);
  for (const bad of [{ 'acme-calendar': '^1.4.0' }, { 'acme-calendar': '1.4' }, { '@acme/calendar': '1.4.0' }, { 'acme-crm': '1.0.0' }]) {
    assert.equal(read(bad).ok, false, JSON.stringify(bad));
  }
  const old = read({ 'acme-calendar': '1.4.0' }, 37);
  assert.equal(old.ok, false, 'an older daemon would ignore the field and run the plugin anyway');
  assert.match(old.ok ? '' : old.message, /apiVersion: 38/);
});

test('a dependency starts before the plugin that requires it, and the list keeps its order', async (t) => {
  const loader = await loaderOn(t, installed(t, [{ id: 'aaa', requires: { bbb: '1.0.0' } }, { id: 'bbb' }]));
  const records = await loader.update();
  assert.deepEqual(trace(), ['bbb', 'aaa']);
  assert.deepEqual(records.map((r) => r.id), ['aaa', 'bbb']);
});

test('a missing, stopped or older dependency holds the plugin back, and it starts once that is settled', async (t) => {
  const dir = installed(t, [{ id: 'aaa', requires: { bbb: '1.2.0' } }]);
  let plugins: Record<string, ModuleSetting> = {};
  const loader = await loaderOn(t, dir, { plugins: () => plugins });
  const [missing] = await loader.update();
  assert.equal(missing?.reason, 'skipped:dependency');
  assert.match(missing?.error ?? '', /`bbb` 1\.2\.0 or later, which is not installed/);

  const add = (version: string) => {
    const other = join(dir, 'node_modules', 'bbb');
    mkdirSync(other, { recursive: true });
    writeFileSync(join(other, 'package.json'), JSON.stringify({ name: 'bbb', version, type: 'module', main: 'index.js', timon: { id: 'bbb', apiVersion: 1, kind: 'behavior' } }));
    writeFileSync(join(other, 'index.js'), 'export function apply() {}\n');
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ dependencies: { aaa: 'file:fake', bbb: 'file:fake' } }));
  };
  add('1.1.0');
  assert.deepEqual(states(await loader.update()), { aaa: 'skipped:dependency', bbb: 'active' });
  add('1.2.0');
  assert.deepEqual(states(await loader.update()), { aaa: 'active', bbb: 'active' });

  plugins = { bbb: false };
  const stopped = await loader.update();
  assert.equal(states(stopped).aaa, 'skipped:dependency', 'switching the dependency off stops the plugin at once');
  assert.match(stopped.find((r) => r.id === 'aaa')?.error ?? '', /switched off/);
  plugins = {};
  assert.equal(states(await loader.update()).aaa, 'active');

  plugins = { aaa: false, bbb: false };
  assert.equal((await loader.update()).find((r) => r.id === 'aaa')?.state, 'disabled', 'a plugin switched off is not one that lacks something');
});

test('a module of Timon is a dependency too', async (t) => {
  let modules = new Map<string, string>();
  const loader = await loaderOn(t, installed(t, [{ id: 'aaa', requires: { '@timon/missions': '0.1.18' } }]), { modules: () => modules });
  assert.equal(states(await loader.update()).aaa, 'skipped:dependency');
  modules = new Map([['@timon/missions', '0.1.17']]);
  assert.match((await loader.update())[0]?.error ?? '', /this version of Timon is 0\.1\.17/);
  modules = new Map([['@timon/missions', '0.1.19-rc.1']]);
  assert.equal(states(await loader.update()).aaa, 'active');
});

test('plugins that require each other are refused, and nobody else is', async (t) => {
  const loader = await loaderOn(t, installed(t, [
    { id: 'aaa', requires: { bbb: '1.0.0' } }, { id: 'bbb', requires: { aaa: '1.0.0' } }, { id: 'ccc' },
  ]));
  const records = await loader.update();
  assert.deepEqual(states(records), { aaa: 'skipped:dependency', bbb: 'skipped:dependency', ccc: 'active' });
  assert.match(records[0]?.error ?? '', /loop/);
});

test('a plugin another one requires is not uninstalled', (t) => {
  const root = installed(t, [{ id: 'aaa', requires: { bbb: '1.0.0' } }, { id: 'bbb' }]);
  const config = join(root, 'timon.config.json');
  writeFileSync(config, '{}');
  assert.throws(() => planUninstall('bbb', { root, config, builtins: [] }), (err) =>
    err instanceof UninstallRefusal && err.code === 'required' && err.requiredBy.join() === 'aaa');
  assert.equal(planUninstall('aaa', { root, config, builtins: [] }).id, 'aaa');
});

test('a machine without what the manifest asks of it leaves the plugin stopped, unless a person switches it on', async (t) => {
  let plugins: Record<string, ModuleSetting> = {};
  let offered: string[] = [];
  const dir = installed(t, [{ id: 'aaa', hostCapabilities: ['git', 'gui'] }]);
  const loader = await loaderOn(t, dir, { plugins: () => plugins, hostCapabilities: () => offered });
  offered = ['git'];
  const [record] = await loader.update();
  assert.equal(record?.reason, 'skipped:dependency');
  assert.equal(record?.error, 'host capability unavailable: gui');
  plugins = { aaa: true };
  assert.equal(states(await loader.update()).aaa, 'active');
  plugins = {};
  offered = ['git', 'gui'];
  assert.equal(states(await loader.update()).aaa, 'active');
  const read = (hostCapabilities: unknown, apiVersion = 38) => readManifest({ timon: { id: 'acme-crm', apiVersion, kind: 'behavior', hostCapabilities } }).ok;
  assert.equal(read(['git']), true);
  assert.equal(read(['git'], 37), false);
  assert.equal(read(['git', 'git']), false);
  assert.equal(read(['time-machine']), false);
});

test('a module that became a package is still found under its module name', async (t) => {
  trace();
  const [module, id] = Object.entries(PACKAGED_MODULES)[0]!;
  const loader = await loaderOn(t, installed(t, [{ id: 'aaa', requires: { [module]: '0.1.18' } }, { id }]));
  assert.deepEqual(states(await loader.update()), { aaa: 'active', [id]: 'active' });
  assert.deepEqual(trace(), [id, 'aaa']);
});
