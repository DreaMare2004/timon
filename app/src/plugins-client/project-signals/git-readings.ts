/**
 * A project's git state, as the card, the panel and the health read it.
 * Moved here from the agents grid and the project panel.
 */

import { t } from '@/lib/i18n';
import type { GitRemote } from '@/lib/git-store';
import { cwdValue } from '@/app/agents-grid/cwd-value';
import type { SignalTone as PastilleTone } from '@/app/agents-grid/project-health';
import type { Signal } from './signal';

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

export function gitDetail(git: GitRemote | null): string {
  if (!git) return '…';
  if (git.state === 'no-cwd') return cwdValue(git);
  if (git.state === 'not-a-repo') return t('agentsGrid.notGitRepository');
  if (git.state === 'no-remote') {
    return git.has_commits ? t('agentsGrid.unpublishedLocalOnly') : t('agentsGrid.unpublishedNoCommits');
  }
  const pending = git.ahead ?? 0;
  // The remote is only named when there is room for confusion.
  const namedRemote =
    git.remote_name && (git.remote_count > 1 || git.remote_name !== 'origin') ? git.remote_name : null;
  return [
    git.branch ?? '—',
    pending > 0 ? t('agentsGrid.pendingPush', { count: pending }) : t('agentsGrid.upToDate', { age: '' }),
    namedRemote,
    git.dirty ? t('agentsGrid.uncommitted', { count: git.dirty }) : null,
  ].filter(Boolean).join(' · ');
}

/** The short text of the git pastille: the branch and what it has to push, or "unpublished". */
export function gitShort(git: GitRemote | null): string | null {
  if (!git) return null;
  if (git.state === 'no-remote' && git.has_commits) return t('agentsGrid.card.unpublished');
  if (git.state !== 'ahead' && git.state !== 'synced' && git.state !== 'no-upstream') return null;
  const ahead = git.ahead ?? 0;
  return [git.branch, ahead > 0 ? `↑${ahead}` : null].filter(Boolean).join(' ') || null;
}

export function gitTone(git: GitRemote | null): PastilleTone {
  if (!git || git.state === 'not-a-repo') return 'neutral';
  if (git.state === 'no-cwd') return git.cwd_error ? 'warn' : 'neutral';
  if (git.state === 'no-remote') return git.has_commits ? 'alert' : 'neutral';
  return (git.ahead ?? 0) > 0 ? 'warn' : 'ok';
}
