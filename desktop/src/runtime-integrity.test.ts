// french-ok-file: the French dialog under test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  RUNTIME_FILES, RUNTIME_MANIFEST, checkRuntime, describeRuntimeProblem, incompleteInstallDialog,
  runtimeDir, runtimeManifest, writeRuntimeManifest,
} from './runtime-integrity.js';
import { shellLocalesDir, useShellLocales } from './shell-i18n.js';

// Sizes of the Windows x64 files of the two Electron versions of the 0.1.11 -> 0.1.12 update.
const E45 = { 'resources.pak': 13372221, 'chrome_100_percent.pak': 568479, 'chrome_200_percent.pak': 927818, 'icudtl.dat': 10824576, 'v8_context_snapshot.bin': 753600, 'snapshot_blob.bin': 374568 };
const E33_PAK = 5756465;

function packed(files: Record<string, number>): string {
  const dir = mkdtempSync(join(tmpdir(), 'runtime-integrity-'));
  for (const [name, bytes] of Object.entries(files)) writeFileSync(join(dir, name), Buffer.alloc(bytes));
  return dir;
}

const sizes = (files: Record<string, number>) => (path: string) => {
  const name = Object.keys(files).find((file) => path.endsWith(file));
  return name === undefined ? null : files[name]!;
};

const manifestOf = (electron: string, files: Record<string, number>) => () => JSON.stringify({ electron, files });

test('the build writes the Electron version and the size of each Chromium file beside the executable', () => {
  const dir = packed({ 'resources.pak': 12, 'icudtl.dat': 7, 'Timon.exe': 99 });
  try {
    const manifest = writeRuntimeManifest(dir, '45.3.2', dir);
    assert.deepEqual(manifest, { electron: '45.3.2', files: { 'resources.pak': 12, 'icudtl.dat': 7 } });
    assert.deepEqual(JSON.parse(readFileSync(join(dir, RUNTIME_MANIFEST), 'utf8')), manifest);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a packed application without resources.pak stops the build', () => {
  assert.throws(() => runtimeManifest('45.3.2', 'C:\\app', () => null), /resources\.pak is missing/);
  assert.throws(() => runtimeManifest('nightly', 'C:\\app', sizes(E45)), /Unexpected Electron version/);
});

test('macOS keeps only the Electron version: its Chromium files live in the signed framework', () => {
  assert.equal(runtimeDir('darwin', '/Applications/Timon.app/Contents/MacOS/Timon'), null);
  assert.deepEqual(runtimeManifest('45.3.2', null, () => { throw new Error('nothing is read'); }), { electron: '45.3.2', files: {} });
  assert.equal(checkRuntime({ resources: '/r', dir: null, electron: '45.3.2', read: manifestOf('45.3.2', {}) }), null);
});

test('Windows and Linux read the files from the executable folder', () => {
  assert.equal(runtimeDir('linux', '/opt/Timon/timon'), '/opt/Timon');
  assert.ok(runtimeDir('win32', 'C:\\Programs\\Timon\\Timon.exe'));
});

test('a whole installation passes', () => {
  assert.equal(checkRuntime({ resources: 'r', dir: 'd', electron: '45.3.2', read: manifestOf('45.3.2', E45), size: sizes(E45) }), null);
});

test('29/11/2026: the resources.pak of Electron 33 beside an Electron 45 executable is caught', () => {
  const problem = checkRuntime({ resources: 'r', dir: 'd', electron: '45.3.2', read: manifestOf('45.3.2', E45), size: sizes({ ...E45, 'resources.pak': E33_PAK }) });
  assert.deepEqual(problem, { kind: 'size', file: 'resources.pak', expected: E45['resources.pak'], actual: E33_PAK });
  assert.equal(describeRuntimeProblem(problem!), `resources.pak is ${E33_PAK} bytes instead of ${E45['resources.pak']}`);
});

test('a missing Chromium file is caught', () => {
  const { 'resources.pak': _gone, ...rest } = E45;
  const problem = checkRuntime({ resources: 'r', dir: 'd', electron: '45.3.2', read: manifestOf('45.3.2', E45), size: sizes(rest) });
  assert.deepEqual(problem, { kind: 'missing', file: 'resources.pak' });
});

test('an executable of another Electron version than the package is caught', () => {
  const problem = checkRuntime({ resources: 'r', dir: 'd', electron: '33.4.11', read: manifestOf('45.3.2', E45), size: sizes(E45) });
  assert.deepEqual(problem, { kind: 'electron', expected: '45.3.2', actual: '33.4.11' });
});

test('a package without its manifest, or with a broken one, is incomplete', () => {
  const missing = checkRuntime({ resources: 'r', dir: 'd', electron: '45.3.2', read: () => { throw Object.assign(new Error('gone'), { code: 'ENOENT' }); } });
  assert.equal(missing?.kind, 'manifest');
  assert.match(describeRuntimeProblem(missing!), /ENOENT/);
  for (const text of ['{', '[]', '{"electron":45}', JSON.stringify({ electron: '45.3.2', files: { '..\\secret': 1 } }), JSON.stringify({ electron: '45.3.2', files: { 'resources.pak': -1 } })]) {
    assert.equal(checkRuntime({ resources: 'r', dir: 'd', electron: '45.3.2', read: () => text, size: sizes(E45) })?.kind, 'manifest', text);
  }
});

test('the checked files are data files, never a binary that signing rewrites', () => {
  for (const name of RUNTIME_FILES) assert.doesNotMatch(name, /\.(exe|dll|so|dylib)$/);
  assert.ok(RUNTIME_FILES.includes('resources.pak'));
});

test('the dialog offers the download, and quitting is the cancel', () => {
  useShellLocales(shellLocalesDir({ packaged: false, resourcesPath: '', desktopRoot: join(import.meta.dirname, '..') }));
  const dialog = incompleteInstallDialog('en', { kind: 'missing', file: 'resources.pak' });
  assert.equal(dialog.message, 'Timon’s installation is incomplete');
  assert.deepEqual(dialog.buttons, ['Download Timon', 'Quit']);
  assert.equal(dialog.defaultId, 0);
  assert.equal(dialog.cancelId, 1);
  assert.match(dialog.detail, /run its installer again[^]*resources\.pak is missing$/);
  assert.match(incompleteInstallDialog('fr', { kind: 'missing', file: 'resources.pak' }).message, /installation de Timon est incomplète/);
});

test('languages of an older installation, without these keys, still read English', () => {
  const dir = mkdtempSync(join(tmpdir(), 'runtime-integrity-locales-'));
  try {
    useShellLocales(dir);
    const dialog = incompleteInstallDialog('fr', { kind: 'missing', file: 'resources.pak' });
    assert.equal(dialog.message, 'Timon’s installation is incomplete');
    assert.deepEqual(dialog.buttons, ['Download Timon', 'Quit']);
  } finally {
    useShellLocales(shellLocalesDir({ packaged: false, resourcesPath: '', desktopRoot: join(import.meta.dirname, '..') }));
    rmSync(dir, { recursive: true, force: true });
  }
});
