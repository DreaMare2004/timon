/**
 * The code index of a project, as grepai's watcher reports it: what its
 * line says and the problems it reports. grepai is not part of Timon: this
 * line exists only while this package runs.
 */

import type { ReactNode } from 'react';
import { cwdValue, humanAge, type CwdReport, type ProjectSignalLineTone, type ProjectSignalProblem } from '@timon/system';
import { t } from './strings.js';

export type WatcherState = 'running' | 'stopped' | 'not-indexed' | 'no-cwd';

export type Watcher = CwdReport & {
  slug: string;
  state: WatcherState;
  cwd: string | null;
  pid: number | null;
  indexed_at: number | null;
  index_age_ms: number | null;
  index_bytes: number | null;
  /** Automatic relaunches of the watcher; absent from an older daemon. */
  supervision?: {
    restarts: number;
    retry_at: number | null;
    gave_up: boolean;
    last_error: string | null;
  } | null;
};

/** The daemon stopped relaunching a watcher that died after each relaunch:
 *  saying "stopped" would hide that restarting it by hand is unlikely to help. */
export function gaveUp(watcher: Watcher): boolean {
  return watcher.state === 'stopped' && watcher.supervision?.gave_up === true;
}

/** Beyond this, the index is deemed doubtful even if a watcher runs. */
export const GREPAI_STALE_AFTER_MS = 24 * 60 * 60 * 1000;

function isStale(watcher: Watcher): boolean {
  return watcher.index_age_ms !== null && watcher.index_age_ms > GREPAI_STALE_AFTER_MS;
}

/** What the line says. */
export function indexText(watcher: Watcher | null): string {
  if (!watcher || watcher.state === 'no-cwd') return cwdValue(watcher);
  const age = watcher.index_age_ms !== null ? humanAge(watcher.index_age_ms) : null;
  const since = age ? ` · ${age}` : '';
  if (watcher.state === 'running') return isStale(watcher) ? t('state.stale', { age: age ?? '' }) : t('state.upToDate', { age: since });
  if (watcher.state === 'not-indexed') return t('state.neverIndexed');
  return gaveUp(watcher) ? t('state.crashing') : t('state.stopped', { age: since });
}

/** The same with the watcher's last error, where there is room for it. */
export function indexDetail(watcher: Watcher): string {
  const error = gaveUp(watcher) ? watcher.supervision?.last_error : null;
  return error ? t('state.crashingError', { error }) : indexText(watcher);
}

/** The colour of the line's picto: only what waits for someone stands out. */
export function indexTone(watcher: Watcher, asleep: boolean): ProjectSignalLineTone {
  if (watcher.state === 'no-cwd') return watcher.cwd_error ? 'attention' : 'neutral';
  if (watcher.state === 'running') return isStale(watcher) ? 'attention' : 'ok';
  // Asleep, an index left cold is the expected state: nothing to colour.
  if (asleep) return 'neutral';
  return watcher.state === 'stopped' ? 'broken' : 'attention';
}

/**
 * What a project's code index asks of a person: a watcher stopped, an index
 * never built. A project asleep does not need its index kept warm: neither is
 * a problem there. The band restarts or indexes them project after project.
 */
export function indexProblems(watcher: Watcher | null, asleep: boolean, gestures: {
  start: () => Promise<unknown>;
  init: () => Promise<unknown>;
  rebuild: () => Promise<unknown>;
  icons: { start: ReactNode; init: ReactNode; rebuild: ReactNode };
}): ProjectSignalProblem[] {
  if (asleep || !watcher) return [];
  if (watcher.state === 'stopped') {
    // A watcher the daemon gave up on usually fails on a damaged index, which a restart does not repair.
    const rebuild = gaveUp(watcher);
    return [{
      kind: 'watcher-stopped', tone: 'broken', order: 50, icon: rebuild ? gestures.icons.rebuild : gestures.icons.start,
      label: t('problem.stopped'),
      action: rebuild
        ? { label: t('action.rebuild'), run: gestures.rebuild }
        : { label: t('action.restart'), run: gestures.start },
      bulk: { label: (projects) => t('band.restartAll', { count: projects }), run: gestures.start },
      groupLabel: (projects) => t('band.stopped', { count: projects }),
    }];
  }
  if (watcher.state === 'not-indexed') {
    return [{
      kind: 'never-indexed', tone: 'attention', order: 60, icon: gestures.icons.init,
      label: t('problem.neverIndexed'),
      action: { label: t('action.index'), run: gestures.init },
      bulk: { label: (projects) => t('band.indexAll', { count: projects }), run: gestures.init },
      groupLabel: (projects) => t('band.neverIndexed', { count: projects }),
    }];
  }
  return [];
}
