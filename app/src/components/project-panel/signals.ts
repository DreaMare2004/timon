/**
 * The one line of state the panel shows for the code index, git and the
 * containers, in the card's words (`agentsGrid.*`): the overview and the Git
 * and Services tabs read the same sentence.
 */

import { t } from '@/lib/i18n';
import type { GitRemote } from '@/lib/git-store';
import { cwdValue } from '@/app/agents-grid/cwd-value';
import { GREPAI_STALE_AFTER_MS, humanAge, type Docker, type Watcher } from '@/app/agents-grid/types';

export type SignalTone = 'ok' | 'idle' | 'warn' | 'alert';
export type Signal = { tone: SignalTone; text: string };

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

export function gitSignal(git: GitRemote | null): Signal {
  if (!git) return { tone: 'idle', text: '…' };
  if (git.state === 'no-cwd') return { tone: git.cwd_error ? 'warn' : 'idle', text: cwdValue(git) };
  if (git.state === 'not-a-repo') return { tone: 'idle', text: t('agentsGrid.notGitRepository') };
  if (git.state === 'no-remote') {
    return { tone: 'alert', text: git.has_commits ? t('agentsGrid.unpublishedLocalOnly') : t('agentsGrid.unpublishedNoCommits') };
  }
  const pending = git.ahead ?? 0;
  const text = [
    git.branch ?? '—',
    pending > 0 ? t('agentsGrid.pendingPush', { count: pending }) : t('agentsGrid.upToDate', { age: '' }),
    git.dirty ? t('agentsGrid.uncommitted', { count: git.dirty }) : null,
  ].filter(Boolean).join(' · ');
  return { tone: pending > 0 ? 'warn' : 'ok', text };
}

/** `null` when the project has no containers: the absence of Docker is not a gap to show. */
export function dockerSignal(docker: Docker | null): Signal | null {
  if (!docker || docker.state === 'no-cwd' || docker.state === 'none') return null;
  if (docker.state === 'no-docker') return { tone: 'idle', text: t('agentsGrid.daemonUnreachable') };
  const total = docker.containers.length;
  const up = docker.containers.filter((c) => c.state === 'running').length;
  if (docker.state === 'running') {
    const host = docker.url?.replace(/^https?:\/\//, '') ?? null;
    return { tone: 'ok', text: t('agentsGrid.dockerRunning', { host: host ?? t('agentsGrid.containerCount', { count: total }) }) };
  }
  if (docker.state === 'partial') return { tone: 'warn', text: t('agentsGrid.dockerPartial', { up, total }) };
  return { tone: 'idle', text: t('agentsGrid.dockerStopped', { count: total }) };
}
