/** `backends.ownSignIns`: the accounts a person may pick for themselves, and nobody else's. */
import '../test-home.js';
import '../../tests/helpers/paid-license.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createTestAccount } from '../../tests/helpers/accounts.js';

const { dbApi } = await import('../db.js');
const { createBackendAccount, deleteBackendAccount, grantBackendAccount, revokeBackendAccountGrant } = await import('../backends/accounts.js');
const { open } = await import('./backends.js');

const person = (name: string, isSuperadmin = false): string =>
  createTestAccount(dbApi, { email: `${name}@example.com`, name, passwordHash: 'x', isSuperadmin }).id;
const boss = person('boss', true);
const ada = person('ada');
const bob = person('bob');
const { ownSignIns } = open();
const names = (user: string) => ownSignIns('codex', user).map(({ id, name }) => [id, name]);

test('the usual sign-in first, then the person\'s own and the ones granted to them; never another user\'s', async () => {
  assert.deepEqual(names(boss), [['codex', null]]);
  const add = async (name: string, ownerUserId: string) => {
    // The oldest is the usual one: two of the same millisecond have no order.
    await new Promise((resolve) => setTimeout(resolve, 5));
    const { id } = createBackendAccount({ backend: 'codex', name, ownerUserId });
    return { id, instance: `codex@${id}` };
  };
  const mine = await add('Work', ada);
  const spare = await add('Spare', ada);
  const his = await add('Private', bob);
  const own = [[mine.instance, 'Work'], [spare.instance, 'Spare']];
  assert.deepEqual(names(ada), own);
  assert.deepEqual(names(boss), [['codex', null]], 'an administrator is not offered the accounts of others');
  grantBackendAccount(his.id, ada, bob);
  assert.deepEqual(names(ada), [...own, [his.instance, 'Private']]);
  revokeBackendAccountGrant(his.id, ada);
  assert.deepEqual(names(ada), own);
  deleteBackendAccount(spare.id);
  assert.deepEqual(names(ada), [[mine.instance, 'Work']]);
  assert.ok(!JSON.stringify(ownSignIns('codex', ada)).includes('@example.com'));
});

test('a limit is told per account, with its reopening time only when the provider gave it', () => {
  const [first] = ownSignIns('codex', ada);
  assert.deepEqual([first!.coolingDown, first!.reopensAt], [false, null]);
  const until = Date.now() + 60_000;
  dbApi.setBackendCooldown(first!.id, until, '5h', true);
  assert.deepEqual([ownSignIns('codex', ada)[0]!.coolingDown, ownSignIns('codex', ada)[0]!.reopensAt], [true, until]);
  assert.equal(ownSignIns('codex', boss)[0]!.coolingDown, false);
  dbApi.setBackendCooldown(first!.id, until, null, false);
  assert.deepEqual([ownSignIns('codex', ada)[0]!.coolingDown, ownSignIns('codex', ada)[0]!.reopensAt], [true, null]);
  dbApi.setBackendCooldown(first!.id, Date.now() - 1, '5h', true);
  assert.equal(ownSignIns('codex', ada)[0]!.coolingDown, false);
});
