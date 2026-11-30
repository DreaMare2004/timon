/**
 * Which plugin holds the account provider (`ctx.accountProvider`), if any. Kept
 * apart from the facade so the core's access rule (`free-access.ts`) can read it
 * without depending on the plugin layer.
 */
let holder: string | null = null;

/** A directory server: what it returns is untrusted, `users/directory.ts` checks it. */
export type DirectoryServerFn = (viewer: { userId: string | null }) => unknown;

/** The directory the holder serves (`accountProvider.serveDirectory`), API 20. */
let directory: { pluginId: string; fn: DirectoryServerFn } | null = null;

/** The plugin that holds the account provider, `null` when none. */
export function accountProviderHolder(): string | null {
  return holder;
}

/** Claims the provider for `pluginId`; returns the current holder (the claimant when it succeeded). */
export function claimAccountProvider(pluginId: string): string {
  if (holder === null) holder = pluginId;
  return holder;
}

/** Releases the account provider when its holder is unloaded. */
export function releaseAccountProvider(pluginId: string): void {
  if (holder === pluginId) holder = null;
  if (directory?.pluginId === pluginId) directory = null;
}

/** Sets the directory `pluginId` serves, replacing its previous one. The caller checked it holds the provider. */
export function setAccountDirectory(pluginId: string, fn: DirectoryServerFn): void {
  directory = { pluginId, fn };
}

/** Drops the directory `pluginId` serves, when it is still `fn` (an older handle never drops a newer one). */
export function clearAccountDirectory(pluginId: string, fn?: DirectoryServerFn): void {
  if (directory?.pluginId === pluginId && (fn === undefined || directory.fn === fn)) directory = null;
}

/** The directory server in effect: only the current holder's counts. */
export function accountDirectoryServer(): DirectoryServerFn | null {
  return directory && directory.pluginId === holder ? directory.fn : null;
}
