import { ENGINE_ID_RE, MAX_ENGINES, readEgress } from '../audio/declaration';

/**
 * `PluginPublic.dictation` as the daemon publishes it on `/api/plugins`, read
 * under the manifest's grammars. No i18n and no browser API: the app server
 * reads the same declarations to build the window's Content-Security-Policy
 * (`lib/content-security-policy.ts`).
 */

export type DictationEgress = 'none' | 'daemon' | readonly string[];
export type DictationEngineDecl = { id: string; runtime: 'page' | 'daemon'; egress: DictationEgress };
export type DictationDecl = { engines: readonly DictationEngineDecl[]; models: string | null };

/**
 * `PluginPublic.dictation` read under a guard: an engine whose entry is out of
 * shape is dropped (it then has no destination), never repaired.
 */
export function readDictationDecl(value: unknown): DictationDecl | null {
  if (value === null || typeof value !== 'object') return null;
  const v = value as { engines?: unknown; models?: unknown };
  const engines: DictationEngineDecl[] = [];
  if (Array.isArray(v.engines)) {
    for (const raw of v.engines.slice(0, MAX_ENGINES)) {
      if (raw === null || typeof raw !== 'object') continue;
      const e = raw as { id?: unknown; runtime?: unknown; egress?: unknown };
      const egress = readEgress(e.egress);
      if (typeof e.id !== 'string' || !ENGINE_ID_RE.test(e.id) || (e.runtime !== 'page' && e.runtime !== 'daemon') || !egress) continue;
      if (engines.some((known) => known.id === e.id)) continue;
      engines.push({ id: e.id, runtime: e.runtime, egress });
    }
  }
  return { engines, models: typeof v.models === 'string' ? v.models : null };
}
