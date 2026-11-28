import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPublicKey } from 'node:crypto';
import { noticesKeyIdFor } from '../../../../scripts/notices-feed.mjs';
import { RELEASE_PUBLIC_KEYS } from './keyring.js';
import { NOTICES_PUBLIC_KEYS, activeNoticesKeyring, overrideNoticesKeyringForTests } from './notices-keyring.js';

const SITE_SPKI = 'MCowBQYDK2VwAyEA+0hQXojwyMROMXM0vhwmPAwI40OwBdFu7dYlg2jv9Wc=';

test('the pinned key is the website\'s, and its keyId the one the contract derives', () => {
  assert.equal(NOTICES_PUBLIC_KEYS.length, 1);
  const [key] = NOTICES_PUBLIC_KEYS;
  assert.equal(key!.keyId, 'notices-ab810f280f7e027b');
  assert.equal(noticesKeyIdFor(key!.publicKey), key!.keyId);
  const der = createPublicKey(key!.publicKey).export({ type: 'spki', format: 'der' });
  assert.equal(der.toString('base64'), SITE_SPKI);
});

test('no release key is an announcement key', () => {
  const release = new Set(RELEASE_PUBLIC_KEYS.map((key) => createPublicKey(key.publicKey).export({ type: 'spki', format: 'der' }).toString('base64')));
  for (const key of NOTICES_PUBLIC_KEYS) {
    assert.ok(!release.has(createPublicKey(key.publicKey).export({ type: 'spki', format: 'der' }).toString('base64')));
  }
});

test('the pinned keyring cannot be changed in place; a test keyring is copied and goes away on null', () => {
  assert.ok(Object.isFrozen(NOTICES_PUBLIC_KEYS));
  for (const key of NOTICES_PUBLIC_KEYS) assert.ok(Object.isFrozen(key));
  const keys = [{ keyId: 'notices-0000000000000000' as const, publicKey: 'pem' }];
  overrideNoticesKeyringForTests(keys);
  keys[0]!.publicKey = 'changed';
  assert.equal(activeNoticesKeyring()[0]!.publicKey, 'pem');
  overrideNoticesKeyringForTests(null);
  assert.equal(activeNoticesKeyring(), NOTICES_PUBLIC_KEYS);
});
