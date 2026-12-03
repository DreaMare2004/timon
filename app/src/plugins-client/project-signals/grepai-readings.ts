/**
 * The code index of a project, as grepai's watcher reports it: what the
 * project's card, panel and health read of it. Moved here from the agents
 * grid and the project panel.
 */

import { t } from '@/lib/i18n';
import { cwdValue } from '@/app/agents-grid/cwd-value';
import { humanAge, type CwdReport } from '@/app/agents-grid/types';
import type { SignalTone as PastilleTone } from '@/app/agents-grid/project-health';
import type { Signal } from './signal';

export type WatcherState = 'running' | 'stopped' | 'not-indexed' | 'no-cwd';

export type Watcher = CwdReport & {
  slug: string;
  state: WatcherState;
  cwd: string | null;
  pid: number | null;
  indexed_at: number | null;
  index_age_ms: number | null;
  index_bytes: number | null;
};

/** Beyond this, the index is deemed doubtful even if a watcher runs. */
export const GREPAI_STALE_AFTER_MS = 24 * 60 * 60 * 1000;

export function indexSignal(watcher: Watcher | null): Signal {
  if (!watcher || watcher.state === 'no-cwd') return { tone: watcher?.cwd_error ? 'warn' : 'idle', text: cwdValue(watcher) };
  const age = watcher.index_age_ms !== null ? humanAge(watcher.index_age_ms) : null;
  if (watcher.state === 'running') {
    const stale = watcher.index_age_ms !== null && watcher.index_age_ms > GREPAI_STALE_AFTER_MS;
    return stale
      ? { tone: 'warn', text: t('agentsGrid.staleSince', { age: age ?? '' }) }
      : { tone: 'ok', text: t('agentsGrid.upToDate', { age: age ? ` · ${age}` : '' }) };
  }
  if (watcher.state === 'not-indexed') return { tone: 'idle', text: t('agentsGrid.neverIndexed') };
  return { tone: 'alert', text: t('agentsGrid.watcherStopped', { age: age ? ` · ${age}` : '' }) };
}

export function indexDetail(watcher: Watcher | null): string {
  if (!watcher || watcher.state === 'no-cwd') return cwdValue(watcher);
  const age = watcher.index_age_ms !== null ? humanAge(watcher.index_age_ms) : null;
  if (watcher.state === 'running') {
    return watcher.index_age_ms !== null && watcher.index_age_ms > GREPAI_STALE_AFTER_MS
      ? t('agentsGrid.staleSince', { age: age ?? '' })
      : t('agentsGrid.upToDate', { age: age ? ` · ${age}` : '' });
  }
  if (watcher.state === 'not-indexed') return t('agentsGrid.neverIndexed');
  return t('agentsGrid.watcherStopped', { age: age ? ` · ${age}` : '' });
}

export function indexTone(watcher: Watcher | null, asleep: boolean): PastilleTone {
  if (!watcher || watcher.state === 'no-cwd') return watcher?.cwd_error ? 'warn' : 'neutral';
  if (watcher.state === 'running') {
    return watcher.index_age_ms !== null && watcher.index_age_ms > GREPAI_STALE_AFTER_MS ? 'warn' : 'ok';
  }
  // Asleep, an index left cold is the expected state: nothing to colour.
  if (asleep) return 'neutral';
  return watcher.state === 'stopped' ? 'alert' : 'warn';
}
