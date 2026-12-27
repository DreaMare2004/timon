import type { DictationEgress } from '../dictation/declaration';

/** Same grammars as the manifest (`orchestrator/src/plugins/manifest.ts`). */
export const ENGINE_ID_RE = /^[a-z0-9][a-z0-9-]{1,39}$/;
const HOST_RE = /^(\*\.)?(?=.{1,253}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;
export const MAX_ENGINES = 8;
const MAX_HOSTS = 8;

export function readEgress(value: unknown): DictationEgress | null {
  if (value === 'none' || value === 'daemon') return value;
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_HOSTS) return null;
  if (!value.every((host): host is string => typeof host === 'string' && HOST_RE.test(host))) return null;
  return new Set(value).size === value.length ? [...value] : null;
}
