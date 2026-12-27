/**
 * The sealed rows of the Google accounts (`plugin_kv`), as the connector's
 * package reaches them: this store and this prefix, never another secret of the
 * vault. What a row holds, and when it is refreshed, is the package's business
 * (`plugins/google-connector/src/accounts.ts`).
 *
 * `@settings/` is the prefix a master-key rotation carries over. The envelope
 * is bound to its key: a row cannot be moved under another account.
 */
import { dbApi } from './db.js';
import { isSealed } from './secrets/box.js';
import { vaultEnabled } from './secrets/availability.js';
import { openWithVault, pluginKvIdentity, sealWithVault } from './secrets/store.js';
import { GOOGLE_ACCOUNTS_STORE } from './google-revocations.js';

const PREFIX = '@settings/accounts/';

/** `key` is `<client id hash>/<sub>`; `value` the text that was sealed. */
export type GoogleAccountRow = { key: string; value: string };

/** Whether accounts can be read and stored: the vault holds them and nothing else does. */
export function googleAccountsStorable(): boolean {
  return vaultEnabled();
}

// Every read opens the row: an unopenable one is reported once per key and process.
const openWarned = new Set<string>();

function open(key: string, sealed: string): string | null {
  if (!isSealed(sealed)) return null;
  try {
    const value = openWithVault(sealed, pluginKvIdentity(GOOGLE_ACCOUNTS_STORE, PREFIX + key));
    openWarned.delete(key);
    return value;
  } catch (error) {
    if (!openWarned.has(key)) {
      openWarned.add(key);
      // A vault error names no value; the key holds a digest and a sub, no secret.
      console.warn(`[google-connector] an account row cannot be opened (${(error as Error).message})`);
    }
    return null;
  }
}

/** Every row that opens; none with the vault off. */
export function listGoogleAccountRows(): GoogleAccountRow[] {
  if (!vaultEnabled()) return [];
  return dbApi.pluginKvList(GOOGLE_ACCOUNTS_STORE, PREFIX).flatMap((row) => {
    const key = row.key.slice(PREFIX.length);
    const value = open(key, row.value);
    return value === null ? [] : [{ key, value }];
  });
}

export function getGoogleAccountRow(key: string): string | null {
  const sealed = dbApi.pluginKvGet(GOOGLE_ACCOUNTS_STORE, PREFIX + key);
  return sealed ? open(key, sealed) : null;
}

/** Seals and stores a row; `false`, and nothing written, when the vault cannot seal it. */
export function saveGoogleAccountRow(key: string, value: string): boolean {
  let sealed: string;
  try {
    sealed = sealWithVault(value, pluginKvIdentity(GOOGLE_ACCOUNTS_STORE, PREFIX + key));
  } catch {
    return false;
  }
  dbApi.pluginKvSet(GOOGLE_ACCOUNTS_STORE, PREFIX + key, sealed);
  return true;
}

export function deleteGoogleAccountRow(key: string): void {
  openWarned.delete(key);
  dbApi.pluginKvDelete(GOOGLE_ACCOUNTS_STORE, PREFIX + key);
}

/** Tests: the raw rows, to prove they are sealed. */
export function googleAccountRowsForTests(): GoogleAccountRow[] {
  return dbApi.pluginKvList(GOOGLE_ACCOUNTS_STORE, PREFIX).map(({ key, value }) => ({ key, value }));
}

/** Tests: an empty store, as a fresh install has. */
export function clearGoogleAccountRowsForTests(): void {
  for (const row of dbApi.pluginKvList(GOOGLE_ACCOUNTS_STORE, PREFIX)) dbApi.pluginKvDelete(GOOGLE_ACCOUNTS_STORE, row.key);
  openWarned.clear();
}
