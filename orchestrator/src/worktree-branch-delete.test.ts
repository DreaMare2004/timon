/**
 * `deleteBranchGuarded` deletes the tip it proved, never a branch that moved
 * since (`update-ref -d <ref> <tip>`), and never a branch checked out in a
 * working directory, which `update-ref` alone would not refuse.
 */
import './test-home.js';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { deleteBranchGuarded } from './worktree.js';

const repo = join(process.env.TIMON_HOME!, `repo-${randomUUID()}`);
mkdirSync(repo, { recursive: true });
const git = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: 'pipe' }).trim();
git(repo, 'init', '-q', '-b', 'main');
git(repo, 'config', 'user.email', 't@example.com');
git(repo, 'config', 'user.name', 'T');
writeFileSync(join(repo, 'a'), '1');
git(repo, 'add', 'a');
git(repo, 'commit', '-q', '-m', 'one');

const exists = (branch: string): boolean => {
  try { git(repo, 'rev-parse', '--verify', '--quiet', `refs/heads/${branch}`); return true; } catch { return false; }
};

test('a branch whose tip is in a holder is deleted', async () => {
  git(repo, 'branch', 'timon/task/merged', 'main');
  assert.deepEqual(await deleteBranchGuarded(repo, 'timon/task/merged', ['main']), { branch: 'deleted' });
  assert.equal(exists('timon/task/merged'), false);
});

test('a missing branch answers absent', async () => {
  assert.deepEqual(await deleteBranchGuarded(repo, 'timon/task/never', ['main']), { branch: 'absent' });
});

test('a branch with commits no holder has is kept', async () => {
  git(repo, 'branch', 'timon/task/ahead', 'main');
  const wt = join(process.env.TIMON_HOME!, `wt-${randomUUID()}`);
  git(repo, 'worktree', 'add', '-q', wt, 'timon/task/ahead');
  writeFileSync(join(wt, 'b'), '2');
  git(wt, 'add', 'b');
  git(wt, 'commit', '-q', '-m', 'work');
  git(repo, 'worktree', 'remove', wt);
  const out = await deleteBranchGuarded(repo, 'timon/task/ahead', ['main']);
  assert.equal(out.branch, 'kept');
  assert.ok(exists('timon/task/ahead'));
});

test('a branch checked out in a working directory is kept', async () => {
  git(repo, 'branch', 'timon/task/checked', 'main');
  const wt = join(process.env.TIMON_HOME!, `wt-${randomUUID()}`);
  git(repo, 'worktree', 'add', '-q', wt, 'timon/task/checked');
  const out = await deleteBranchGuarded(repo, 'timon/task/checked', ['main']);
  assert.equal(out.branch, 'kept');
  assert.match(out.branch === 'kept' ? out.reason : '', /checked out/);
  assert.ok(exists('timon/task/checked'));
  git(repo, 'worktree', 'remove', wt);
});

test('a branch moved after its proof is kept: git refuses the deletion of another tip', async () => {
  git(repo, 'branch', 'timon/task/moved', 'main');
  const before = git(repo, 'rev-parse', 'timon/task/moved');
  // The last question before the deletion: the branch moves right there.
  const moved = git(repo, 'commit-tree', `${before}^{tree}`, '-p', before, '-m', 'meanwhile');
  const out = await deleteBranchGuarded(repo, 'timon/task/moved', ['main'], () => {
    git(repo, 'update-ref', 'refs/heads/timon/task/moved', moved, before);
    return true;
  });
  assert.equal(out.branch, 'kept');
  assert.equal(git(repo, 'rev-parse', 'timon/task/moved'), moved, 'the commit made meanwhile is still on the branch');
});

test('a branch a task reclaims is kept', async () => {
  git(repo, 'branch', 'timon/task/reopened', 'main');
  const out = await deleteBranchGuarded(repo, 'timon/task/reopened', ['main'], () => false);
  assert.equal(out.branch, 'kept');
  assert.ok(exists('timon/task/reopened'));
});
