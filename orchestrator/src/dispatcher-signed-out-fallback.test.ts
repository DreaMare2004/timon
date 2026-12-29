/**
 * A planned provider nobody is signed in to (issue #687): its task leaves on the
 * model pool or its declared fallback instead of three launches counted as a
 * crash, waits with a clear reason when it has nowhere to go, and comes back to
 * the provider once somebody signs in. The Codex provider is the real one; only
 * the process of the CLI is a stand-in.
 */
import './test-home.js';
import '../tests/helpers/unfenced.js';
import '../tests/helpers/paid-license.js';
import { after, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { EventEmitter } from 'node:events';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import type { ChildProcessWithoutNullStreams } from 'node:child_process';

process.env.TIMON_RESOURCE_GUARD_ENABLED = '0';
process.env.TIMON_LOAD_THRESHOLD = '1000';
process.env.TIMON_FALLBACK_ENABLED = '1';
process.env.TIMON_SECRET_KEY = randomBytes(32).toString('hex');
delete process.env.CODEX_API_KEY;
delete process.env.OPENAI_API_KEY;

const { TIMON_HOME } = await import('./paths.js');
const authDir = join(TIMON_HOME, 'codex-login');
const authFile = join(authDir, 'auth.json');
process.env.CODEX_AUTH_DIR = authDir;
const { mountOfficialProviders, stubCliBinaries } = await import('../tests/helpers/official-providers.js');
await stubCliBinaries('claude', 'codex');
await mountOfficialProviders();

const { getHost } = await import('./host/index.js');
const { killAgent, upsertAgent } = await import('./agent.js');
const { dbApi } = await import('./db.js');
const { invalidateSettingsCache, setSetting } = await import('./settings.js');
const { POOL_SETTING } = await import('./backend-pool-config.js');
const { setPoolUsageForTest } = await import('./backend-pool.js');
const { backendResumeRoute, clearBackendCooldown, cooldownReason, redirectIfStillDry, redirectTaskSpawn } = await import('./backend-fallback.js');
const { createBackendAccount, getBackendAccount } = await import('./backends/accounts.js');
const { setBackendBinaryAvailabilityForTest } = await import('./backends/binary-check.js');
const { hostSignInDir, recordHostSignIn, resetHostSignIns } = await import('./backends/host-sign-in.js');
const {
  noteProviderSignedOut, providerSignedIn, providerSignedOut, refreshProviderSignIn, resetProviderSignInForTest, setProviderSignInForTest, setSignInEnv,
} = await import('./backends/sign-in-state.js');
const { createSecret } = await import('./secrets/store.js');
const { dispatch, requeueBackendBlockedTasks, resetBackendRequeues } = await import('./dispatcher.js');

setBackendBinaryAvailabilityForTest(() => true);
setPoolUsageForTest(async () => null);

const host = getHost();
const originalSpawn = host.spawn;
host.spawn = (() => {
  const child = new EventEmitter() as ChildProcessWithoutNullStreams;
  child.stdin = new PassThrough(); child.stdout = new PassThrough(); child.stderr = new PassThrough();
  child.pid = 4242; child.exitCode = null; child.signalCode = null;
  child.kill = () => { child.exitCode = 0; child.emit('exit', 0); child.emit('close', 0); return true; };
  return child;
}) as typeof host.spawn;
after(() => {
  for (const mission of dbApi.listMissions()) if (mission.status === 'running') killAgent(mission.id, { source: 'test' });
  host.spawn = originalSpawn;
});

const AGENT = 'a.worker';
upsertAgent({ name: AGENT, system_prompt: 'Test agent.', config: {
  cwd: TIMON_HOME, backend: 'codex', model: 'gpt-6.1-sol', skills: [], mcp_servers: [], memory_scope: 'NONE', permission_mode: 'acceptEdits',
} });

const later = (): number => Date.now() + 3_600_000;
const missions = () => dbApi.listMissions().filter((mission) => mission.agent_name === AGENT && mission.source_channel === 'dispatcher');
const code = (extra: object = {}) => ({ seriesId: null, scope: 'code' as const, fromModel: 'gpt-6.1-sol', ownerUserId: null, ...extra });

function pool(...backends: string[]): void {
  const entries = backends.map((backend) => ({ backend, model: 'sonnet', level: 'flagship' }));
  assert.deepEqual(setSetting(POOL_SETTING, entries.length ? JSON.stringify({ default: entries }) : null), { ok: true });
}

function signIn(): void {
  mkdirSync(authDir, { recursive: true });
  writeFileSync(authFile, JSON.stringify({ tokens: { access_token: 'test-only' } }));
}

function task(opts: { fallbackBackendOverride?: string; backendOverride?: string } = {}): string {
  const id = randomUUID();
  dbApi.createTask(id, 'work', AGENT, { type: 'chore', ...opts });
  return id;
}

beforeEach(() => {
  for (const mission of missions()) if (mission.status === 'running') killAgent(mission.id, { source: 'test' });
  for (const status of ['PENDING', 'IN_PROGRESS', 'BLOCKED'] as const) {
    for (const row of dbApi.listTasks(status)) dbApi.updateTaskStatus(row.id, 'DONE');
  }
  resetBackendRequeues();
  resetProviderSignInForTest();
  resetHostSignIns();
  rmSync(authDir, { recursive: true, force: true });
  for (const backend of ['claude', 'codex']) clearBackendCooldown(backend);
  setProviderSignInForTest('claude', true);
  pool();
});

test('a planned provider known signed out is routed around, at every place that asks', async () => {
  pool('claude');
  assert.equal(await redirectTaskSpawn('codex', code()), null, 'nothing known: the plan holds');
  noteProviderSignedOut('codex');
  assert.equal((await redirectTaskSpawn('codex', code()))?.backend, 'claude');
  assert.equal((await redirectIfStillDry('codex', { ...code(), scope: 'orchestrator' }))?.backend, 'claude');
  assert.equal(backendResumeRoute('codex', code()), 'fallback');
  assert.equal(cooldownReason('codex'), 'signed out', 'no quota was measured');
});

test('without a pool, a declared fallback and the automatic levels take it too; a refusal holds', async () => {
  noteProviderSignedOut('codex');
  assert.equal((await redirectTaskSpawn('codex', code(), { backend: 'claude', model: null }))?.backend, 'claude');
  assert.equal((await redirectTaskSpawn('codex', code()))?.backend, 'claude', 'the host sign-in gone is an outage, not a chosen account');
  assert.equal(await redirectTaskSpawn('codex', code({ declaredOnly: true })), null, 'a strict task stays');
  const none = { backend: 'none', model: null };
  assert.equal(await redirectTaskSpawn('codex', code(), none), null);
  assert.equal(backendResumeRoute('codex', code(), none), null, 'and waits for the sign-in');
});

test('the sign-out is asked again before the work moves', async () => {
  pool('claude');
  setSignInEnv(() => ({ CODEX_AUTH_DIR: authDir }));
  assert.equal(await refreshProviderSignIn('codex', true), false);
  assert.equal((await redirectTaskSpawn('codex', code()))?.backend, 'claude');
  // `codex login` in a terminal: Timon hears nothing of it.
  signIn();
  assert.equal(await redirectTaskSpawn('codex', code()), null);
  assert.equal(providerSignedOut('codex'), false);
});

test('an agent with a key of its own keeps the provider the host is signed out of', async () => {
  pool('claude');
  const secret = createSecret({ name: 'CODEX_API_KEY', value: 'test-key', mode: 'inject' });
  dbApi.addSecretGrant(secret.id, 'agent', 'a.keyed');
  noteProviderSignedOut('codex');
  assert.equal(await redirectTaskSpawn('codex', code({ agentName: 'a.keyed' })), null);
  assert.equal(backendResumeRoute('codex', code({ agentName: 'a.keyed' })), 'reopened');
  assert.equal((await redirectTaskSpawn('codex', code({ agentName: AGENT })))?.backend, 'claude');
  // No key stands in for the sign-in Timon keeps: its launches run on that one only.
  recordHostSignIn('codex', { key: 'k', label: 'host@example.com' });
  assert.equal((await redirectTaskSpawn('codex', code({ agentName: 'a.keyed' })))?.backend, 'claude');
});

for (const kept of [false, true]) {
  test(`Codex with no ${kept ? 'sign-in left in Timon\'s folder' : 'local sign-in'}: the task leaves on the pool, with no crash counted`, async () => {
    pool('claude');
    if (kept) recordHostSignIn('codex', { key: 'k', label: 'host@example.com' });
    const id = task();
    const before = missions().length;
    await dispatch();
    const refused = dbApi.getTask(id)!;
    assert.equal(refused.status, 'PENDING', refused.blocked_reason ?? '');
    assert.equal(providerSignedOut('codex'), true);

    await dispatch();
    const row = dbApi.getTask(id)!;
    assert.equal(row.status, 'IN_PROGRESS', row.blocked_reason ?? '');
    assert.equal(row.requeue_count ?? 0, 0);
    assert.equal(dbApi.getMission(row.mission_id!)?.backend_override, 'claude');
    const launched = missions();
    assert.equal(launched.length - before, 2, 'one refused launch, one on the fallback');
    assert.ok(launched.some((mission) => mission.status === 'failed' && mission.interrupted_reason === 'backend_unavailable'));
  });
}

test('Codex signed out with nowhere to go: one launch, a clear block, and back once signed in', async () => {
  const id = task({ fallbackBackendOverride: 'none' });
  const before = missions().length;
  await dispatch();
  const row = dbApi.getTask(id)!;
  assert.equal(row.status, 'BLOCKED');
  assert.equal(row.interrupted_reason, 'backend_unavailable');
  assert.match(row.blocked_reason ?? '', /Codex is not connected/);
  assert.equal(row.requeue_count ?? 0, 0);
  assert.equal(missions().length - before, 1, 'not retried three times');

  setSignInEnv(() => ({ CODEX_AUTH_DIR: authDir }));
  assert.equal(await refreshProviderSignIn('codex', true), false);
  assert.equal(requeueBackendBlockedTasks(later()), 0, 'still signed out');
  signIn();
  assert.equal(await refreshProviderSignIn('codex', true), true);
  assert.equal(requeueBackendBlockedTasks(later()), 1);
  await dispatch();
  assert.equal(dbApi.getMission(dbApi.getTask(id)!.mission_id!)?.backend_override, 'codex');
});

test('automatic switching off blocks it the same way', async () => {
  process.env.TIMON_FALLBACK_ENABLED = '0';
  invalidateSettingsCache();
  try {
    const id = task();
    await dispatch();
    const row = dbApi.getTask(id)!;
    assert.equal(row.status, 'BLOCKED');
    assert.equal(row.interrupted_reason, 'backend_unavailable');
  } finally {
    process.env.TIMON_FALLBACK_ENABLED = '1';
    invalidateSettingsCache();
  }
});

test('a Codex account whose sign-in file is gone must sign in again, and its task leaves on the pool', async () => {
  pool('claude');
  const account = createBackendAccount({ backend: 'codex', name: 'Shared', ownerUserId: null });
  const id = task({ backendOverride: `codex@${account.id}` });
  await dispatch();
  assert.equal(getBackendAccount(account.id)?.status, 'reauth');
  assert.equal(dbApi.getTask(id)?.status, 'PENDING');
  await dispatch();
  assert.equal(dbApi.getMission(dbApi.getTask(id)!.mission_id!)?.backend_override, 'claude');
});

test('a refused turn no check can confirm is forgotten past its time, never held for good', async (t) => {
  resetProviderSignInForTest();
  // Grok declares no check. Work planned on it goes elsewhere while it reads signed out,
  // so no turn would come back to disprove the verdict.
  setSignInEnv(() => ({}));
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
  try {
    noteProviderSignedOut('grok');
    await refreshProviderSignIn('grok');
    assert.equal(providerSignedOut('grok'), true, 'the refusal holds for a while');
    t.mock.timers.tick(2 * 60_000);
    await refreshProviderSignIn('grok');
    assert.equal(providerSignedIn('grok'), null, 'then nobody knows, and unknown is usable');
  } finally {
    resetProviderSignInForTest();
  }
});

test('the check sees that the sign-in Timon keeps is gone, and that it is back', async () => {
  setSignInEnv(() => ({}));
  recordHostSignIn('codex', { key: 'k', label: 'host@example.com' });
  assert.equal(await refreshProviderSignIn('codex', true), false, 'the record alone signs nobody in');
  mkdirSync(hostSignInDir('codex'), { recursive: true });
  assert.equal(await refreshProviderSignIn('codex', true), false, 'nor does an empty folder');
  writeFileSync(join(hostSignInDir('codex'), 'auth.json'), '{}');
  try {
    assert.equal(await refreshProviderSignIn('codex', true), true);
  } finally {
    rmSync(hostSignInDir('codex'), { recursive: true, force: true });
  }
});
