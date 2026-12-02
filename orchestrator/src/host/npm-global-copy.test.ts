/**
 * Which install the copy of an AI CLI the daemon resolves comes from, and the update that reaches it
 * (issue #263): a global npm copy is updated with npm, in its own prefix; anything else is not npm's.
 */
import '../test-home.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { codexCopies } from '../../tests/helpers/codex-copies.js';

const { findExecutableBinary, otherBinaryCopies } = await import('./binary-path.js');
const { npmGlobalCopy, npmUpdatePlan } = await import('./npm-global-copy.js');

test('the npm shim on Windows, and the native build behind it, are the global npm copy of their prefix', (t) => {
  const f = codexCopies(t);
  // The resolution runs the native build npm ships, not the Node launcher.
  assert.equal(findExecutableBinary('codex', f.options), f.npmNative);
  for (const resolved of [f.npmNative, f.shim]) {
    assert.deepEqual(npmGlobalCopy('codex', resolved, f.options), { package: '@openai/codex', prefix: f.npmPrefix, npm: null }, resolved);
  }
});

test('the update of an npm copy is npm, into the prefix that holds it, with the npm of that prefix when it has one', (t) => {
  const f = codexCopies(t);
  const copy = npmGlobalCopy('codex', f.npmNative, f.options)!;
  const plan = npmUpdatePlan(copy);
  assert.deepEqual(plan.argv, ['npm', 'install', '-g', '--prefix', f.npmPrefix, '@openai/codex@latest']);
  assert.equal(plan.elevated, false);
  assert.match(plan.display, /^npm install -g --prefix \S.* @openai\/codex@latest$/);

  const npm = join(f.npmPrefix, 'npm.cmd');
  writeFileSync(npm, '@echo off');
  const own = npmGlobalCopy('codex', f.npmNative, f.options)!;
  assert.equal(own.npm, npm);
  assert.equal(npmUpdatePlan(own).argv[0], npm);
  // The line to paste keeps the bare `npm` a terminal finds, the prefix quoted when it has a space.
  assert.equal(npmUpdatePlan({ ...own, prefix: 'C:\\Users\\Ann Lee\\AppData\\Roaming\\npm' }).display,
    'npm install -g --prefix "C:\\Users\\Ann Lee\\AppData\\Roaming\\npm" @openai/codex@latest');
});

test('the standalone build is not an npm copy: its update stays the vendor\'s installer', (t) => {
  const f = codexCopies(t, { npmFirst: false });
  assert.equal(findExecutableBinary('codex', f.options), f.standalone);
  assert.equal(npmGlobalCopy('codex', f.standalone, f.options), null);
});

test('a project\'s local install, or a package of another name, is no global npm copy', (t) => {
  const f = codexCopies(t);
  // Local: `node_modules/.bin` holds the shim, the folder above node_modules has none of its own.
  const project = join(f.root, 'project');
  const local = join(project, 'node_modules', '@openai', 'codex');
  mkdirSync(join(local, 'bin'), { recursive: true });
  writeFileSync(join(local, 'package.json'), JSON.stringify({ name: '@openai/codex' }));
  writeFileSync(join(local, 'bin', 'codex.js'), '#!/usr/bin/env node\n');
  const bin = join(project, 'node_modules', '.bin');
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(bin, 'codex.cmd'), '@ECHO off\r\n"%~dp0\\..\\@openai\\codex\\bin\\codex.js" %*');
  assert.equal(npmGlobalCopy('codex', join(bin, 'codex.cmd'), f.options), null);
  // A fork published under another name is not the package the provider declared.
  writeFileSync(join(f.npmPrefix, 'node_modules', '@openai', 'codex', 'package.json'), JSON.stringify({ name: '@someone/codex' }));
  assert.equal(npmGlobalCopy('codex', f.shim, f.options), null);
  // A CLI whose provider declares no npm package at all.
  assert.equal(npmGlobalCopy('grok', f.shim, f.options), null);
});

test('the other copies of a CLI: the standalone build beside the npm one, each file once', (t) => {
  const f = codexCopies(t);
  // The shim leads to the resolved native build: it is that copy, not another one.
  assert.deepEqual(otherBinaryCopies('codex', f.npmNative, f.options), [f.standalone]);
  const g = codexCopies(t, { npmFirst: false });
  assert.deepEqual(otherBinaryCopies('codex', g.standalone, g.options), [g.npmNative]);
});

test('Linux and macOS: the native build under `<prefix>/lib/node_modules` belongs to that prefix', (t) => {
  const f = codexCopies(t);
  const prefix = join(f.root, 'nvm', 'versions', 'node', 'v22.0.0');
  const pkg = join(prefix, 'lib', 'node_modules', '@openai', 'codex');
  const native = join(pkg, 'node_modules', '@openai', 'codex-linux-x64', 'vendor', 'x86_64-unknown-linux-musl', 'bin', 'codex');
  mkdirSync(join(native, '..'), { recursive: true });
  writeFileSync(native, '\u007fELF native build');
  writeFileSync(join(pkg, 'package.json'), JSON.stringify({ name: '@openai/codex' }));
  mkdirSync(join(prefix, 'bin'), { recursive: true });
  // npm links `<prefix>/bin/codex` to the launcher: only its presence is read here.
  writeFileSync(join(prefix, 'bin', 'codex'), '');
  const options = { platform: 'linux' as const, arch: 'x64', homeDir: f.root, env: {}, timonHome: f.options.timonHome };
  assert.deepEqual(npmGlobalCopy('codex', native, options), { package: '@openai/codex', prefix, npm: null });
  // Without the shim npm writes for a global install, the folder is someone's project.
  const project = join(f.root, 'project');
  const local = join(project, 'node_modules', '@openai', 'codex');
  const localNative = join(local, 'node_modules', '@openai', 'codex-linux-x64', 'vendor', 'x86_64-unknown-linux-musl', 'bin', 'codex');
  mkdirSync(join(localNative, '..'), { recursive: true });
  writeFileSync(localNative, '\u007fELF native build');
  writeFileSync(join(local, 'package.json'), JSON.stringify({ name: '@openai/codex' }));
  assert.equal(npmGlobalCopy('codex', localNative, options), null);
});
