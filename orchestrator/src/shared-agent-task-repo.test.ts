/**
 * A role agent shared between projects has no folder of its own (`cwd: null`):
 * the git work of its tasks happens in the project's repository. The worktree
 * routes, the destructive merge check, the landing and the close checks must
 * all find it there, and still refuse when the project has no folder either
 * (issue #697). A deleted agent reads the same way, and disposing of a worktree
 * can last fall back to the repository it is linked to.
 *
 * `npm test -- src/shared-agent-task-repo.test.ts`
 */
import './test-home.js';
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setImmediate as nextTurn, setTimeout as sleep } from 'node:timers/promises';

import { bus } from './bus.js';
import { mergeCloseRefusal, taskRepo } from './code-gate.js';
import { dbApi, type TaskRow } from './db.js';
import { startMergeIntegrityCheck } from './merge-integrity.js';
import { agentConfig, agentDir } from './paths.js';
import { projectLanding } from './task-landing.js';
import { taskRepoCwdOf } from './user-pipeline-step.js';
import { createTaskWorktree, disposeTaskWorktree, WorktreeServiceError } from './worktree-service.js';

const SHARED = 'shared.coder';
const root = realpathSync.native(mkdtempSync(join(tmpdir(), 'timon-shared-agent-')));
after(() => rmSync(root, { recursive: true, force: true }));

function mkAgent(name: string, config: Record<string, unknown>): void {
  mkdirSync(agentDir(name), { recursive: true });
  writeFileSync(agentConfig(name), JSON.stringify(config));
}
mkAgent(SHARED, { role: 'coder', cwd: null, project: null });

function git(repo: string, ...args: string[]): string {
  return execFileSync('git', ['-C', repo, ...args], { stdio: 'pipe', encoding: 'utf8' }).trim();
}

function commitFile(repo: string, name: string): void {
  writeFileSync(join(repo, name), `${name}\n`);
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', `add ${name}`);
}

function mkRepo(): string {
  const repo = join(root, randomUUID());
  mkdirSync(repo);
  git(repo, 'init', '-q', '-b', 'main');
  git(repo, 'config', 'user.name', 'Test');
  git(repo, 'config', 'user.email', 'test@example.invalid');
  commitFile(repo, 'base.txt');
  return repo;
}

/** A project rooted in `cwd`, or registered without a folder. */
function mkProject(cwd: string | null): string {
  const slug = `shared-${randomUUID().slice(0, 8)}`;
  dbApi.upsertProject(slug, cwd ? { cwd } : {});
  assert.equal(dbApi.getProjectRow(slug)?.cwd ?? null, cwd);
  return slug;
}

function mkTask(project: string | null, type: 'code' | 'merge', base?: string, agent = SHARED): TaskRow {
  const id = randomUUID();
  dbApi.createTask(id, 'Shared agent task', agent, { type, project, baseBranch: base });
  return dbApi.getTask(id)!;
}

const noCwd = (err: unknown): boolean =>
  err instanceof WorktreeServiceError && err.code === 'invalid' && err.message === 'agent has no cwd';

test('the agent\'s own folder wins over the project\'s, and an unreadable config is never guessed around', () => {
  const project = mkProject(mkRepo());
  const own = mkRepo();
  mkAgent('own.coder', { role: 'coder', cwd: own });
  assert.equal(taskRepoCwdOf(mkTask(project, 'code', undefined, 'own.coder')), own);

  mkAgent('broken.coder', {});
  const task = mkTask(project, 'code', undefined, 'broken.coder');
  writeFileSync(agentConfig('broken.coder'), '{ not json');
  assert.throws(() => taskRepoCwdOf(task), SyntaxError);
  assert.equal(taskRepo(task), null);
});

test('worktree: created in the project\'s repository, then disposed of', async () => {
  const repo = mkRepo();
  const { id } = mkTask(mkProject(repo), 'code');
  const info = await createTaskWorktree(dbApi.getTask(id)!);
  assert.equal(info.sourceRepo, repo);
  assert.equal(info.base, 'main');
  assert.equal(dbApi.getTask(id)!.worktree_path, info.path);
  assert.equal(git(info.path, 'rev-parse', 'HEAD'), git(repo, 'rev-parse', 'main'));

  dbApi.updateTaskStatus(id, 'DONE');
  assert.deepEqual(await disposeTaskWorktree(dbApi.getTask(id)!), { disposed: true });
  assert.equal(existsSync(info.path), false);
  assert.equal(git(repo, 'branch', '--list', info.branch), '');
});

test('worktree: refused when neither the agent nor the project has a folder', async () => {
  for (const project of [mkProject(null), null]) {
    const { id } = mkTask(project, 'code');
    await assert.rejects(createTaskWorktree(dbApi.getTask(id)!), noCwd);

    // The folder is still on disk: disposing of it needs a repository.
    const folder = join(root, id);
    mkdirSync(folder);
    dbApi.setTaskWorktree(id, folder, `timon/task/${id}`, 'main');
    dbApi.updateTaskStatus(id, 'DONE');
    await assert.rejects(disposeTaskWorktree(dbApi.getTask(id)!), noCwd);
    assert.equal(existsSync(folder), true);
  }
});

/** A DONE task with a worktree in `repo`, whose agent was then deleted. */
async function mkOrphanedTask(project: string | null, repo: string): Promise<{ task: TaskRow; path: string; branch: string }> {
  const agent = `deleted-${randomUUID().slice(0, 8)}`;
  mkAgent(agent, { role: 'coder', cwd: repo });
  const { id } = mkTask(project, 'code', undefined, agent);
  const { path, branch } = await createTaskWorktree(dbApi.getTask(id)!);
  dbApi.updateTaskStatus(id, 'DONE');
  rmSync(agentDir(agent), { recursive: true });
  return { task: dbApi.getTask(id)!, path, branch };
}

test('worktree: a deleted agent\'s is disposed of from its project\'s repository', async () => {
  const repo = mkRepo();
  const { task, path, branch } = await mkOrphanedTask(mkProject(repo), repo);
  assert.equal(taskRepoCwdOf(task), repo);
  assert.deepEqual(await disposeTaskWorktree(task), { disposed: true });
  assert.equal(existsSync(path), false);
  assert.equal(git(repo, 'branch', '--list', branch), '');
});

test('worktree: without any folder to read, a deleted agent\'s is disposed of from the repository it is linked to', async () => {
  for (const project of [mkProject(null), null]) {
    const repo = mkRepo();
    const { task, path, branch } = await mkOrphanedTask(project, repo);
    assert.equal(taskRepoCwdOf(task), null);
    assert.deepEqual(await disposeTaskWorktree(task), { disposed: true });
    assert.equal(existsSync(path), false);
    assert.equal(git(repo, 'branch', '--list', branch), '');
    assert.equal(dbApi.getTask(task.id)!.worktree_path, null);
    assert.equal(existsSync(join(repo, 'base.txt')), true);
  }
});

test('worktree: a deleted agent\'s folder that is not a linked worktree is kept', async () => {
  const outer = mkRepo();
  const folders: Array<[string, (folder: string) => void]> = [
    ['no .git', () => undefined],
    ['a broken .git file', (folder) => writeFileSync(join(folder, '.git'), 'not a gitdir\n')],
    // Git skips an empty .git folder and would answer for the repository around it.
    ['an empty .git folder', (folder) => mkdirSync(join(folder, '.git'))],
  ];
  for (const [label, prepare] of folders) {
    const { id } = mkTask(null, 'code', undefined, 'never.created');
    const folder = join(outer, id);
    mkdirSync(folder);
    prepare(folder);
    dbApi.setTaskWorktree(id, folder, `timon/task/${id}`, 'main');
    dbApi.updateTaskStatus(id, 'DONE');
    await assert.rejects(disposeTaskWorktree(dbApi.getTask(id)!), noCwd, label);
    assert.equal(existsSync(folder), true, label);
    assert.equal(dbApi.getTask(id)!.worktree_path, folder, label);
  }
});

/** A merge on `main` that erases `other.txt`, which its branch never touched. */
function destructiveMerge(repo: string): string {
  git(repo, 'checkout', '-q', '-b', 'feat');
  commitFile(repo, 'feat.txt');
  git(repo, 'checkout', '-q', 'main');
  commitFile(repo, 'other.txt');
  git(repo, 'merge', '-q', '--no-commit', '--no-ff', 'feat');
  git(repo, 'rm', '-q', '-f', 'other.txt');
  git(repo, 'commit', '-q', '-m', 'merge: feat');
  return git(repo, 'rev-parse', 'HEAD');
}

/** Ends the mission of a merge task closed with `sha`. */
function completeMerge(project: string | null, sha: string): string {
  const { id } = mkTask(project, 'merge', 'main');
  const missionId = randomUUID();
  dbApi.createMission(missionId, SHARED, 'merge');
  dbApi.setMissionLineage(missionId, { taskId: id }); // as the dispatcher does
  dbApi.assignTaskMission(id, missionId);
  dbApi.setTaskMergedSha(id, sha);
  dbApi.updateTaskStatus(id, 'DONE');
  assert.equal(dbApi.getTask(id)!.status, 'DONE');
  bus.publish({ kind: 'mission_complete', missionId, status: 'completed', exitCode: 0 });
  return id;
}

test('merge integrity: a destructive merge is found in the project\'s repository', async () => {
  const stop = startMergeIntegrityCheck();
  try {
    const repo = mkRepo();
    const sha = destructiveMerge(repo);
    const id = completeMerge(mkProject(repo), sha);
    const end = Date.now() + 10_000;
    while (dbApi.getTask(id)!.status === 'DONE' && Date.now() < end) await sleep(20);
    const task = dbApi.getTask(id)!;
    assert.equal(task.status, 'PENDING');
    assert.equal(task.merged_commit_sha, null);
    assert.match(task.description ?? '', /other\.txt/);

    // Without any folder there is nothing to inspect: the task is left alone.
    const unknown = completeMerge(mkProject(null), sha);
    await nextTurn();
    assert.equal(dbApi.getTask(unknown)!.status, 'DONE');
    assert.equal(dbApi.getTask(unknown)!.merged_commit_sha, sha);
  } finally {
    stop();
  }
});

test('landing: a job\'s branch and its planned pull request are read under the project\'s folder', () => {
  const repo = mkRepo();
  const project = mkProject(repo);
  dbApi.recordIntegration({ repo, branch: 'feat/job', remote: '', target: 'main', mode: 'branch', project });
  assert.deepEqual(projectLanding(mkTask(project, 'code', 'feat/job')), {
    kind: 'integration', mode: 'branch', baseRef: 'refs/heads/main', branch: 'feat/job',
  });

  // Recorded by another project on the same repository: only the folder finds it.
  dbApi.setJobPullRequestPlan({
    project: mkProject(repo), branch: 'feat/planned', repo, series_id: null,
    base_ref: 'origin/main', forced: 1, github_steps: '[]',
  });
  assert.deepEqual(projectLanding(mkTask(project, 'code', 'feat/planned')), {
    kind: 'integration', mode: 'pr', baseRef: 'origin/main', branch: 'feat/planned',
  });

  const folderless = mkProject(null);
  for (const base of ['feat/job', 'feat/planned']) {
    assert.deepEqual(projectLanding(mkTask(folderless, 'code', base)), { kind: 'local' });
  }
});

test('close checks: without a worktree, git is asked in the project\'s repository', () => {
  const repo = mkRepo();
  const project = mkProject(repo);
  const task = mkTask(project, 'merge', 'main');
  assert.equal(taskRepo(task), repo);
  assert.equal(taskRepo({ ...task, worktree_path: join(root, 'gone') }), repo);

  // The merge guard can now tell that a sha never reached the base.
  git(repo, 'checkout', '-q', '-b', 'feat');
  commitFile(repo, 'feat.txt');
  assert.match(mergeCloseRefusal(task, git(repo, 'rev-parse', 'feat')) ?? '', /main/);

  assert.equal(taskRepo(mkTask(mkProject(null), 'merge', 'main')), null);
  assert.equal(taskRepo(mkTask(null, 'merge', 'main')), null);
});
