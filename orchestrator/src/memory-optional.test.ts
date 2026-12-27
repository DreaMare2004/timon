/**
 * `memory` is a package a person may switch off or remove: what becomes of
 * TIMON without it.
 *
 * What is protected here, in the order of risk:
 *   1. Recall NO LONGER RUNS. That is the trap of this part: `buildMemoryBlock`
 *      reads `dbApi` directly, and the `memory_*` tables belong to
 *      `@timon/db`, so they stay perfectly readable with the package off. Without a
 *      guard, turning the memory off would only have turned the screen off.
 *   2. The preamble stays WELL FORMED: its "TIMON memory" section disappears
 *      (it prescribes a gesture whose routes are no longer mounted), the rest
 *      is intact and in order.
 *   3. `dreams`, which requires the memory, is refused by the plugin loader
 *      rather than left PENDING: a PENDING fiber makes `auditActivation` exit
 *      with code 2, that is to say a daemon that refuses to start because an
 *      optional module was cut.
 *
 * Throwaway `TIMON_HOME`, no daemon, no bind.
 */
import './test-home.js';
import '../tests/helpers/paid-license.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { PluginManifest } from './plugins/manifest.js';

await import('../tests/helpers/claude-provider.js');

const { setPackagedStates, resetActiveModules, moduleActive } = await import('./kernel/module-state.js');
const { unmetDependency } = await import('./plugins/dependencies.js');
const { buildEffectivePrompt, buildMemoryBlock, upsertAgent, loadConfig } = await import('./agent.js');
const { getBackend } = await import('./backends/index.js');
const { addMemoryRule } = await import('./memory-rule-add.js');

const MEMORY = '@timon/memory';

/**
 * Plays "the daemon booted with (or without) the memory". The plugin loader
 * decides, not the config: it posts the state of the packages after each pass.
 * A removed one has no record at all, and reads like one switched off.
 */
function withMemory<T>(enabled: boolean, fn: () => T): T {
  setPackagedStates(enabled ? new Map([[MEMORY, { active: true, reason: null, options: {} }]]) : new Map());
  try { return fn(); } finally { resetActiveModules(); }
}

test('module off: no rule is recalled, even if the table holds some', () => {
  const agent = 'memoire-optionnelle';
  upsertAgent({ name: agent, system_prompt: '# temoin\n', config: { cwd: process.cwd(), project: 'timon-temoin' } });
  // The rule is written IN THE DATABASE: it is indeed the module, not the data, that is
  // turned off. Turning it back on must find everything again.
  addMemoryRule({ scope: 'project', project: 'timon-temoin', tier: 'core', kind: 'pitfall', text: 'temoin-de-recall-memoire' });
  const cfg = loadConfig(agent);

  const on = withMemory(true, () => buildMemoryBlock(agent, cfg, 'temoin de recall'));
  assert.match(on, /temoin-de-recall-memoire/, 'module on: the rule is indeed recalled');

  const off = withMemory(false, () => buildMemoryBlock(agent, cfg, 'temoin de recall'));
  assert.equal(off, '', 'module off: no memory block at all');
});

test('module off: the spawn preamble is well formed, without its memory section', () => {
  const agent = 'memoire-optionnelle-preambule';
  upsertAgent({ name: agent, system_prompt: '# temoin\n', config: { cwd: process.cwd() } });
  const cfg = loadConfig(agent);
  const backend = getBackend('claude');

  const off = withMemory(false, () => buildEffectivePrompt(agent, cfg, backend, 'une mission quelconque'));
  assert.match(off, /# Runtime context — Timon/, 'the head of the preamble stays');
  assert.match(off, /## Acting and asking the user/, 'the tail of the preamble stays');
  // The preamble only talks about Timon: the test command is the
  // user's, it lives in their memory rules or the project AGENTS.md.
  assert.doesNotMatch(off, /npm test/);
  assert.doesNotMatch(off, /## Timon memory/, 'the memory section is removed');
  assert.doesNotMatch(off, /timon memory rule add/, 'no memory gesture prescribed any more');
  assert.doesNotMatch(off, /🧠/, 'no recall block injected');
  // Order: the tail follows the head without a gap or a duplicate.
  assert.ok(off.indexOf('# Runtime context — Timon') < off.indexOf('## Acting and asking the user'));

  const on = withMemory(true, () => buildEffectivePrompt(agent, cfg, backend, 'une mission quelconque'));
  assert.match(on, /## Timon memory/, 'module on: the section comes back');
  assert.ok(on.length > off.length);
});

test('outside a booted kernel, everything counts as active: the CLI and the tests do not change behaviour', () => {
  resetActiveModules();
  assert.equal(moduleActive(MEMORY), true, 'no kernel spoke: nothing is cut');
  assert.equal(withMemory(false, () => moduleActive(MEMORY)), false);
  assert.equal(withMemory(true, () => moduleActive(MEMORY)), true);
});

test('memory off or removed: dreams waits for it rather than blocking the boot', () => {
  // The loader refuses it for want of what it requires, before importing it. No
  // fiber is left PENDING, which would make the activation audit exit with code 2.
  const { timon } = JSON.parse(readFileSync(new URL('../../plugins/dreams/package.json', import.meta.url), 'utf8')) as { timon: PluginManifest };
  const unmet = (records: Parameters<typeof unmetDependency>[1]) => unmetDependency(timon, records, new Map());
  assert.match(unmet([]) ?? '', /needs `@timon\/memory` .*not installed/);
  assert.match(unmet([{ id: 'memory', state: 'disabled', version: '0.1.0' }]) ?? '', /switched off/);
  assert.equal(unmet([{ id: 'memory', state: 'active', version: '0.1.0' }]), null, 'and starts with it');
});
