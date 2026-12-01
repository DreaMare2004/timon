/**
 * Runs the Chrome extension's own tests (`extensions/chrome/test/*.test.mjs`) with the daemon suite.
 *
 * Why a child process: the extension has no package.json (it is loaded unpacked, with no build step), so the
 * tests cannot be listed in a package's `timonTests`, and under this package's tsx loader its plain `.js`
 * modules are read as CommonJS and fail on their `export`s. A plain `node --test` child reads them as the
 * ES modules they are, and still runs under the launcher's memory ceiling and timeouts, which it inherits
 * through NODE_OPTIONS.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', 'extensions', 'chrome', 'test');
const files = readdirSync(root).filter((f) => f.endsWith('.test.mjs')).map((f) => join(root, f));

test('the Chrome extension tests pass', { timeout: 100_000 }, () => {
  assert.ok(files.length > 30, `only ${files.length} extension test files found: did the folder move?`);
  // The runner's own marker would make the child refuse to start a second run from inside a test file.
  const { NODE_TEST_CONTEXT: _ctx, ...env } = process.env;
  const run = spawnSync(process.execPath, ['--test', '--test-reporter=tap', ...files], { encoding: 'utf8', timeout: 90_000, env });
  // TAP is forced: the default reporter depends on whether stdout is a terminal, and CI printed TAP while this
  // check expected the spec reporter's "ℹ tests N" line.
  assert.match(run.stdout, /^# tests [1-9][0-9]{2,}$/m, 'the extension tests did not run: ' + (run.error?.message ?? '') + run.stderr.slice(0, 300) + run.stdout.slice(-300));
  assert.equal(run.status, 0, `${run.stdout.split('\n').filter((l) => /^\s*✖|^not ok|# fail/.test(l)).join('\n')}\n${run.stderr}`);
});
