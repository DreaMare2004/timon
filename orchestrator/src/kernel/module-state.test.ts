/**
 * Module ids hard-coded OUTSIDE the catalogue.
 *
 * `setActiveModules` receives the catalogue ids (`@timon/notifications`). The
 * code living outside the modules queries `moduleActive(<constant>)`: if the
 * constant and the catalogue differ by one character, the answer is "off"
 * forever, without an error, without a log. That is exactly what happened to
 * `NOTIFICATIONS_MODULE_ID`, left at `notifications` after the move to the
 * `@timon/*` scope: the notification centre was dead at every kernel boot.
 *
 * This test locks the constants onto the catalogue, or onto the table of the
 * modules that became packages, which answer from the plugin loader. Any new
 * constant of the same kind is added here.
 */
import '../test-home.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { CATALOG } = await import('./catalog.js');
const { PACKAGED_MODULES } = await import('./legacy-ids.js');
const { moduleActive, setActiveModules, setPackagedStates, resetActiveModules } = await import('./module-state.js');
const { NOTIFICATIONS_MODULE_ID } = await import('../notifications.js');
const { SECRETS_MODULE_ID } = await import('../secrets/availability.js');
const { MEMORY_MODULE_ID } = await import('../agent.js');

const HARDCODED_IDS: Readonly<Record<string, string>> = {
  NOTIFICATIONS_MODULE_ID,
  SECRETS_MODULE_ID,
  MEMORY_MODULE_ID,
};

test('every hard-coded module id is one of the catalogue or of a package', () => {
  const known = new Set([...CATALOG.map((m) => m.id), ...Object.keys(PACKAGED_MODULES)]);
  for (const [name, id] of Object.entries(HARDCODED_IDS)) {
    assert.ok(known.has(id), `${name} = ${id}: unknown`);
  }
});

test('the hard-coded ids answer to the vocabulary of setActiveModules', () => {
  // What `setLiveDecisions` does at boot: post the catalogue ids.
  const ids = CATALOG.map((m) => m.id);
  try {
    setActiveModules(ids);
    for (const [name, id] of Object.entries(HARDCODED_IDS)) {
      assert.equal(moduleActive(id), true, `${name} seen off while the whole catalogue is active`);
    }
    setActiveModules(ids.filter((id) => id !== SECRETS_MODULE_ID));
    assert.equal(moduleActive(SECRETS_MODULE_ID), false);
    // A package answers from the loader, whatever the kernel posts.
    setPackagedStates(new Map());
    assert.equal(moduleActive(NOTIFICATIONS_MODULE_ID), false);
    assert.equal(moduleActive(MEMORY_MODULE_ID), false);
  } finally {
    resetActiveModules();
  }
});
