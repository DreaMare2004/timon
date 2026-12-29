/** The list of modules that never become removable packages stays deliberate, and stands on its own. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { CATALOG, SOCLE_MODULES } from './catalog.js';

const inSocle = CATALOG.filter((m) => SOCLE_MODULES.includes(m.id));

test('the socle holds every core module, and only modules that exist', () => {
  assert.equal(inSocle.length, SOCLE_MODULES.length);
  assert.deepEqual(CATALOG.filter((m) => m.tier === 'core' && !SOCLE_MODULES.includes(m.id)).map((m) => m.id), []);
});

test('a socle module depends on no module that can leave', () => {
  const leaving = inSocle.flatMap((m) => (m.dependsOn ?? []).filter((id) => !SOCLE_MODULES.includes(id)).map((id) => `${m.id} -> ${id}`));
  assert.deepEqual(leaving, []);
});
