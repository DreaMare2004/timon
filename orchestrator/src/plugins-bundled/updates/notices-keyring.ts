/**
 * Keys the notice feed may be signed with (contract v1, docs/NOTICES.md).
 * Same discipline as the release keyring (`keyring.ts`): pinned in the
 * daemon, frozen at run time, replaced by tests only under the test runner.
 *
 * Its own pair, held by the website, which signs the feed in its Notices
 * dashboard. Never the release key: the release keyring is not consulted for
 * the feed, so a feed signed with the release key is refused, and this key
 * signs no release. Rotation: the next key ships in a version, and this one
 * stays listed until the builds that only know it are gone.
 */
import { pemFromJwkX } from '../../license/pubkey.js';
import { assertTestRunner } from '../../license/test-runner.js';
import { frozenKeyring } from './keyring.js';
import type { NoticesPublicKey } from './notices-feed.js';

/**
 * `keyId` is `noticesKeyIdFor()` of the key (`scripts/notices-feed.mjs`); `x`
 * is the raw Ed25519 point of the SPKI
 * `MCowBQYDK2VwAyEA+0hQXojwyMROMXM0vhwmPAwI40OwBdFu7dYlg2jv9Wc=`
 * (`notices-keyring.test.ts` recomputes the keyId). No expiry: none was set
 * for this key, and an invented one would silence the feed on that day.
 */
export const NOTICES_PUBLIC_KEYS: readonly NoticesPublicKey[] = frozenKeyring<NoticesPublicKey>([
  {
    keyId: 'notices-ab810f280f7e027b',
    publicKey: pemFromJwkX('-0hQXojwyMROMXM0vhwmPAwI40OwBdFu7dYlg2jv9Wc'),
  },
]);

let override: readonly NoticesPublicKey[] | null = null;

export function activeNoticesKeyring(): readonly NoticesPublicKey[] {
  return override ?? NOTICES_PUBLIC_KEYS;
}

/** Refused outside the test runner: it would let code in this process vouch for its own feed. */
export function overrideNoticesKeyringForTests(keys: readonly NoticesPublicKey[] | null): void {
  assertTestRunner('overrideNoticesKeyringForTests');
  override = keys === null ? null : frozenKeyring(keys);
}
