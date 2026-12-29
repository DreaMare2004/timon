/**
 * A project's git state, as its line, the panel and the health read it.
 */

import type { ReactNode } from 'react';
import type { GitRemote, ProjectSignalProblem } from '@timon/system';
import { t } from './strings.js';

/** What a project without a usable folder says: the reason and the path, or that none is set. */
function folderText(git: GitRemote): string {
  const path = git.cwd_path ?? '';
  switch (git.cwd_error) {
    case 'missing': return t('line.folderMissing', { path });
    case 'denied': return t('line.folderDenied', { path, code: git.cwd_code ?? '' });
    case 'not-a-directory': return t('line.folderNotDirectory', { path });
    default: return t('line.noFolder');
  }
}

export function gitDetail(git: GitRemote | null): string {
  if (!git) return '…';
  if (git.state === 'no-cwd') return folderText(git);
  if (git.state === 'not-a-repo') return t('line.notRepository');
  if (git.state === 'no-remote') {
    return git.has_commits ? t('line.unpublishedLocalOnly') : t('line.unpublishedNoCommits');
  }
  const pending = git.ahead ?? 0;
  // The remote is only named when there is room for confusion.
  const namedRemote =
    git.remote_name && (git.remote_count > 1 || git.remote_name !== 'origin') ? git.remote_name : null;
  return [
    git.branch ?? '—',
    pending > 0 ? t('line.pendingPush', { count: pending }) : t('line.upToDate', { age: '' }),
    namedRemote,
    git.dirty ? t('line.uncommitted', { count: git.dirty }) : null,
  ].filter(Boolean).join(' · ');
}

/** The colour of the line's picto: only what waits for someone stands out. */
export function gitTone(git: GitRemote | null): 'ok' | 'neutral' | 'attention' | 'broken' {
  if (!git || git.state === 'not-a-repo') return 'neutral';
  if (git.state === 'no-cwd') return git.cwd_error ? 'attention' : 'neutral';
  if (git.state === 'no-remote') return git.has_commits ? 'broken' : 'neutral';
  return (git.ahead ?? 0) > 0 ? 'attention' : 'ok';
}

/** The state a git line says on one row: the branch, then up to date, `↑N` or unpublished, then the files changed. */
export function gitLineText(git: GitRemote): string {
  if (git.state === 'no-cwd') return folderText(git);
  const dirty = git.dirty ? t('line.uncommitted', { count: git.dirty }) : null;
  if (git.state === 'no-remote') {
    return [git.branch, git.has_commits ? t('line.unpublished') : t('line.unpublishedNoCommits'), dirty].filter(Boolean).join(' · ');
  }
  const ahead = git.ahead ?? 0;
  return [git.branch ?? '—', ahead > 0 ? `↑${ahead}` : t('line.upToDate', { age: '' }), dirty].filter(Boolean).join(' · ');
}

/** A repository with a remote: push and fetch are offered. */
export function hasRemote(git: GitRemote | null): boolean {
  return git?.state === 'ahead' || git?.state === 'synced' || git?.state === 'no-upstream';
}

/** The gestures the git line's problems offer, as its occupant holds them. */
export type GitGestures = {
  push: () => unknown;
  publish: () => unknown;
  /** Why push and fetch are refused here (a missing right), or `null`. */
  pushRefusal: string | null;
  /** Why publishing is refused here (a missing right, no `gh`, no commit), or `null`. */
  publishRefusal: string | null;
  icons: { push: ReactNode; publish: ReactNode };
};

/**
 * What a project's git asks of a person: commits to push (a branch never
 * pushed included), and a repository with commits never published. Nothing
 * is pushed for several projects at once: each push is confirmed on its own.
 */
export function gitProblems(git: GitRemote | null, gestures: GitGestures): ProjectSignalProblem[] {
  const problems: ProjectSignalProblem[] = [];
  if (!git) return problems;
  const ahead = git.ahead ?? 0;
  // The card offers a push on every state that has a remote: `ahead`, and a branch never pushed.
  if (hasRemote(git) && ahead > 0) {
    problems.push({
      kind: 'push', tone: 'attention', count: ahead, order: 20, icon: gestures.icons.push,
      label: t('line.problem.push', { count: ahead }),
      action: { label: t('line.push', { count: ahead }), run: gestures.push, refusal: gestures.pushRefusal },
      groupLabel: (projects, total) => `${t('line.projectsToPush', { count: projects })} · ${t('line.commitsAcross', { count: total })}`,
    });
  }
  // Nothing to publish before the first commit: an empty repository is not a gap.
  if (git.state === 'no-remote' && git.has_commits) {
    problems.push({
      kind: 'unpublished', tone: 'broken', order: 40, icon: gestures.icons.publish,
      label: t('line.problem.unpublished'),
      action: { label: t('line.createAndPush'), run: gestures.publish, refusal: gestures.publishRefusal },
      groupLabel: (projects) => t('line.projectsUnpublished', { count: projects }),
    });
  }
  return problems;
}
