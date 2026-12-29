/** The CLI loads the daemon's files by name, out of the compiler's sight: a file that moves must not leave a command behind. */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const SRC = dirname(fileURLToPath(import.meta.url));

test('every file the CLI loads exists', () => {
  const cli = readFileSync(join(SRC, '..', 'bin', 'timon'), 'utf8');
  const names = [...new Set([...cli.matchAll(/loadDist\('([^']+)'\)/g)].map((m) => m[1]!))];
  assert.ok(names.length > 10, 'the CLI still loads its files this way');
  assert.deepEqual(names.filter((name) => !existsSync(join(SRC, `${name}.ts`))), []);
});
