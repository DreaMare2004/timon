/**
 * The people directory (`GET /api/users/directory`): who a superadmin can name on
 * a shared subscription account. The core answers from its accounts table unless
 * the account provider plugin serves it (`accountProvider.serveDirectory`, API 20).
 * Whatever the plugin returns, the core keeps only the accounts that exist, and
 * only `{ id, name }`: a plugin can narrow, order and label the list, never add a
 * person or leak another field. A plugin that throws or returns something else is
 * ignored for that request: the core's own list answers.
 */
import { dbApi } from '../db.js';
import { accountDirectoryServer } from './account-provider-state.js';

export type DirectoryEntry = { id: string; name: string };

/** Longest display name kept from a plugin; a longer one gives way to the account's own. */
export const DIRECTORY_NAME_MAX = 200;

function coreDirectory(): DirectoryEntry[] {
  return dbApi.listUsers().map((user) => ({ id: user.id, name: user.name }));
}

/** The directory as `viewerUserId` sees it (`null` when the request carries no account). */
export function resolveDirectory(viewerUserId: string | null): DirectoryEntry[] {
  const serve = accountDirectoryServer();
  if (!serve) return coreDirectory();
  let served: unknown;
  try {
    served = serve({ userId: viewerUserId });
  } catch (err) {
    console.warn(`[accounts] the account provider's directory failed, the core answers: ${(err as Error)?.message ?? String(err)}`);
    return coreDirectory();
  }
  if (!Array.isArray(served)) {
    // A promise lands here too: the contract is synchronous.
    console.warn('[accounts] the account provider\'s directory did not return an array, the core answers');
    return coreDirectory();
  }
  const accounts = new Map(dbApi.listUsers().map((user) => [user.id, user.name]));
  const seen = new Set<string>();
  const out: DirectoryEntry[] = [];
  for (const entry of served as unknown[]) {
    if (!entry || typeof entry !== 'object') continue;
    const { id, name } = entry as { id?: unknown; name?: unknown };
    if (typeof id !== 'string' || seen.has(id)) continue;
    const coreName = accounts.get(id);
    if (coreName === undefined) continue;
    seen.add(id);
    const label = typeof name === 'string' ? name.trim() : '';
    out.push({ id, name: label && label.length <= DIRECTORY_NAME_MAX ? label : coreName });
  }
  return out;
}
