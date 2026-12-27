/**
 * The built-in MCP servers the agent editor lists: the product's own always,
 * one of a module or a package only while it runs, never on a guess.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Capabilities, ModuleState } from '@/lib/capabilities';
import { builtinMcpServers } from './builtin-mcp';

function caps(modules: Array<Pick<ModuleState, 'id' | 'active'>>): Capabilities {
  return {
    edition: 'free', profile: 'default', capabilities: [], kernel: true, developer: { unsignedPlugins: false },
    ui: { hidden: [], home: '/' },
    modules: modules.map((m) => ({ ...m, tier: 'dev' as const, reason: null, missing: [] })),
  };
}

const keys = (c: Capabilities | null) => builtinMcpServers(c).map((s) => s.key);
const PRODUCT = ['timon', 'timon_ask'];

test('the code index and the built-in browser are listed only while they run', () => {
  assert.deepEqual(keys(caps([{ id: '@timon/browser-embedded', active: true }, { id: '@timon/grepai', active: true }])), [...PRODUCT, 'timon-browser', 'grepai']);
  assert.deepEqual(keys(caps([{ id: '@timon/browser-embedded', active: true }, { id: '@timon/grepai', active: false }])), [...PRODUCT, 'timon-browser']);
  assert.deepEqual(keys(caps([{ id: '@timon/browser-embedded', active: false }])), PRODUCT);
  assert.deepEqual(keys(caps([])), PRODUCT);
});

test('capabilities not read yet: the product\'s servers show, what may be off waits', () => {
  assert.deepEqual(keys(null), PRODUCT);
});

test('capabilities without modules (an older daemon): only the product\'s servers, nothing throws', () => {
  const older: Partial<Capabilities> = caps([]);
  delete older.modules;
  assert.deepEqual(keys(older as Capabilities), PRODUCT);
});
