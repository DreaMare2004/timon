/**
 * A role agent shared between projects has no folder of its own (`cwd: null`):
 * its tasks' worktrees and branches live in the project's repository. The GC
 * must find them there, under the same guards as any other task. The same goes
 * for a deleted agent. When neither names a folder, a worktree still on disk
 * says which repository it belongs to; a detached branch has nothing left to
 * say it and is left alone (issue #700).
 *
 * `npm test -- src/worktree-gc-shared-agent.test.ts`
 */
import './test-home.js';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { db, dbApi } from './db.js';
import { agentConfig, agentDir } from './paths.js';
import { createWorktree, releaseWorktreeFolder } from './worktree.js';
import { reconcileStaleWorktrees } from './worktree-gc.js';

const git = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();

function mkRepo(): string {
  const path = join(process.env.TIMON_HOME!, `repo-${randomUUID()}`);
  mkdirSync(path, { recursive: true });
  git(path, 'init', '-q', '-b', 'main');
  git(path, 'config', 'user.email', 't@example.com');
  git(path, 'config', 'user.name', 'T');
  // The machine's global hooks would run on every fixture commit and overrun the file's time limit.
  git(path, 'config', 'core.hooksPath', join(path, '.git', 'no-hooks'));
  writeFileSync(join(path, 'a'), '1');
  git(path, 'add', 'a');
  git(path, 'commit', '-q', '-m', 'one');
  return path;
}

function mkAgent(cwd: string | null): string {
  const name = `gc-shared-${randomUUID().slice(0, 8)}`;
  mkdirSync(agentDir(name), { recursive: true });
  writeFileSync(agentConfig(name), JSON.stringify({ role: 'coder', cwd, project: null }));
  return name;
}

/** A project rooted in `cwd`, or registered without a folder. */
function mkProject(cwd: string | null): string {
  const slug = `gc-project-${randomUUID().slice(0, 8)}`;
  dbApi.upsertProject(slug, cwd ? { cwd } : {});
  assert.equal(dbApi.getProjectRow(slug)?.cwd ?? null, cwd);
  return slug;
}

const repo = mkRepo();
const project = mkProject(repo);
const shared = mkAgent(null);

const LONG_AGO = Date.now() - 24 * 3600_000;

const branchExists = (branch: string): boolean => {
  try { git(repo, 'rev-parse', '--verify', `refs/heads/${branch}`); return true; } catch { return false; }
};

type Made = { id: string; path: string; branch: string; commit: string };

/** A DONE task whose worktree in `repo` holds one commit, merged into `main` or not. */
async function doneTask(opts: { agent?: string; project?: string | null; merged?: boolean; detached?: boolean } = {}): Promise<Made> {
  const id = randomUUID();
  dbApi.createTask(id, 'feature', opts.agent ?? shared, { type: 'code', project: opts.project === undefined ? project : opts.project });
  const info = await createWorktree(id, repo, 'main');
  dbApi.setTaskWorktree(id, info.path, info.branch, info.base);
  writeFileSync(join(info.path, `f-${id}`), '2');
  git(info.path, 'add', '.');
  git(info.path, 'commit', '-q', '-m', 'work');
  const commit = git(repo, 'rev-parse', info.branch);
  if (opts.merged !== false) git(repo, 'merge', '-q', '--no-ff', '-m', 'merge', info.branch);
  if (opts.detached) {
    await releaseWorktreeFolder(info.path);
    dbApi.detachTaskWorktree(id);
  }
  db.prepare(`UPDATE tasks SET status = 'DONE', merged_commit_sha = ?, updated_at = ? WHERE id = ?`)
    .run(opts.merged !== false ? git(repo, 'rev-parse', 'HEAD') : null, LONG_AGO, id);
  return { id, path: info.path, branch: info.branch, commit };
}

function assertReleased(t: Made): void {
  assert.equal(existsSync(t.path), false, 'worktree removed');
  assert.equal(branchExists(t.branch), false, 'task branch deleted');
  assert.equal(dbApi.getTask(t.id)?.worktree_path, null);
  assert.equal(dbApi.getTask(t.id)?.branch_name, null, 'no longer a candidate at the next pass');
}

function assertKept(t: Made, detached = false): void {
  assert.equal(existsSync(t.path), !detached);
  assert.equal(git(repo, 'rev-parse', t.branch), t.commit, 'the branch still holds the commit');
  assert.equal(dbApi.getTask(t.id)?.worktree_path, detached ? null : t.path);
  assert.equal(dbApi.getTask(t.id)?.branch_name, t.branch);
}

test("a merged task of a shared agent: its worktree and branch are removed from the project's repository", async () => {
  const t = await doneTask();
  await reconcileStaleWorktrees();
  assertReleased(t);
});

test("a merged detached branch of a shared agent is deleted from the project's repository", async () => {
  const t = await doneTask({ detached: true });
  assert.ok(branchExists(t.branch));
  await reconcileStaleWorktrees();
  assertReleased(t);
});

test("an agent whose own folder is gone: the project's repository is used", async () => {
  const t = await doneTask({ agent: mkAgent(join(process.env.TIMON_HOME!, 'gone')) });
  await reconcileStaleWorktrees();
  assertReleased(t);
});

test("the agent's own folder wins over the project's", async () => {
  const t = await doneTask({ agent: mkAgent(repo), project: mkProject(mkRepo()) });
  await reconcileStaleWorktrees();
  assertReleased(t);
});

/** An agent whose whole folder was deleted after its task. */
function mkDeletedAgent(): string {
  const name = mkAgent(repo);
  rmSync(agentDir(name), { recursive: true });
  assert.equal(existsSync(agentConfig(name)), false);
  return name;
}

test('neither the agent nor the project has an existing folder: the worktree names its repository, a detached branch is kept', async () => {
  const attached: Made[] = [];
  const detached: Made[] = [];
  for (const slug of [null, mkProject(null), mkProject(join(process.env.TIMON_HOME!, 'gone-project'))]) {
    attached.push(await doneTask({ project: slug }));
    detached.push(await doneTask({ project: slug, detached: true }));
  }
  await reconcileStaleWorktrees();
  for (const t of attached) assertReleased(t);
  for (const t of detached) assertKept(t, true);
});

test("a deleted agent: the project's repository is used, attached or detached", async () => {
  const agent = mkDeletedAgent();
  const attached = await doneTask({ agent });
  const detached = await doneTask({ agent, detached: true });
  await reconcileStaleWorktrees();
  assertReleased(attached);
  assertReleased(detached);
});

test('a deleted agent and no project folder: only a merged, clean worktree is removed', async () => {
  const agent = mkDeletedAgent();
  const noProject = await doneTask({ agent, project: null });
  const noFolder = await doneTask({ agent, project: mkProject(null) });
  const detached = await doneTask({ agent, project: null, detached: true });
  const unmerged = await doneTask({ agent, project: null, merged: false });
  const dirty = await doneTask({ agent, project: null });
  writeFileSync(join(dirty.path, 'draft'), 'not committed');
  await reconcileStaleWorktrees();
  assertReleased(noProject);
  assertReleased(noFolder);
  assertKept(detached, true);
  assertKept(unmerged);
  assertKept(dirty);
  assert.ok(existsSync(join(dirty.path, 'draft')));
});

test('a deleted agent and no project folder: a folder that is not a worktree is left as it was', async () => {
  const agent = mkDeletedAgent();
  const commit = git(repo, 'rev-parse', 'main');
  // The second one sits inside a repository: git alone would answer with that repository.
  const plain = [process.env.TIMON_HOME!, repo].map((parent): Made => {
    const id = randomUUID();
    const path = join(parent, `plain-${id}`);
    const branch = `timon/task/${id}`;
    // A generated cache: an attempted removal would delete it first.
    mkdirSync(join(path, '__pycache__'), { recursive: true });
    writeFileSync(join(path, '__pycache__', 'cache'), 'x');
    git(repo, 'branch', branch, 'main');
    dbApi.createTask(id, 'feature', agent, { type: 'code', project: null });
    dbApi.setTaskWorktree(id, path, branch, 'main');
    db.prepare(`UPDATE tasks SET status = 'DONE', merged_commit_sha = ?, updated_at = ? WHERE id = ?`).run(commit, LONG_AGO, id);
    return { id, path, branch, commit };
  });
  await reconcileStaleWorktrees();
  for (const t of plain) {
    assertKept(t);
    assert.ok(existsSync(join(t.path, '__pycache__', 'cache')));
  }
});

test('unmerged work of a shared agent is kept, attached or detached', async () => {
  const attached = await doneTask({ merged: false });
  const detached = await doneTask({ merged: false, detached: true });
  await reconcileStaleWorktrees();
  assertKept(attached);
  assertKept(detached, true);
});

test('a task of a shared agent that is not DONE is never touched, even merged', async () => {
  const attached = await doneTask();
  const detached = await doneTask({ detached: true });
  for (const status of ['IN_PROGRESS', 'PENDING', 'BLOCKED']) {
    for (const t of [attached, detached]) db.prepare('UPDATE tasks SET status = ? WHERE id = ?').run(status, t.id);
    await reconcileStaleWorktrees();
    assertKept(attached);
    assertKept(detached, true);
  }
});

test("an unreadable agent config: the project's repository is not guessed, the worktree's own is read, and the pass goes on", async () => {
  const broken = mkAgent(null);
  // The project names another repository: only the worktree can tell the right one.
  const elsewhere = await doneTask({ agent: broken, project: mkProject(mkRepo()) });
  const kept = await doneTask({ agent: broken, detached: true });
  const next = await doneTask();
  writeFileSync(agentConfig(broken), '{ not json');
  await reconcileStaleWorktrees();
  assertReleased(elsewhere);
  assertKept(kept, true);
  assertReleased(next);
});
