/**
 * The demo project of the developer tour: a small git repository in the
 * onboarding working folder, registered once; a second call returns it, and
 * files the user already touched are never overwritten.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, sep } from 'node:path';
import { execFileSync } from 'node:child_process';

process.env.TIMON_HOME = mkdtempSync(join(tmpdir(), 'timon-demo-project-'));

const { createDemoProject, DEMO_PROJECT_SLUG } = await import('./project-demo.js');
await import('../tests/helpers/claude-provider.js');

const { ONBOARDING_WORKSPACE_DIR, TIMON_HOME, WORKSPACE_DIR } = await import('./paths.js');
const { resolveFence } = await import('./host/isolation.js');
const { config } = await import('./config/load.js');
const { dbApi } = await import('./db.js');
const { getAgent } = await import('./agent.js');

const hasGit = (() => { try { execFileSync('git', ['--version'], { stdio: 'ignore' }); return true; } catch { return false; } })();

test('creates the repository in the working folder and registers the project', () => {
  const r = createDemoProject();
  assert.equal(r.created, true);
  assert.equal(r.project.slug, DEMO_PROJECT_SLUG);
  const dir = join(ONBOARDING_WORKSPACE_DIR, DEMO_PROJECT_SLUG);
  assert.ok(existsSync(join(dir, 'src', 'greet.js')));
  assert.ok(existsSync(join(dir, 'test', 'greet.test.js')));
  assert.ok(dbApi.getProjectRow(DEMO_PROJECT_SLUG));
  assert.ok(r.project.cwd && r.project.cwd.endsWith(DEMO_PROJECT_SLUG));
  // A folder inside the workspace folder, never that folder itself: the fence never hands it over.
  assert.equal(r.project.cwd, realpathSync(dir));
  assert.notEqual(r.project.cwd, realpathSync(WORKSPACE_DIR));
  // Its orchestrator, then its coder, in the project's folder: the tour opens
  // the chat next, and the Agents page draws main → orchestrator → coder.
  assert.equal(r.orchestrator, 'timon-demo.main');
  assert.equal(getAgent('timon-demo.main')?.role, 'orchestrator');
  assert.equal(getAgent('timon-demo.main')?.project, DEMO_PROJECT_SLUG);
  assert.equal(r.coder, 'timon-demo.coder');
  const coder = getAgent('timon-demo.coder');
  assert.equal(coder?.project, DEMO_PROJECT_SLUG);
  assert.equal(coder?.cwd, r.project.cwd);
  if (hasGit) {
    assert.deepEqual(r.warnings, []);
    const log = execFileSync('git', ['-C', dir, 'log', '--oneline'], { encoding: 'utf8' });
    assert.match(log, /Demo project/);
  }
});

test('the main agent\'s fence opens the demo: the welcome reads it right after creating it', () => {
  const { cwd } = createDemoProject().project;
  assert.ok(cwd);
  const policy = resolveFence(
    { ...config(), host: { ...config().host, isolation: { ...config().host.isolation, filesystem: 'auto' } } },
    { timonHome: TIMON_HOME, cwd: ONBOARDING_WORKSPACE_DIR, agentCwd: ONBOARDING_WORKSPACE_DIR, platform: 'linux' },
  );
  // `.native`, as the fence resolves its paths: a Windows short name (`RUNNER~1`) is spelled out only by it.
  const demo = realpathSync.native(cwd);
  const opened = policy.rw.filter((dir) => dir !== '/' && (demo === dir || demo.startsWith(join(dir, sep))));
  assert.ok(opened.includes(realpathSync.native(ONBOARDING_WORKSPACE_DIR)), policy.rw.join(', '));
});

test('a second call returns the existing project and leaves the files alone', () => {
  const readme = join(ONBOARDING_WORKSPACE_DIR, DEMO_PROJECT_SLUG, 'README.md');
  writeFileSync(readme, 'mine\n', 'utf8');
  const r = createDemoProject();
  assert.equal(r.created, false);
  assert.equal(r.project.slug, DEMO_PROJECT_SLUG);
  assert.equal(r.orchestrator, 'timon-demo.main');
  assert.equal(r.coder, 'timon-demo.coder');
  assert.equal(readFileSync(readme, 'utf8'), 'mine\n');
});
