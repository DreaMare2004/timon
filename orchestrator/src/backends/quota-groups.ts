/**
 * Which quota group a model belongs to, as the last usage reading of its backend said
 * (`AccountUsage.modelGroups`, `UsageWindow.group`).
 *
 * Why a memory and not a call. The question comes up where nothing may wait: a rate-limit
 * notice reaches `processEvent` synchronously, and a provider's usage probe can take seconds
 * (it may start a process). So the mapping is kept from whatever reading last passed through
 * the daemon, the gauge's included, and a model it never placed has NO group: its limit then
 * blocks the whole backend, which is what every backend did before groups existed.
 *
 * The mapping outlives the daemon (`backend_quota_groups`): a limit hit right after a restart,
 * before any usage was read, would otherwise sideline the account's other groups too. It is
 * read from the database once per backend, then served from memory.
 *
 * No backend registry here: `usage.ts` and the cooldown modules all import this file.
 */
import { dbApi } from '../db.js';
import type { AccountUsage } from './types.js';

type Mapping = ReadonlyMap<string, string>;

/** An empty mapping is a backend the database holds nothing for: it is not read again. */
const byBackend = new Map<string, Mapping>();

function mappingOf(backend: string): Mapping {
  let mapping = byBackend.get(backend);
  if (!mapping) {
    mapping = new Map(dbApi.getBackendQuotaGroups(backend));
    byBackend.set(backend, mapping);
  }
  return mapping;
}

/**
 * Keeps what a reading says of its models. A reading that places none forgets the earlier
 * mapping: the provider stopped saying, and a stale group would split a limit wrongly.
 */
export function rememberQuotaGroups(backend: string, usage: AccountUsage | null | undefined): void {
  const groups = usage?.modelGroups;
  const entries = groups && typeof groups === 'object'
    ? Object.entries(groups).filter(([model, group]) => model !== '' && typeof group === 'string' && group !== '')
    : [];
  const known = mappingOf(backend);
  // Every refresh of the gauge passes here: only a mapping that changed is written.
  if (entries.length === known.size && entries.every(([model, group]) => known.get(model) === group)) return;
  byBackend.set(backend, new Map(entries));
  if (entries.length === 0) dbApi.clearBackendQuotaGroups(backend);
  else dbApi.setBackendQuotaGroups(backend, entries);
}

/** The group of `model` on `backend`, or null when it is not known. */
export function quotaGroupOf(backend: string, model: string | null | undefined): string | null {
  if (!model) return null;
  return mappingOf(backend).get(model) ?? null;
}

/** Whether a reading of `backend` ever placed a model in a group. */
export function hasQuotaGroups(backend: string): boolean {
  return mappingOf(backend).size > 0;
}

/** Forgets every mapping, the persisted ones included: for tests. */
export function forgetQuotaGroups(): void {
  byBackend.clear();
  dbApi.clearBackendQuotaGroups();
}

/** Forgets what is in memory only, as a daemon restart does: for tests. */
export function dropQuotaGroupsMemoryForTest(): void {
  byBackend.clear();
}
