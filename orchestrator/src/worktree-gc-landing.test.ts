/**
 * A chain merged into an integration branch is integrated, not landed, but its
 * task branch and worktree serve no more: the integration branch holds the
 * work. The GC releases them once the whole chain is DONE with a merge sha,
 * whatever the integration's state (TODO #1225, `docs/KANBAN-PR-PIPELINE.md`
 * §2.7). The integration branch itself is never touched here.
 */
import './test-home.js';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { db, dbApi } from './db.js';
import { agentConfig, agentDir } from './paths.js';
import { setSetting } from './settings.js';
import { createWorktree } from './worktree.js';
import { reconcileStaleWorktrees } from './worktree-gc.js';

const repo = join(process.env.TIMON_HOME!, `repo-${randomUUID()}`);
mkdirSync(repo, { recursive: true });
const git = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
git(repo, 'init', '-q', '-b', 'main');
git(repo, 'config', 'user.email', 't@example.com');
git(repo, 'config', 'user.name', 'T');
writeFileSync(join(repo, 'a'), '1');
git(repo, 'add', 'a');
git(repo, 'commit', '-q', '-m', 'one');

const agent = `gc-landing-${randomUUID().slice(0, 8)}`;
mkdirSync(agentDir(agent), { recursive: true });
writeFileSync(agentConfig(agent), JSON.stringify({ cwd: repo }));

const LONG_AGO = Date.now() - 24 * 3600_000;

const branchExists = (branch: string): boolean => {
  try { git(repo, 'rev-parse', '--verify', branch); return true; } catch { return false; }
};

/** A DONE task whose branch was merged into `base`, as a merger leaves it. */
async function mergedTask(base: string, mode: string | null): Promise<{ id: string; branch: string; path: string }> {
  const id = randomUUID();
  dbApi.createTask(id, 'feature', agent, { type: 'code', baseBranch: base, integrationMode: mode, baseRef: mode ? 'origin/main' : null });
  const info = await createWorktree(id, repo, base);
  dbApi.setTaskWorktree(id, info.path, info.branch, info.base);
  writeFileSync(join(info.path, `f-${id}`), '2');
  git(info.path, 'add', '.');
  git(info.path, 'commit', '-q', '-m', 'work');
  const tip = git(repo, 'rev-parse', info.branch);
  // Advance the base by reference: it is checked out nowhere.
  git(repo, 'update-ref', `refs/heads/${base}`, tip);
  db.prepare(`UPDATE tasks SET status = 'DONE', merged_commit_sha = ?, updated_at = ? WHERE id = ?`)
    .run(tip, LONG_AGO, id);
  return { id, branch: info.branch, path: info.path };
}

test('a task integrated into a branch that has not landed loses its worktree and branch, the branch stays', async () => {
  git(repo, 'branch', 'feat/landing-guard', 'main');
  dbApi.recordIntegration({ repo, branch: 'feat/landing-guard', remote: 'origin', target: 'main', mode: 'pr' });
  const t = await mergedTask('feat/landing-guard', 'pr');

  await reconcileStaleWorktrees();
  assert.equal(existsSync(t.path), false, 'folder removed, residual folder included');
  assert.equal(branchExists(t.branch), false, 'task branch deleted');
  assert.equal(dbApi.getTask(t.id)?.worktree_path, null);
  assert.ok(branchExists('feat/landing-guard'), 'the integration branch itself is never touched');
});

test('a closed pull request releases the task branches too: the integration branch keeps the work', async () => {
  git(repo, 'branch', 'feat/landing-closed', 'main');
  const row = dbApi.recordIntegration({ repo, branch: 'feat/landing-closed', remote: 'origin', target: 'main', mode: 'pr' });
  db.prepare(`UPDATE integrations SET state = 'closed' WHERE id = ?`).run(row.id);
  const t = await mergedTask('feat/landing-closed', 'pr');

  await reconcileStaleWorktrees();
  assert.equal(branchExists(t.branch), false);
  assert.ok(branchExists('feat/landing-closed'));
});

test('a detached branch integrated into a branch that has not landed is deleted', async () => {
  git(repo, 'branch', 'feat/landing-detached', 'main');
  dbApi.recordIntegration({ repo, branch: 'feat/landing-detached', remote: 'origin', target: 'main', mode: 'pr' });
  const t = await mergedTask('feat/landing-detached', 'pr');
  git(repo, 'worktree', 'remove', '--force', t.path);
  dbApi.detachTaskWorktree(t.id);
  db.prepare('UPDATE tasks SET updated_at = ? WHERE id = ?').run(LONG_AGO, t.id);

  await reconcileStaleWorktrees();
  assert.equal(branchExists(t.branch), false);
  assert.equal(dbApi.getTask(t.id)?.branch_name, null, 'the task forgets it');
});

test('a local chain is unchanged: disposed as soon as it is merged', async () => {
  git(repo, 'branch', 'dev', 'main');
  const t = await mergedTask('dev', null);
  await reconcileStaleWorktrees();
  assert.equal(existsSync(t.path), false);
  assert.equal(branchExists(t.branch), false);
});

test("an integration branch deleted since: the remote's target holds the work", async () => {
  git(repo, 'branch', 'feat/landed-on-forge', 'main');
  dbApi.recordIntegration({ repo, branch: 'feat/landed-on-forge', remote: 'origin', target: 'main', mode: 'pr' });
  const t = await mergedTask('feat/landed-on-forge', 'pr');
  const tip = git(repo, 'rev-parse', 'feat/landed-on-forge');
  // A person deleted the local integration branch, and the merge sha is forgotten.
  git(repo, 'branch', '-D', 'feat/landed-on-forge');
  db.prepare('UPDATE tasks SET merged_commit_sha = ? WHERE id = ?').run(git(repo, 'rev-parse', 'main'), t.id);

  await reconcileStaleWorktrees();
  assert.ok(existsSync(t.path), 'nothing holds the work: kept');

  // The pull request merged on the forge, then fetched: origin/main holds the work.
  git(repo, 'update-ref', 'refs/remotes/origin/main', tip);
  await reconcileStaleWorktrees();
  assert.equal(existsSync(t.path), false);
  assert.equal(branchExists(t.branch), false);
  assert.equal(dbApi.getTask(t.id)?.worktree_path, null);
});

test('the release refuses a dirty worktree, a commit made after the merge, a chain without a merge sha or still running', async () => {
  git(repo, 'branch', 'feat/landed-guards', 'main');
  dbApi.recordIntegration({ repo, branch: 'feat/landed-guards', remote: 'origin', target: 'main', mode: 'pr' });
  const dirty = await mergedTask('feat/landed-guards', 'pr');
  const late = await mergedTask('feat/landed-guards', 'pr');
  const noSha = await mergedTask('feat/landed-guards', 'pr');
  const running = await mergedTask('feat/landed-guards', 'pr');

  writeFileSync(join(dirty.path, 'untracked'), 'x');
  writeFileSync(join(late.path, 'later'), 'x');
  git(late.path, 'add', '.');
  git(late.path, 'commit', '-q', '-m', 'after the merge');
  db.prepare('UPDATE tasks SET merged_commit_sha = NULL WHERE id = ?').run(noSha.id);
  // A review of the chain still running: the whole chain must be DONE.
  dbApi.createTask(randomUUID(), 'review', agent, { type: 'review', deps: [running.id] });

  await reconcileStaleWorktrees();
  for (const t of [dirty, late, noSha, running]) {
    assert.ok(existsSync(t.path), `${t.id} kept`);
    assert.ok(branchExists(t.branch), `${t.id} branch kept`);
    assert.equal(dbApi.getTask(t.id)?.worktree_path, t.path);
  }
});

test("the remote's target as a holder is a setting", async () => {
  git(repo, 'branch', 'feat/landed-off', 'main');
  dbApi.recordIntegration({ repo, branch: 'feat/landed-off', remote: 'origin', target: 'main', mode: 'pr' });
  const t = await mergedTask('feat/landed-off', 'pr');
  git(repo, 'update-ref', 'refs/remotes/origin/main', git(repo, 'rev-parse', 'feat/landed-off'));
  git(repo, 'branch', '-D', 'feat/landed-off');
  db.prepare('UPDATE tasks SET merged_commit_sha = ? WHERE id = ?').run(git(repo, 'rev-parse', 'main'), t.id);
  setSetting('TIMON_WORKTREE_GC_REMOTE_TARGET', 'false');
  try {
    await reconcileStaleWorktrees();
    assert.ok(existsSync(t.path));
  } finally {
    setSetting('TIMON_WORKTREE_GC_REMOTE_TARGET', null);
  }
});
