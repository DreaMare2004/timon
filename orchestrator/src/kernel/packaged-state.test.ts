/** A module that became a package keeps answering "is it on?" under its former id, from the plugin loader. */
import '../test-home.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PACKAGED_MODULES } from './legacy-ids.js';
import { moduleActive, resetActiveModules, setActiveModules, setPackagedStates } from './module-state.js';

const { capabilitiesPayload } = await import('./capabilities.js');
const { packagedStatesOf } = await import('../plugins/runtime.js');
const [[module, id]] = Object.entries(PACKAGED_MODULES) as [[string, string]];
const row = () => capabilitiesPayload().modules.find((m) => m.id === module);
type Records = Parameters<typeof packagedStatesOf>[0];
const post = (records: unknown[], settings = {}) => setPackagedStates(packagedStatesOf(records as Records, settings));

test('on, off, refused and removed', (t) => {
  t.after(resetActiveModules);
  assert.equal(moduleActive(module), true, 'before the loader has spoken, as for any module');
  setActiveModules([]);
  assert.equal(moduleActive(module), true, 'the catalog does not speak for it');

  post([{ id, state: 'active', reason: null, error: null }], { [id]: { enabled: true, tint: 'blue' } });
  assert.equal(moduleActive(module), true);
  assert.deepEqual(row(), { id: module, tier: 'opt', active: true, reason: null, missing: [], warning: null, options: { tint: 'blue' } });

  post([{ id, state: 'skipped', reason: 'skipped:dependency', error: 'host capability unavailable: git' }]);
  assert.equal(moduleActive(module), false);
  assert.equal(row()?.reason, 'host capability unavailable: git');

  post([{ id, state: 'disabled', reason: null, error: null }]);
  assert.equal(row()?.active, false);

  post([]);
  assert.equal(moduleActive(module), false);
  assert.equal(row()?.active, false, 'an interface hides what a removed package left behind');
});
