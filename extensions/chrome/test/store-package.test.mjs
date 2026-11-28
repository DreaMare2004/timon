import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPackage, crc32, excluded, packageFiles, shippedManifest } from '../store/package.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));

/** Reads the zip back through its central directory, the way an unzip tool does. */
function unzip(buffer) {
  const end = buffer.length - 22;
  assert.equal(buffer.readUInt32LE(end), 0x06054b50, 'end of central directory');
  const count = buffer.readUInt16LE(end + 10);
  let at = buffer.readUInt32LE(end + 16);
  const files = new Map();
  for (let i = 0; i < count; i += 1) {
    assert.equal(buffer.readUInt32LE(at), 0x02014b50);
    const crc = buffer.readUInt32LE(at + 16); const size = buffer.readUInt32LE(at + 24);
    const nameLength = buffer.readUInt16LE(at + 28); const local = buffer.readUInt32LE(at + 42);
    const name = buffer.toString('utf8', at + 46, at + 46 + nameLength);
    const dataStart = local + 30 + buffer.readUInt16LE(local + 26) + buffer.readUInt16LE(local + 28);
    const data = inflateRawSync(buffer.subarray(dataStart, dataStart + buffer.readUInt32LE(at + 20)));
    assert.equal(data.length, size, name);
    assert.equal(crc32(data), crc, `${name}: checksum`);
    files.set(name, data);
    at += 46 + nameLength;
  }
  return files;
}

test('the package has the manifest, the code, the locales, the icons and the fonts, and nothing of the tests', () => {
  const files = packageFiles();
  for (const needed of ['manifest.json', 'src/background.js', 'src/sidepanel.html', '_locales/en/messages.json', 'icons/icon128.png', 'fonts/InterVariable.woff2', 'fonts/LICENSE-inter', 'fonts/NOTICE.md']) {
    assert.ok(files.includes(needed), `${needed} ships`);
  }
  assert.deepEqual(files.filter((f) => /^(e2e|test|store)\//.test(f) || /\.test\.[cm]?js$/.test(f)), [], 'no e2e, test or store file');
  assert.deepEqual(files.filter((f) => /\.md$/.test(f) && !f.startsWith('fonts/')), [], 'no documentation');
  assert.deepEqual(files.filter((f) => f.split('/').some((p) => p.startsWith('.'))), [], 'no hidden file');
});

test('every file the manifest points at is in the package', () => {
  const files = new Set(packageFiles());
  for (const f of [manifest.side_panel.default_path, manifest.background.service_worker, ...Object.values(manifest.icons)]) assert.ok(files.has(f), f);
});

test('the zip reads back identically, with the manifest rewritten without its key', () => {
  const { entries, zip } = buildPackage();
  const back = unzip(zip);
  assert.equal(back.size, entries.length);
  const shipped = JSON.parse(back.get('manifest.json').toString('utf8'));
  assert.equal(shipped.key, undefined, 'the store assigns its own key');
  assert.equal(shipped.version, manifest.version);
  assert.equal(shippedManifest(), back.get('manifest.json').toString('utf8'));
  assert.deepEqual(back.get('src/background.js'), readFileSync(join(root, 'src/background.js')));
});

test('the same sources give the same bytes', () => {
  assert.ok(buildPackage().zip.equals(buildPackage().zip));
});

test('exclusion rules', () => {
  assert.equal(excluded('src/.DS_Store'), true);
  assert.equal(excluded('src/a.test.mjs'), true);
  assert.equal(excluded('README.md'), true);
  assert.equal(excluded('fonts/NOTICE.md'), false);
  assert.equal(excluded('src/api.js'), false);
});
