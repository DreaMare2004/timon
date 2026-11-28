/**
 * A job's branch whose pull request Timon never recorded (a person opened and
 * merged it on the forge): the poller learns the merge from git alone, once
 * the job is finished, and lands it like any other (TODO #1225). A branch
 * with nothing of its own, a job still running or work missing from the
 * target concludes nothing.
 *
 * Real throwaway repositories: a bare one plays the forge's git side, a
 * second clone plays the merge button. Nothing reaches GitHub.
 */
import './test-home.js';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { db, dbApi } from './db.js';
import type { ForgeStateReader, GitTransport } from './host/forge.js';
import { BRANCH_LANDING_WINDOW_MS, pollOpenIntegrations, type PollerDeps } from './integration-poller.js';
import { updateProjectIntegration } from './project-integration.js';
import { notifyIntegrationOutcome } from './wake.js';
await import('../tests/helpers/claude-provider.js');

const root = realpathSync(mkdtempSync(join(tmpdir(), 'timon-branch-poller-')));
after(() => rmSync(root, { recursive: true, force: true }));

function git(cwd: string, ...args: string[]): string {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
}

function identity(repo: string): void {
  git(repo, 'config', 'user.name', 'Acme Bot');
  git(repo, 'config', 'user.email', 'bot@acme.test');
  git(repo, 'config', 'commit.gpgsign', 'false');
}

function commit(cwd: string, file: string, message: string): string {
  writeFileSync(join(cwd, file), `${message}\n`);
  git(cwd, 'add', file);
  git(cwd, 'commit', '-q', '-m', message);
  return git(cwd, 'rev-parse', 'HEAD');
}

type Job = { repo: string; forgeSide: string; branch: string; id: string; head: string; todo: number; merge: string };

let counter = 0;
const remotes = new Map<string, string>();

/**
 * A finished job on `feat/hand-<n>`, pushed by a person who opened its pull
 * request on the forge: the row stays 'branch', no pull request recorded.
 * `empty`: the branch never moved from the commit it was cut from.
 */
function handJob(opts: { empty?: boolean } = {}): Job {
  counter += 1;
  const remote = join(root, `remote-${counter}.git`);
  execFileSync('git', ['init', '-q', '--bare', '-b', 'main', remote]);
  const repo = join(root, `repo-${counter}`);
  execFileSync('git', ['init', '-q', '-b', 'main', repo]);
  identity(repo);
  git(repo, 'remote', 'add', 'origin', remote);
  remotes.set(repo, remote);
  const base = commit(repo, 'a.txt', 'chore: start');
  git(repo, 'push', '-q', 'origin', 'main');
  const branch = `feat/hand-${counter}`;
  git(repo, 'checkout', '-q', '-b', branch);
  const head = opts.empty ? base : commit(repo, 'b.txt', 'feat(b): add b');
  git(repo, 'push', '-q', 'origin', branch);
  git(repo, 'checkout', '-q', 'main');

  const forgeSide = join(root, `forge-${counter}`);
  execFileSync('git', ['clone', '-q', remote, forgeSide]);
  identity(forgeSide);

  const slug = `hand-${counter}`;
  dbApi.upsertProject(slug, { cwd: repo });
  updateProjectIntegration(slug, { mode: 'pr', account: 'ai-bot', remote_url: 'git@github.com:acme/app.git' });

  const todo = dbApi.insertProjectTodo({ text: `idea ${randomUUID()}`, ownerUserId: 'user-ada' }).id;
  const merge = randomUUID();
  dbApi.createTask(merge, `merge ${counter}`, 'acme.merger', {
    type: 'merge', project: slug, baseBranch: branch, integrationMode: 'pr', baseRef: 'origin/main',
  });
  dbApi.setTaskTodoId(merge, todo);
  dbApi.setTaskMergedSha(merge, head);
  dbApi.updateTaskStatus(merge, 'DONE', { doneComment: `merged ${head}` });

  const row = dbApi.recordIntegration({ repo, branch, remote: 'origin', target: 'main', mode: 'pr', project: slug, baseSha: base });
  return { repo, forgeSide, branch, id: row.id, head, todo, merge };
}

function mergeOnForge(job: Job): string {
  git(job.forgeSide, 'fetch', '-q', 'origin');
  git(job.forgeSide, 'checkout', '-q', 'main');
  git(job.forgeSide, 'merge', '-q', '--no-ff', '-m', 'Merge pull request from feat', `origin/${job.branch}`);
  git(job.forgeSide, 'push', '-q', 'origin', 'main');
  return git(job.forgeSide, 'rev-parse', 'HEAD');
}

let ghCalls = 0;
const forge: ForgeStateReader = {
  async pullRequest() {
    ghCalls += 1;
    return { ok: true, state: 'open', mergeSha: null };
  },
};

let fetches = 0;
const localTransport = (repo: string): GitTransport => ({
  remoteBranchSha: async () => ({ ok: false, reason: 'not used by the poller' }),
  fetchBranch: async (_url, branch, into) => {
    fetches += 1;
    try {
      git(repo, 'fetch', '-q', '--no-tags', '--', remotes.get(repo)!, `refs/heads/${branch}:${into}`);
      return { ok: true };
    } catch (err) {
      return { ok: false, code: 'failed', reason: (err as Error).message };
    }
  },
  pushBranch: async () => { throw new Error('the poller never pushes'); },
});

const notices: Array<{ id: string; outcome: string }> = [];
const deps: PollerDeps = {
  transport: localTransport,
  forge: () => forge,
  notify: (id, outcome, lines) => {
    const sent = notifyIntegrationOutcome(id, outcome, lines, () => {});
    if (sent) notices.push({ id, outcome });
    return sent;
  },
};

/** Takes a row out of the next passes, whatever it is. */
function retire(job: Job): void {
  db.prepare(`UPDATE integrations SET state = 'closed', notified_state = 'closed' WHERE id = ?`).run(job.id);
}

test('a pull request merged on the forge, never recorded, lands the job from git alone', async () => {
  const job = handJob();
  const mergeCommit = mergeOnForge(job);

  const results = await pollOpenIntegrations(deps);
  assert.equal(results.get(job.id), 'merged');
  assert.equal(ghCalls, 0, 'no pull request to ask about');
  const row = dbApi.getIntegrationById(job.id)!;
  assert.equal(row.state, 'merged');
  assert.equal(row.merge_sha, mergeCommit);
  assert.ok(row.landed_at, 'the landing was replayed');
  assert.equal(dbApi.getProjectTodo(job.todo)?.status, 'done', 'its idea closes');
  assert.deepEqual(notices.filter((n) => n.id === job.id), [{ id: job.id, outcome: 'merged' }]);

  const again = await pollOpenIntegrations(deps);
  assert.equal(again.has(job.id), false, 'a merged row is not watched any more');
  assert.equal(notices.filter((n) => n.id === job.id).length, 1);
});

test('a branch not merged yet stays a branch', async () => {
  const job = handJob();
  assert.equal((await pollOpenIntegrations(deps)).get(job.id), 'open');
  assert.equal(dbApi.getIntegrationById(job.id)?.state, 'branch');
  assert.equal(dbApi.getProjectTodo(job.todo)?.status, 'open');
  retire(job);
});

test('a branch still on the commit it was cut from proves nothing', async () => {
  const job = handJob({ empty: true });
  assert.equal((await pollOpenIntegrations(deps)).get(job.id), 'open');
  assert.equal(dbApi.getIntegrationById(job.id)?.state, 'branch');
  retire(job);
});

test('a job with a task still open is not looked at, not even fetched', async () => {
  const job = handJob();
  mergeOnForge(job);
  const open = randomUUID();
  dbApi.createTask(open, 'second volet', 'acme.coder', {
    type: 'code', project: `hand-${counter}`, baseBranch: job.branch, integrationMode: 'pr', baseRef: 'origin/main',
  });
  fetches = 0;
  const results = await pollOpenIntegrations(deps);
  assert.equal(results.has(job.id), false);
  assert.equal(fetches, 0, 'nothing reached the network');
  assert.equal(dbApi.getIntegrationById(job.id)?.state, 'branch');

  dbApi.updateTaskStatus(open, 'DONE', { doneComment: 'done' });
  assert.equal((await pollOpenIntegrations(deps)).get(job.id), 'merged', 'lands once the job is finished');
});

test('a local commit the target does not hold keeps the row a branch', async () => {
  const job = handJob();
  mergeOnForge(job);
  git(job.repo, 'checkout', '-q', job.branch);
  commit(job.repo, 'c.txt', 'feat(c): after the merge');
  git(job.repo, 'checkout', '-q', 'main');
  assert.equal((await pollOpenIntegrations(deps)).get(job.id), 'open');
  assert.equal(dbApi.getIntegrationById(job.id)?.state, 'branch');
  retire(job);
});

test('a job finished long ago is left to mark-merged', async () => {
  const job = handJob();
  mergeOnForge(job);
  db.prepare('UPDATE tasks SET updated_at = ? WHERE id = ?').run(Date.now() - BRANCH_LANDING_WINDOW_MS - 60_000, job.merge);
  assert.equal((await pollOpenIntegrations(deps)).has(job.id), false);
  assert.equal(dbApi.getIntegrationById(job.id)?.state, 'branch');
  retire(job);
});
