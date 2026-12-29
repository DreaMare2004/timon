import './test-home.js';
/**
 * `timon pr open` on a job whose pull request is already open: the commits its
 * branch gained since are pushed forward to it, never forced; with nothing new,
 * or a history that diverged, it refuses and nothing moves. Called through the
 * real routes, so that who may push is checked on the same path.
 *
 * A real throwaway repository for what git answers locally; the forge and the
 * network side of git are stand-ins: nothing here reaches GitHub. Every shape
 * of the branch is committed once, in a template: a test only moves a ref.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { cpSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, beforeEach, test } from 'node:test';
import express from 'express';
import { dbApi, type IntegrationRow } from './db.js';
import { claimIntegrationBusy, type PrCheck, type PrOpenDeps } from './pr-open.js';
import { updateProjectIntegration } from './project-integration.js';
import '../tests/helpers/board.js';
import { registerPrRoutes } from '../../plugins/kanban/src/pr-routes.js';

const root = realpathSync(mkdtempSync(join(tmpdir(), 'timon-pr-open-update-')));
after(() => rmSync(root, { recursive: true, force: true }));

const REMOTE_URL = 'git@github.com:acme/app.git';
const PR = { number: 12, url: 'https://github.com/acme/app/pull/12' };
const BRANCH = 'feat/topic';

function git(cwd: string, ...args: string[]): string {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: 'pipe' }).trim();
}

const template = join(root, 'template');
git(root, 'init', '-q', '-b', 'main', template);
git(template, 'config', 'user.name', 'Acme Bot');
git(template, 'config', 'user.email', 'bot@acme.test');
git(template, 'config', 'commit.gpgsign', 'false');

function commit(file: string, message: string, ...as: string[]): string {
  writeFileSync(join(template, file), `${message}\n`);
  git(template, 'add', file);
  git(template, ...as, 'commit', '-q', '-m', message);
  return git(template, 'rev-parse', 'HEAD');
}

commit('a.txt', 'chore: start');
git(template, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
git(template, 'remote', 'add', 'origin', REMOTE_URL);
git(template, 'checkout', '-q', '-b', BRANCH);
/** Where the pull request was opened. */
const OPENED = commit('x.txt', 'feat(x): add x');
/** One commit of the job past it. */
const AHEAD = commit('y.txt', 'fix(x): address the review');
/** One commit past it that only the forge has, by someone else. */
git(template, 'checkout', '-q', '--detach', OPENED);
const ON_FORGE = commit('z.txt', 'fix(x): suggestion', '-c', 'user.name=Someone', '-c', 'user.email=someone@else.test');
/** The branch rewritten since the opening. */
git(template, 'checkout', '-q', '--detach', 'main');
const REWRITTEN = commit('x.txt', 'feat(x): add x again');
git(template, 'checkout', '-q', 'main');

const calls = { login: 0, push: [] as string[], created: 0, opened: 0 };
let remoteSha: string = OPENED;
let pushAnswer: { ok: true } | { ok: false; reason: string } = { ok: true };
beforeEach(() => {
  Object.assign(calls, { login: 0, push: [], created: 0, opened: 0 });
  remoteSha = OPENED;
  pushAnswer = { ok: true };
});

const deps: PrOpenDeps = {
  forge: () => ({
    async login() { calls.login += 1; return { ok: true, login: 'ai-bot' }; },
    async createPullRequest() { calls.created += 1; return { ok: true, pr: PR, existing: false }; },
  }),
  transport: () => ({
    async remoteBranchSha() { return { ok: true, sha: remoteSha }; },
    async fetchBranch() { return { ok: true }; },
    async pushBranch(url, branch) { if (pushAnswer.ok) calls.push.push(`${url} ${branch}`); return pushAnswer; },
  }),
  publicTree: async () => ({ ran: false }),
  agentCwd: () => null,
  notifyOpened: () => { calls.opened += 1; },
};

const app = express();
app.use(express.json());
// Stand-in for the daemon's auth middleware.
app.use((req, _res, next) => {
  const who = req.header('x-test-who');
  if (who === 'manager') req.auth = { kind: 'api-token', user: null, isSuperadmin: false, permissions: ['projects:manage'] };
  else if (who === 'writer') req.auth = { kind: 'api-token', user: null, isSuperadmin: false, permissions: ['kanban:write', 'projects:read'] };
  next();
});
registerPrRoutes(app, deps);
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
after(() => server.close());
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

type Job = { repo: string; slug: string; taskId: string; seriesId: string; row: () => IntegrationRow };
let counter = 0;

/** A job whose code is done and whose pull request is open on `OPENED`; its
 *  local branch now ends on `tip`. */
function openJob(tip: string): Job {
  counter += 1;
  const repo = join(root, `repo-${counter}`);
  cpSync(template, repo, { recursive: true });
  git(repo, 'update-ref', `refs/heads/${BRANCH}`, tip);
  const slug = `acme-${counter}`;
  dbApi.upsertProject(slug, { cwd: repo });
  updateProjectIntegration(slug, { mode: 'pr', account: 'ai-bot', remote_url: REMOTE_URL });
  const taskId = randomUUID();
  const seriesId = randomUUID();
  dbApi.createTask(taskId, 'Add x', 'acme.coder', {
    type: 'code', project: slug, baseBranch: BRANCH, integrationMode: 'pr', baseRef: 'origin/main', seriesId,
  });
  dbApi.updateTaskStatus(taskId, 'DONE', { doneComment: 'merged' });
  const { id } = dbApi.recordIntegration({ repo, branch: BRANCH, remote: 'origin', target: 'main', mode: 'pr', project: slug, seriesId });
  assert.equal(dbApi.markIntegrationOpen(id, { ...PR, headSha: OPENED, project: slug }), true);
  return { repo, slug, taskId, seriesId, row: () => dbApi.getIntegrationById(id)! };
}

type Answer = Record<string, unknown> & { code?: string; error?: string; checks?: PrCheck[] };

async function prOpen(target: 'tasks' | 'series', id: string, who: 'anonymous' | 'writer' | 'manager' = 'manager'): Promise<{ status: number; json: Answer }> {
  const res = await fetch(`${base}/api/${target}/${id}/pull-request`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', connection: 'close', ...(who === 'anonymous' ? {} : { 'x-test-who': who }) },
    body: JSON.stringify({ title: 'Add x to the app', body: 'Adds x, because y needed it.' }),
  });
  return { status: res.status, json: await res.json() as Answer };
}

/** Nothing reached the remote and the pull request is recorded as it was. */
function assertUntouched(job: Job): void {
  assert.deepEqual(calls.push, []);
  assert.equal(calls.created, 0);
  assert.equal(job.row().state, 'open');
  assert.equal(job.row().head_sha, OPENED);
}

for (const target of ['tasks', 'series'] as const) {
  test(`branch ahead of its open pull request, named by its ${target}: pushed forward, no second pull request`, async () => {
    const job = openJob(AHEAD);
    const { status, json } = await prOpen(target, target === 'tasks' ? job.taskId : job.seriesId);
    assert.equal(status, 200, JSON.stringify(json));
    assert.equal(json.updated, true);
    assert.equal(json.existing, true);
    assert.deepEqual(json.pr, PR);
    assert.equal(json.repository, 'acme/app');
    assert.equal(json.head_sha, AHEAD);
    assert.ok(json.checks?.some((c) => c.name === 'commit_identity' && c.ok), 'the opening\'s checks ran');
    assert.deepEqual(calls.push, [`${REMOTE_URL} ${BRANCH}`]);
    assert.equal(calls.created, 0);
    assert.equal(calls.opened, 0, 'the opening is not told again');
    assert.equal(job.row().state, 'open');
    assert.equal(job.row().head_sha, AHEAD);
  });
}

test('anonymous 401, without projects:manage 403: nothing is read from the forge nor pushed', async () => {
  const job = openJob(AHEAD);
  for (const [target, id] of [['tasks', job.taskId], ['series', job.seriesId]] as const) {
    assert.equal((await prOpen(target, id, 'anonymous')).status, 401, target);
    assert.equal((await prOpen(target, id, 'writer')).status, 403, target);
  }
  assert.equal(calls.login, 0);
  assertUntouched(job);
});

test('branch up to date with its open pull request: refused as already open, nothing pushed', async () => {
  const job = openJob(OPENED);
  const { status, json } = await prOpen('tasks', job.taskId);
  assert.equal(status, 409);
  assert.equal(json.code, 'pr_refused');
  assert.match(JSON.stringify(json), /already open for feat\/topic: https:\/\/github\.com\/acme\/app\/pull\/12; nothing was pushed: it already holds every commit/);
  assert.equal(calls.login, 0);
  assertUntouched(job);
});

test('local branch rewritten since the opening: refused, never forced', async () => {
  const job = openJob(REWRITTEN);
  const { status, json } = await prOpen('tasks', job.taskId);
  assert.equal(status, 409);
  assert.equal(json.code, 'pr_refused');
  assert.match(JSON.stringify(json), /nothing was pushed: .*never rewritten/);
  assertUntouched(job);
});

test('remote branch moved on its own: refused, never overwritten', async () => {
  const job = openJob(AHEAD);
  remoteSha = ON_FORGE;
  const { status, json } = await prOpen('tasks', job.taskId);
  assert.equal(status, 409);
  assert.equal(json.code, 'pr_precheck_failed');
  assert.deepEqual(json.checks?.filter((c) => !c.ok).map((c) => c.name), ['remote_branch']);
  assertUntouched(job);
});

test('a task still under way holds the push; the calling pull request task does not', async () => {
  const job = openJob(AHEAD);
  const prTask = randomUUID();
  dbApi.createTask(prTask, 'Open the pull request', 'acme.merger', {
    type: 'merge', landing: 'pr', project: job.slug, baseBranch: BRANCH, integrationMode: 'pr', baseRef: 'origin/main', seriesId: job.seriesId,
  });
  const byAnother = await prOpen('tasks', job.taskId);
  assert.equal(byAnother.status, 409);
  assert.equal(byAnother.json.code, 'pr_refused');
  assert.match(JSON.stringify(byAnother.json), /1 task\(s\) of the job are still waiting or running/);
  assertUntouched(job);

  const byItself = await prOpen('tasks', prTask);
  assert.equal(byItself.status, 200, JSON.stringify(byItself.json));
  assert.equal(job.row().head_sha, AHEAD);
});

test('a push the remote rejects, or a branch already being pushed, leaves the pull request as it was', async () => {
  const job = openJob(AHEAD);
  pushAnswer = { ok: false, reason: 'remote rejected' };
  const rejected = await prOpen('tasks', job.taskId);
  assert.equal(rejected.status, 502);
  assert.equal(rejected.json.code, 'pr_push_failed');
  assertUntouched(job);

  pushAnswer = { ok: true };
  const release = claimIntegrationBusy(job.repo, BRANCH);
  assert.ok(release);
  try {
    const busy = await prOpen('tasks', job.taskId);
    assert.equal(busy.status, 409);
    assert.equal(busy.json.code, 'pr_open_busy');
  } finally {
    release();
  }
  assertUntouched(job);
});
