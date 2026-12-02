import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { GitRemote } from '@/lib/git-store';
import { isAsleep, projectHealth, projectProblems, SLEEP_AFTER_MS, type ProjectSignals } from './project-health';
import type { Docker, Watcher } from './types';

const NOW = Date.UTC(2026, 11, 2);
const cwd = { cwd_path: null, cwd_error: null, cwd_code: null } as const;

function watcher(state: Watcher['state']): Watcher {
  return { ...cwd, slug: 'acme', state, cwd: '/srv/acme', pid: null, indexed_at: null, index_age_ms: null, index_bytes: null };
}

function docker(states: string[]): Docker {
  const up = states.filter((s) => s === 'running').length;
  return {
    ...cwd, slug: 'acme', cwd: '/srv/acme', project: 'acme', url: null,
    state: up === states.length ? 'running' : up === 0 ? 'stopped' : 'partial',
    containers: states.map((state, i) => ({ id: String(i), name: `c${i}`, service: null, state, health: null, started_at: null, url: null, ports: [] })),
  };
}

function git(patch: Partial<GitRemote>): GitRemote {
  return {
    slug: 'acme', state: 'synced', cwd: '/srv/acme', branch: 'main', remote_name: 'origin', remote_count: 1,
    remote: 'git@github.com:acme/acme.git', remote_web: null, upstream: 'origin/main', compare_ref: null,
    branch_published: true, ahead: 0, behind: 0, dirty: 0, has_commits: true, last_commit_at: null, fetched_at: null,
    gh_available: true, gh_account: null, default_repo_name: null, branches: [], ...patch,
  };
}

const quiet: ProjectSignals = { watcher: watcher('running'), git: git({}), docker: null, pendingCommands: 0, lastActivity: NOW - 1000, now: NOW };

test('a project with nothing waiting has no problem and a green dot', () => {
  assert.deepEqual(projectProblems(quiet), []);
  assert.equal(projectHealth([]), 'ok');
});

test('problems come in the order of the main action: containers, push, commands, publish, watcher, index', () => {
  const problems = projectProblems({
    ...quiet,
    watcher: watcher('stopped'),
    git: git({ state: 'ahead', ahead: 3 }),
    docker: docker(['running', 'exited']),
    pendingCommands: 2,
  });
  assert.deepEqual(problems.map((p) => [p.kind, p.count]), [['docker-stopped', 1], ['git-push', 3], ['commands', 2], ['watcher-stopped', 1]]);
  assert.equal(projectHealth(problems), 'alert', 'a stopped watcher is the worst');
});

test('an unpublished repository is a problem once it has a commit', () => {
  assert.deepEqual(projectProblems({ ...quiet, git: git({ state: 'no-remote', has_commits: false }) }), []);
  const problems = projectProblems({ ...quiet, git: git({ state: 'no-remote', has_commits: true }) });
  assert.deepEqual(problems.map((p) => p.kind), ['git-unpublished']);
});

test('a project asleep for more than 30 days does not ask for its index', () => {
  const old = NOW - SLEEP_AFTER_MS - 1;
  assert.ok(isAsleep(old, NOW));
  assert.ok(!isAsleep(null, NOW), 'no known activity is not sleep');
  assert.deepEqual(projectProblems({ ...quiet, lastActivity: old, watcher: watcher('stopped') }), []);
  assert.deepEqual(projectProblems({ ...quiet, lastActivity: old, watcher: watcher('not-indexed') }), []);
  const awake = projectProblems({ ...quiet, watcher: watcher('not-indexed') });
  assert.deepEqual(awake.map((p) => p.kind), ['never-indexed']);
  assert.equal(projectHealth(awake), 'warn');
});

test('running containers and an absent stack are not problems', () => {
  assert.deepEqual(projectProblems({ ...quiet, docker: docker(['running']) }), []);
  assert.deepEqual(projectProblems({ ...quiet, docker: { ...docker([]), state: 'none' } }), []);
});
