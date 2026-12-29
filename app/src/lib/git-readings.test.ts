/** A project's git line: what it reports as problems, its words and its colour. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { GitRemote } from '@/lib/git-store';
import { setLocale } from '@/lib/i18n';
import { gitDetail, gitLineText, gitProblems, gitTone, type GitGestures } from '../../../plugins/git/src/git-readings';

setLocale('en');

function git(patch: Partial<GitRemote>): GitRemote {
  return {
    slug: 'acme', state: 'synced', cwd: '/srv/acme', branch: 'main', remote_name: 'origin', remote_count: 1,
    remote: 'git@github.com:acme/acme.git', remote_web: null, upstream: 'origin/main', compare_ref: null,
    branch_published: true, ahead: 0, behind: 0, dirty: 0, has_commits: true, last_commit_at: null, fetched_at: null,
    gh_available: true, gh_account: null, default_repo_name: null, branches: [], ...patch,
  };
}

const gestures: GitGestures = { push: () => {}, publish: () => {}, pushRefusal: null, publishRefusal: null, icons: { push: null, publish: null } };

test('git: commits to push, a branch never pushed included, and a repository never published', () => {
  assert.deepEqual(gitProblems(git({}), gestures), []);
  const push = gitProblems(git({ state: 'ahead', ahead: 3 }), gestures);
  assert.deepEqual(push.map((p) => [p.kind, p.tone, p.count, p.order]), [['push', 'attention', 3, 20]]);
  assert.equal(push[0]?.label, '3 commits to push');
  assert.equal(push[0]?.bulk, undefined, 'a push is confirmed on its own project, never for all at once');
  assert.deepEqual(gitProblems(git({ state: 'no-upstream', branch_published: false, upstream: null, ahead: 2 }), gestures).map((p) => p.kind), ['push']);
  assert.deepEqual(gitProblems(git({ state: 'no-upstream', branch_published: false, upstream: null, ahead: 0 }), gestures), []);
  // Nothing to publish before the first commit: an empty repository is not a gap.
  assert.deepEqual(gitProblems(git({ state: 'no-remote', has_commits: false }), gestures), []);
  const unpublished = gitProblems(git({ state: 'no-remote', has_commits: true }), { ...gestures, publishRefusal: 'gh CLI not found' });
  assert.deepEqual(unpublished.map((p) => [p.kind, p.tone, p.order]), [['unpublished', 'broken', 40]]);
  assert.equal(unpublished[0]?.action?.refusal, 'gh CLI not found');
});

test('git: the line says the branch and its state on one row', () => {
  assert.equal(gitLineText(git({})), 'main · up to date');
  assert.equal(gitLineText(git({ state: 'ahead', ahead: 2, dirty: 4 })), 'main · ↑2 · 4 uncommitted');
  assert.equal(gitLineText(git({ state: 'no-remote', has_commits: true })), 'main · unpublished');
});

test('the line takes the colour its pastille had: only what waits for someone stands out', () => {
  assert.equal(gitTone(git({})), 'ok');
  assert.equal(gitTone(git({ state: 'ahead', ahead: 1 })), 'attention');
  assert.equal(gitTone(git({ state: 'no-remote', has_commits: true })), 'broken');
  assert.equal(gitTone(git({ state: 'not-a-repo' })), 'neutral');
});

test('a folder that cannot be read says which and why', () => {
  const lost = (over: Partial<GitRemote>) => git({ state: 'no-cwd', cwd: null, cwd_path: '/srv/acme', ...over });
  assert.match(gitLineText(lost({ cwd_error: 'missing' })), /\/srv\/acme/);
  assert.match(gitDetail(lost({ cwd_error: 'denied', cwd_code: 'EACCES' })), /EACCES/);
  assert.equal(gitTone(lost({ cwd_error: 'missing' })), 'attention');
  assert.equal(gitTone(lost({ cwd_error: null })), 'neutral');
});
