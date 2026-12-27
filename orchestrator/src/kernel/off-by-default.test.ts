/**
 * A bundled module shipped switched off (`offByDefault`; no module of the
 * catalogue is, so a made-up entry stands for one): `auto` and an absent key leave it off, only an explicit `true`
 * turns it on, and it still goes off with what it depends on.
 */
import '../test-home.js';
import '../../tests/helpers/paid-license.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { CATALOG } = await import('./catalog.js');
const { planEntries } = await import('./registry.js');
const { config } = await import('../config/load.js');
import type { ModuleSetting } from '../config/schema.js';

const PROBE = '@timon/off-probe';
const WITH_PROBE: typeof CATALOG = [
  ...CATALOG,
  { id: PROBE, name: './off-probe.js', tier: 'opt', offByDefault: true, dependsOn: ['@timon/users', '@timon/secrets-vault'] },
];

function decide(modules: Record<string, ModuleSetting>) {
  const cfg = { ...config(), modules };
  const decisions = planEntries(WITH_PROBE, { config: cfg, capabilities: ['git', 'gui', 'systemd', 'containers', 'uvx', 'grepai'] });
  return decisions.find((d) => d.id === PROBE)!;
}

test('such a module ships off', () => {
  const absent = decide({});
  assert.equal(absent.disabled, true);
  assert.equal(absent.reason, 'off by default');
  assert.equal(decide({ [PROBE]: 'auto' }).disabled, true);
  assert.equal(decide({ [PROBE]: { enabled: 'auto' } }).disabled, true);
});

test('an explicit wish turns it on, and off again', () => {
  assert.equal(decide({ [PROBE]: true }).disabled, false);
  assert.equal(decide({ [PROBE]: { enabled: true } }).disabled, false);
  assert.equal(decide({ [PROBE]: false }).disabled, true);
});

test('switched on, it still follows the vault and the accounts down', () => {
  const vaultOff = decide({ [PROBE]: true, '@timon/secrets-vault': false });
  assert.equal(vaultOff.disabled, true);
  assert.match(vaultOff.reason ?? '', /secrets-vault/);
  // The accounts are core since 05/11/2026: a `false` written for them changes nothing.
  assert.equal(decide({ [PROBE]: true, '@timon/users': false }).disabled, false);
});

test('no other module changes: off by default is opt-in per entry', () => {
  const others = planEntries(CATALOG, { config: { ...config(), modules: {} }, capabilities: ['git', 'gui', 'systemd', 'containers', 'uvx', 'grepai'] })
    .filter((d) => d.reason === 'off by default')
    .map((d) => d.id);
  assert.deepEqual(others.sort(), []);
});
