import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
const manifest = JSON.parse(read('manifest.json'));

test('every permission of the manifest has a justification for the store', () => {
  const text = read('store/permissions.md');
  for (const permission of [...manifest.permissions, ...manifest.host_permissions, ...manifest.optional_host_permissions]) {
    const bare = permission.replace(/\/\*$/, '');
    assert.ok(text.includes(`\`${permission}\``) || text.includes(bare), `no justification for ${permission}`);
  }
});

test('the short descriptions fit the store limit and the detailed ones exist in both languages', () => {
  for (const file of ['store/description.en.md', 'store/description.fr.md']) {
    const text = read(file);
    const short = /\n    (.+)\n/.exec(text)?.[1] ?? '';
    assert.ok(short.length > 20 && short.length <= 132, `${file}: short description is ${short.length} characters`);
    assert.match(text, /Detailed description|Description d\u00e9taill\u00e9e/);
  }
});

test('the publishing guide names the store id constant and the package script', () => {
  const guide = read('store/PUBLISHING.md');
  assert.match(guide, /WEB_STORE_EXTENSION_ID/);
  assert.match(guide, /store\/package\.mjs/);
  assert.match(guide, /Developer mode/);
  const constants = readFileSync(join(root, '..', '..', 'orchestrator', 'src', 'chrome-extension', 'extension-id.ts'), 'utf8');
  assert.match(constants, /export const WEB_STORE_EXTENSION_ID/);
});
