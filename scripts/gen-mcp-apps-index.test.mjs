// The generated index of the Apps catalogue: up to date in the repository,
// deterministic, and refused by --check as soon as a file comes or goes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { INDEX_FILE, indexIsCurrent, indexSource, writeIndex } from './gen-mcp-apps-index.mjs';

const SCRIPT = fileURLToPath(new URL('./gen-mcp-apps-index.mjs', import.meta.url));

test('the committed index names every file of catalog/', () => {
  const run = spawnSync(process.execPath, [SCRIPT, '--check'], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
});

test('sorted whatever the listing order, and nothing but JSON', () => {
  const source = indexSource(['zed.json', '2chat.json', 'google-drive.json', 'notes.txt']);
  assert.equal(source, indexSource(['google-drive.json', 'zed.json', '2chat.json']));
  assert.deepEqual([...source.matchAll(/from '\.\/catalog\/(.+)\.json' with \{ type: 'json' \};/g)].map((m) => m[1]),
    ['2chat', 'google-drive', 'zed']);
  assert.match(source, /^ {2}app_google_drive,$/m);
  assert.throws(() => indexSource(['Bad Name.json']), /named after its slug/);
});

test('a file added or removed makes the index stale; line ends do not', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'mcp-apps-index-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, 'catalog'));
  writeFileSync(join(dir, 'catalog', 'acme.json'), '{}');
  assert.equal(indexIsCurrent(dir), false);
  writeIndex(dir);
  assert.equal(indexIsCurrent(dir), true);
  writeFileSync(join(dir, INDEX_FILE), readFileSync(join(dir, INDEX_FILE), 'utf8').replaceAll('\n', '\r\n'));
  assert.equal(indexIsCurrent(dir), true);
  writeFileSync(join(dir, 'catalog', 'beta.json'), '{}');
  assert.equal(indexIsCurrent(dir), false);
  writeIndex(dir);
  rmSync(join(dir, 'catalog', 'acme.json'));
  assert.equal(indexIsCurrent(dir), false);
});
