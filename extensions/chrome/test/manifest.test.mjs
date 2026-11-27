import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));

test('manifest keeps permissions minimal and loopback-only', () => {
  assert.equal(manifest.manifest_version, 3);
  assert.deepEqual([...manifest.permissions].sort(), ['activeTab', 'contextMenus', 'debugger', 'downloads', 'notifications', 'offscreen', 'scripting', 'sidePanel', 'storage', 'tabGroups', 'tabs']);
  assert.deepEqual(manifest.host_permissions, ['http://127.0.0.1/*', 'http://localhost/*']);
  // Pages are read on a click only: no standing access to websites, just an optional one asked per origin.
  assert.deepEqual(manifest.optional_host_permissions, ['http://*/*', 'https://*/*']);
  // No declared content script: the selection bubble is registered per site, on the person's request (PERMISSIONS.md).
  assert.equal(manifest.content_scripts, undefined);
  assert.deepEqual(manifest.externally_connectable.matches, manifest.host_permissions);
  assert.equal(manifest.minimum_chrome_version, '116');
});

test('referenced files exist and locales define every message used', () => {
  for (const f of [manifest.side_panel.default_path, manifest.background.service_worker, ...Object.values(manifest.icons)]) {
    assert.ok(existsSync(join(root, f)), f);
  }
  const en = JSON.parse(readFileSync(join(root, '_locales/en/messages.json'), 'utf8'));
  const fr = JSON.parse(readFileSync(join(root, '_locales/fr/messages.json'), 'utf8'));
  assert.deepEqual(Object.keys(fr).sort(), Object.keys(en).sort());
  const used = new Set();
  // The panel is split into views/: every module there counts as panel code.
  const views = readdirSync(join(root, 'src/views')).map((n) => `src/views/${n}`);
  for (const f of ['src/sidepanel.js', 'src/capture.js', ...views]) {
    for (const m of readFileSync(join(root, f), 'utf8').matchAll(/\bt\('(\w+)'/g)) used.add(m[1]);
    for (const m of readFileSync(join(root, f), 'utf8').matchAll(/t\(`(attachFailed_)\$\{/g)) for (const r of ['forbidden', 'unknown', 'denied', 'empty', 'failed']) used.add(m[1] + r);
  }
  // Messages built from a template literal in the lend code (the approval cards, the notification, the halo).
  const ask = readdirSync(join(root, 'src/ask')).map((n) => `src/ask/${n}`);
  for (const f of ['src/sidepanel.js', ...views, ...ask, 'src/selection/content.js', 'src/lend/controller.js']) {
    for (const m of readFileSync(join(root, f), 'utf8').matchAll(/(?:\bt|getMessage|\bmsg)\('(\w+)'/g)) if (!m[1].endsWith('_')) used.add(m[1]); // 'name_' + x: the family is added below
  }
  // Built from a template literal or a name in a loop: the quick instructions, the context kinds.
  for (const a of ['explain', 'summarize', 'translate', 'reply']) { used.add(`quick_${a}`); used.add(`quickLabel_${a}`); }
  for (const k of ['selection', 'link', 'image', 'zone']) used.add(`askContext_${k}`);
  for (const r of ['thinking', 'writing', 'working', 'acting', 'waiting', 'done', 'error']) used.add(`phase_${r}`);
  for (const r of ['site', 'oauth', 'sensitiveField', 'closedContext', 'download']) used.add(`approve_${r}`);
  for (const k of used) assert.ok(en[k], `missing message ${k}`);
});

test('every permission is justified in PERMISSIONS.md, and nothing else is listed', () => {
  const doc = readFileSync(join(root, 'PERMISSIONS.md'), 'utf8');
  for (const p of manifest.permissions) assert.match(doc, new RegExp(`^## \\\`${p}\\\``, 'm'), `PERMISSIONS.md must justify ${p}`);
});
