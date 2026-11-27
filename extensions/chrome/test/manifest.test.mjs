import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));

test('manifest keeps permissions minimal and loopback-only', () => {
  assert.equal(manifest.manifest_version, 3);
  assert.deepEqual([...manifest.permissions].sort(), ['activeTab', 'offscreen', 'scripting', 'sidePanel', 'storage']);
  assert.deepEqual(manifest.host_permissions, ['http://127.0.0.1/*', 'http://localhost/*']);
  // Pages are read on a click only: no standing access to websites, just an optional one asked per origin.
  assert.deepEqual(manifest.optional_host_permissions, ['http://*/*', 'https://*/*']);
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
  for (const f of ['src/sidepanel.js', 'src/capture.js']) {
    for (const m of readFileSync(join(root, f), 'utf8').matchAll(/\bt\('(\w+)'/g)) used.add(m[1]);
    for (const m of readFileSync(join(root, f), 'utf8').matchAll(/t\(`(attachFailed_)\$\{/g)) for (const r of ['forbidden', 'unknown', 'denied', 'empty', 'failed']) used.add(m[1] + r);
  }
  for (const k of used) assert.ok(en[k], `missing message ${k}`);
});
