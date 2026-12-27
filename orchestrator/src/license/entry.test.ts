/**
 * The licence folder has one door, `index.ts`, and it only reads. What can
 * change the licence in force, or replace what it is verified against, is
 * reached by the files named here and by no other: adding one is a decision
 * to take in review, not a side effect of an import.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = join(SRC, '..');

/** Who operates the licence, and the files of the folder it opens for that. */
const OPERATORS: Readonly<Record<string, readonly string[]>> = {
  // Boots the licence, starts its refresh, guards the HTTP door of a beta build.
  'src/kernel-boot.ts': ['beta-gate', 'refresh', 'runtime'],
  'src/mcp-relay-server.ts': ['beta-gate'],
  // Activation, release and naming of this machine.
  'src/kernel/routes/license.ts': ['client', 'compliance', 'device', 'downgrade', 'license', 'refresh', 'runtime', 'store'],
  'src/plugins-bundled/users/routes.ts': ['client', 'compliance', 'license', 'refresh', 'runtime'],
  // A CLI process never booted: it judges the installed receipt itself.
  'src/kernel/capabilities.ts': ['build-policy', 'refresh'],
  'src/plugins/install.ts': ['build-policy', 'refresh'],
  'src/plugins-bundled/settings/routes.ts': ['build-policy'],
  // Renews before asking the server for a paid package.
  'src/plugins/marketplace/pro-download.ts': ['refresh'],
  // The other pinned keyrings share the key format and the test-only lock.
  'src/plugins/pubkey.ts': ['pubkey'],
  'src/plugins-bundled/updates/keyring.ts': ['pubkey', 'test-runner'],
  'src/users/setup-policy.ts': ['test-runner'],
};

const IMPORT = /(?:from|import)\s*\(?\s*['"](?:\.{1,2}\/)+(?:(?:src|dist)\/)?license\/([a-z-]+)\.js['"]/g;

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : sources(path);
    return /\.(ts|mjs|js)$/.test(entry.name) && !entry.name.includes('.test.') ? [path] : [];
  });
}

test('only the named files reach past the licence entry', () => {
  const found: Record<string, string[]> = {};
  for (const path of [...sources(SRC), ...sources(join(ROOT, 'bin'))]) {
    const file = relative(ROOT, path).split(sep).join('/');
    if (file.startsWith('src/license/')) continue;
    const reached = [...readFileSync(path, 'utf8').matchAll(IMPORT)].map((m) => m[1]!).filter((name) => name !== 'index');
    if (reached.length) found[file] = [...new Set(reached)].sort();
  }
  assert.deepEqual(found, OPERATORS, 'import `license/index.js`; only a file that operates the licence may reach the others');
});

test('the entry changes nothing', async () => {
  const entry = await import('./index.js');
  for (const name of ['setLicenseState', 'installLicenseToken', 'overrideKeyringForTests', 'writeLicenseStore', 'activate', 'deactivate']) {
    assert.equal(name in entry, false, `${name} must not be reachable from the licence entry`);
  }
});
