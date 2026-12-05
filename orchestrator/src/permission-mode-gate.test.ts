/**
 * The mission's permission mode on a permission request (decisions of
 * 05/12/2026): `bypassPermissions` asks nothing, `auto` / `acceptEdits` ask
 * nothing for what stays in the project, a card for what writes outside it on
 * a conversation, a refusal at once on a mission nobody watches. Read through
 * `permissionModeVerdict` and through the route claude's `timon_ask` bridge
 * calls (`POST /api/permissions/request`), its authentication included.
 */
import { createTestAccount } from '../tests/helpers/accounts.js';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, realpathSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import express from 'express';

process.env.TIMON_HOME = mkdtempSync(join(tmpdir(), 'timon-permission-mode-gate-'));
await import('../tests/helpers/paid-license.js');
process.env.TIMON_RESOURCE_GUARD_ENABLED = '0';

const { dbApi } = await import('./db.js');
const { createDaemonAuthMiddleware, ensureDaemonToken } = await import('./plugins-bundled/http/auth.js');
const { issueMissionApiToken } = await import('./users/api-tokens.js');
const { registerRoutes } = await import('./plugins-bundled/missions/routes.js');
const { listPending } = await import('./permissions.js');
const { permissionModeVerdict } = await import('./cross-project-guard.js');
const { forgetProjectRoots, outsideProjectWrites } = await import('./cross-project-writes.js');
const { writeMeta } = await import('./projects.js');
const { agentConfig, agentDir, TIMON_HOME: TIMON_HOME_DIR } = await import('./paths.js');
const settingsModule = await import('./settings.js');

const WORK = realpathSync(mkdtempSync(join(tmpdir(), 'timon-mode-gate-')));
const MOTION = join(WORK, 'motion');
const SITE = join(WORK, 'site');
const SHARED = join(WORK, 'shared');
for (const dir of [MOTION, SITE, SHARED]) mkdirSync(dir, { recursive: true });
writeMeta('motion', { cwd: MOTION });
writeMeta('site', { cwd: SITE });
forgetProjectRoots();
mkdirSync(agentDir('motion.main'), { recursive: true });
writeFileSync(agentConfig('motion.main'), JSON.stringify({ cwd: MOTION, project: 'motion', backend: 'claude' }));

const owner = createTestAccount(dbApi, { email: 'mode-owner@example.test', name: 'Owner', passwordHash: 'x' });
function mission(mode: string | null, channel: string): string {
  const id = randomUUID();
  dbApi.createMission(id, 'motion.main', 'work', { channel }, owner.id);
  if (mode) dbApi.setMissionPermissionModeOverride(id, mode);
  return id;
}
const CHAT_BYPASS = mission('bypassPermissions', 'chat');
const CHAT_AUTO = mission('auto', 'chat');
const CHAT_EDITS = mission('acceptEdits', 'chat');
const CHAT_DEFAULT = mission('default', 'chat');
const CHAT_PLAN = mission('plan', 'chat');
const TASK_AUTO = mission('auto', 'dispatcher');
const daemonToken = ensureDaemonToken();

const inProject = { command: 'npm test && git commit -am wip' };
const editSite = { file_path: join(SITE, 'src', 'hero.css'), old_string: 'a', new_string: 'b' };
const bashrc = { command: `echo alias x=y >> ${join(homedir(), '.bashrc')}` };
const verdict = (missionId: string, toolName: string, input: unknown) =>
  permissionModeVerdict({ missionId, toolName, input, toolUseId: `tu-${randomUUID()}` });
const modeEvents = (missionId: string, type: string) => dbApi.listEvents(missionId).filter((e) => e.type === type);

test('bypassPermissions allows any tool use and leaves a line in the thread', () => {
  for (const [tool, input] of [['Bash', bashrc], ['Edit', editSite], ['mcp__claude_ai_Gmail__send_email', {}]] as const) {
    assert.deepEqual(verdict(CHAT_BYPASS, tool, input), { decision: 'allow', mode: 'bypassPermissions' }, tool);
  }
  assert.equal(modeEvents(CHAT_BYPASS, 'permission_mode_allowed').length, 3);
});

test('a form card is never answered by the mode, bypass included', () => {
  for (const tool of ['ask_user', 'ask_series_plan']) {
    assert.deepEqual(verdict(CHAT_BYPASS, tool, { questions: [] }), { decision: 'ask' }, tool);
    assert.deepEqual(verdict(CHAT_AUTO, tool, { questions: [] }), { decision: 'ask' }, tool);
  }
});

test('auto and acceptEdits allow what stays in the project: commands, its files, the temporary folder', () => {
  for (const missionId of [CHAT_AUTO, CHAT_EDITS, TASK_AUTO]) {
    for (const [tool, input] of [
      ['Bash', inProject],
      ['Edit', { file_path: join(MOTION, 'src', 'a.css'), old_string: 'a', new_string: 'b' }],
      ['Write', { file_path: 'notes/todo.md', content: 'x' }],
      ['Bash', { command: `echo x > ${join(tmpdir(), 'scratch.txt')}` }],
      ['Read', { file_path: join(SITE, 'README.md') }],
      ['mcp__timon__agent_list', {}],
    ] as const) {
      assert.equal(verdict(missionId, tool, input).decision, 'allow', `${tool} ${JSON.stringify(input)}`);
    }
  }
});

test('auto asks for a write outside the project on a conversation, and refuses it at once unattended', () => {
  assert.deepEqual(verdict(CHAT_AUTO, 'Edit', editSite), { decision: 'ask' });
  assert.deepEqual(verdict(CHAT_AUTO, 'Bash', bashrc), { decision: 'ask' });
  const refused = verdict(TASK_AUTO, 'Bash', bashrc);
  assert.equal(refused.decision, 'deny');
  assert.match(refused.decision === 'deny' ? refused.message : '', /outside this mission's project.*\.bashrc/);
  const traced = modeEvents(TASK_AUTO, 'permission_mode_refused');
  assert.equal(traced.length, 1);
  assert.deepEqual((JSON.parse(traced[0]!.payload) as { paths: string[] }).paths, [join(homedir(), '.bashrc')]);
});

test('plan and default keep their cards', () => {
  for (const missionId of [CHAT_DEFAULT, CHAT_PLAN]) {
    assert.deepEqual(verdict(missionId, 'Bash', inProject), { decision: 'ask' });
  }
});

test('the project is the working directory, the projects\' folders and the write extra folders only', () => {
  const roots = [{ slug: 'motion', root: MOTION }, { slug: 'site', root: SITE }];
  const temp = join(WORK, 'tmp');
  const scope = (mode: 'read' | 'write') => ({ cwd: join(MOTION, 'worktree'), projects: ['motion'], extraDirs: [{ path: SHARED, mode }] });
  const write = (path: string) => ({ file_path: path, content: 'x' });
  assert.deepEqual(outsideProjectWrites(scope('write'), 'Write', write(join(MOTION, 'a.md')), roots, process.platform, temp), []);
  assert.deepEqual(outsideProjectWrites(scope('write'), 'Write', write(join(SHARED, 'a.md')), roots, process.platform, temp), []);
  assert.deepEqual(outsideProjectWrites(scope('write'), 'Write', write(join(temp, 'a.md')), roots, process.platform, temp), []);
  assert.deepEqual(outsideProjectWrites(scope('read'), 'Write', write(join(SHARED, 'a.md')), roots, process.platform, temp), [join(SHARED, 'a.md')]);
  assert.deepEqual(outsideProjectWrites(scope('write'), 'Write', write(join(SITE, 'a.md')), roots, process.platform, temp), [join(SITE, 'a.md')]);
  // A call that writes nothing it can read (a read, a test run) writes nothing outside.
  assert.deepEqual(outsideProjectWrites(scope('read'), 'Bash', { command: 'npm test' }, roots, process.platform, temp), []);
});

/** Runs `fn` with the system's temporary folder moved aside: the fixtures below all live in the real one, which `auto` allows anyway. */
function withTempElsewhere(fn: () => void): void {
  const keys = ['TMPDIR', 'TEMP', 'TMP'] as const;
  const saved = keys.map((k) => process.env[k]);
  const aside = join(WORK, 'scratch');
  mkdirSync(aside, { recursive: true });
  for (const k of keys) process.env[k] = aside;
  try {
    fn();
  } finally {
    keys.forEach((k, i) => {
      const value = saved[i];
      if (value === undefined) delete process.env[k];
      else process.env[k] = value;
    });
  }
}

test('auto lets every mission write in the configured vault, unless the setting is off', () => withTempElsewhere(() => {
  const { invalidateSettingsCache } = settingsModule;
  const vault = join(WORK, 'vault');
  mkdirSync(vault, { recursive: true });
  const note = { file_path: join(vault, 'wiki', 'decision.md'), content: 'x' };
  try {
    process.env.TIMON_BRAIN_VAULT = vault;
    invalidateSettingsCache();
    assert.equal(verdict(CHAT_AUTO, 'Write', note).decision, 'allow');
    assert.equal(verdict(TASK_AUTO, 'Write', note).decision, 'allow');
    process.env.TIMON_VAULT_AGENT_WRITE = '0';
    invalidateSettingsCache();
    assert.deepEqual(verdict(CHAT_AUTO, 'Write', note), { decision: 'ask' });
    assert.equal(verdict(TASK_AUTO, 'Write', note).decision, 'deny');
  } finally {
    delete process.env.TIMON_BRAIN_VAULT;
    delete process.env.TIMON_VAULT_AGENT_WRITE;
    invalidateSettingsCache();
  }
}));

test('auto lets a pilot write in the worktree `timon pr branch` gave its series, not in another series\'', () => withTempElsewhere(() => {
  const series = join(TIMON_HOME_DIR, 'series-worktrees');
  const own = { file_path: join(series, CHAT_AUTO, 'checkout', 'src', 'a.ts'), content: 'x' };
  const other = { file_path: join(series, 'someone-else', 'checkout', 'src', 'a.ts'), content: 'x' };
  assert.equal(verdict(CHAT_AUTO, 'Write', own).decision, 'allow');
  assert.deepEqual(verdict(CHAT_AUTO, 'Write', other), { decision: 'ask' });
}));

/* ── The route of claude's `timon_ask` bridge ───────────────────────────── */

async function listen(): Promise<{ url: string; close: () => Promise<void> }> {
  const app = express();
  app.use(createDaemonAuthMiddleware({ token: daemonToken, required: false }));
  app.use(express.json());
  registerRoutes(app);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    close: () => new Promise<void>((done, fail) => server.close((err) => err ? fail(err) : done())),
  };
}

async function ask(url: string, missionId: string, toolName: string, input: unknown, opts: { token?: string | null; signal?: AbortSignal } = {}) {
  const token = opts.token === undefined ? issueMissionApiToken(missionId) : opts.token;
  const res = await fetch(`${url}/api/permissions/request`, {
    method: 'POST',
    ...(opts.signal ? { signal: opts.signal } : {}),
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ mission_id: missionId, agent: 'motion.main', tool_name: toolName, input, tool_use_id: `tu-${randomUUID()}` }),
  });
  return { status: res.status, json: await res.json() as { behavior?: string; message?: string; updatedInput?: unknown } };
}

test('the route: auto allows a command in the project with no card, and refuses an unattended write outside it', async () => {
  const server = await listen();
  try {
    const allowed = await ask(server.url, CHAT_AUTO, 'Bash', inProject);
    assert.equal(allowed.json.behavior, 'allow');
    assert.deepEqual(allowed.json.updatedInput, inProject);
    assert.equal(listPending(CHAT_AUTO).length, 0, 'no card opened');
    const refused = await ask(server.url, TASK_AUTO, 'Bash', bashrc);
    assert.equal(refused.json.behavior, 'deny');
    assert.match(refused.json.message ?? '', /outside this mission's project/);
    assert.equal(listPending(TASK_AUTO).length, 0, 'nobody is asked');
  } finally {
    await server.close();
  }
});

test('the route: auto opens a card for a write into another project on a conversation', async () => {
  const server = await listen();
  const waiting = new AbortController();
  const asked = ask(server.url, CHAT_AUTO, 'Edit', editSite, { signal: waiting.signal }).catch(() => null);
  try {
    for (let i = 0; i < 150 && !listPending(CHAT_AUTO).length; i++) await new Promise((r) => setTimeout(r, 20));
    assert.equal(listPending(CHAT_AUTO).length, 1, 'the card waits for the person');
  } finally {
    // The bridge giving up closes the request, and the card with it.
    waiting.abort();
    await asked;
    await server.close();
  }
});

test('the route refuses an anonymous caller', async () => {
  assert.ok(dbApi.countUsers() > 0, 'accounts exist: anonymous is no longer tolerated');
  const server = await listen();
  try {
    const anonymous = await ask(server.url, CHAT_BYPASS, 'Bash', inProject, { token: null });
    assert.equal(anonymous.status, 401);
    assert.equal(modeEvents(CHAT_BYPASS, 'permission_mode_allowed').length, 3, 'nothing was allowed for it');
  } finally {
    await server.close();
  }
});
