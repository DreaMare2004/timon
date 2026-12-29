/** The distributed package through the host's HTTP router and in-process MCP relay. */
import '../test-home.js';
import '../../tests/helpers/paid-license.js';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';
import express from 'express';
import { Context } from '@deepseek-ai/cordis';
import { createTestAccount, grantTestPermissions } from '../../tests/helpers/accounts.js';
import { db, dbApi } from '../db.js';
import { createHttpPlugin } from '../kernel/http-service.js';
import { createBodyParser } from '../kernel/body-parser.js';
import { createMcpRelayMiddleware } from '../mcp-relay-server.js';
import { mcpRelayLaunchTarget } from '../mcp-relay.js';
import { getMcp } from '../mcp.js';
import { issueMissionApiToken } from '../users/api-tokens.js';
import { resolveMasterKey } from '../secrets/key.js';
import { requestPermission, expirePendingForMission } from '../permissions.js';
import { PLUGINS_DIR } from '../paths.js';
import { daemonHost } from './context.js';
import { PluginLoader } from './loader.js';
import { resolveBuiltins } from './builtin.js';

resolveMasterKey({ keyring: null });

function account(name: string, reads = ['missions:read', 'kanban:read']) {
  const user = createTestAccount(dbApi, { email: name + '@example.test', name, passwordHash: 'unused' });
  grantTestPermissions(dbApi, user.id, ['plugin:jobs', ...reads]);
  return user.id;
}
const ada = account('ada');
const bob = account('bob');
const limited = account('limited', ['missions:read']);

function mission(title: string, parent?: string, taskId?: string, owner = ada) {
  const id = randomUUID();
  dbApi.createMission(id, 'pilot', 'Private prompt', undefined, owner);
  db.prepare('UPDATE missions SET title = ? WHERE id = ?').run(title, id);
  if (parent || taskId) dbApi.setMissionLineage(id, { parentMissionId: parent, taskId });
  if (taskId) db.prepare('UPDATE tasks SET mission_id = ? WHERE id = ?').run(id, taskId);
  return id;
}
function task(title: string, creatorMissionId?: string, project = 'web', parentTaskId?: string) {
  const id = randomUUID();
  dbApi.createTask(id, title, 'coder', { ownerUserId: ada, project, creatorMissionId, parentTaskId });
  return id;
}

async function start() {
  const root = new Context();
  const app = express();
  app.use(createMcpRelayMiddleware({ attached: () => true }));
  // Model only the session lookup. The relay authenticates its own calls.
  app.use((req, _res, next) => {
    const user = dbApi.getUserById(String(req.headers['x-test-user'] ?? ''));
    if (user) req.auth = { kind: 'session', user, isSuperadmin: false };
    next();
  });
  app.use(createBodyParser());
  await root.plugin(createHttpPlugin(app));
  let enabled = false;
  const loader = new PluginLoader(root, {
    dir: PLUGINS_DIR, host: daemonHost(root), publicKeys: [],
    builtins: () => resolveBuiltins({ release: null }).filter(b => b.pkg === '@timon-ai/plugin-jobs'),
    plugins: () => enabled ? { jobs: true } : {},
  });
  assert.equal((await loader.update())[0]?.state, 'disabled');
  assert.equal(getMcp('timon-jobs'), null);
  enabled = true;
  const [record] = await loader.update();
  assert.equal(record?.state, 'active', record?.reason ?? undefined);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = (server.address() as AddressInfo).port;
  const base = 'http://127.0.0.1:' + port + '/api/plugins/jobs';
  return {
    port,
    request(path: string, user: string | null = ada, rpc?: unknown) {
      return fetch(base + path, {
        method: rpc ? 'POST' : 'GET',
        headers: { 'content-type': 'application/json', ...(user ? { 'x-test-user': user } : {}) },
        body: JSON.stringify(rpc),
      });
    },
    async stop() {
      await new Promise(resolve => server.close(resolve));
      await loader.dispose();
      await root.fiber.dispose();
    },
  };
}

type Job = {
  id: string; title: string; state: string; projects: string[]; series: string[];
  lastOutcome: { outcome: string; reason: string | null }; progress: { done: number; total: number };
  parts: { id: string }[]; actions: { kind: string; title: string }[];
};
const detail = async (id: string, kind = 'mission'): Promise<Job> => {
  const res = await host.request('/jobs/' + kind + ':' + id);
  assert.equal(res.status, 200);
  return await res.json() as Job;
};
const rpc = (method: string, params = {}) => ({ jsonrpc: '2.0', id: 1, method, params });
const tool = (id: string) => rpc('tools/call', { name: 'job_status', arguments: { id } });

let host = await start();
test.after(() => host.stop());

test('off by default, every route refuses anonymous and underprivileged requests', async () => {
  for (const path of ['/jobs', '/jobs/mission:unknown', '/mcp']) {
    const body = path === '/mcp' ? rpc('tools/list') : undefined;
    assert.equal((await host.request(path, null, body)).status, 401);
    assert.equal((await host.request(path, limited, body)).status, 403);
  }
  assert.equal((await host.request('/jobs/bad')).status, 400);
  assert.equal((await host.request('/jobs?user=other')).status, 400);
  const invalid = await host.request('/mcp', ada, tool('bad'));
  assert.equal((await invalid.json() as { error: { code: number } }).error.code, -32602);
});

test('another account sees neither a title nor an id, even with the exact reference', async () => {
  const lead = mission('Confidential');
  const card = task('Secret task', lead);
  assert.deepEqual(await (await host.request('/jobs', bob)).json(), { jobs: [] });
  for (const ref of ['mission:' + lead, 'task:' + card]) {
    const hidden = await host.request('/jobs/' + ref, bob);
    assert.equal(hidden.status, 404);
    assert.deepEqual(await hidden.json(), await (await host.request('/jobs/mission:missing', bob)).json());
    const reply = await host.request('/mcp', bob, tool(ref));
    assert.deepEqual(await reply.json(), { jsonrpc: '2.0', id: 1, result: { isError: true, content: [{ type: 'text', text: 'Job not found.' }] } });
  }
  const other = mission('Hidden child', lead, undefined, bob);
  const visible = JSON.stringify(await detail(lead));
  assert.ok(!visible.includes(other) && !visible.includes('Hidden child'));
});

test('one request spans projects, task runs, grandchildren and follow-ups, counted once across pages', async () => {
  const lead = mission('Ship');
  const code = task('Code', lead);
  const run = mission('Run', lead, code);
  const child = mission('Check', run);
  const sibling = mission('Check again', run);
  const next = task('Review', undefined, 'docs', code);
  dbApi.updateTaskStatus(code, 'DONE', { doneComment: 'Private notes' });
  for (let i = 0; i < 100; i++) task('Part ' + i, lead);
  const job = await detail(next, 'task');
  assert.equal(job.id, 'mission:' + lead);
  assert.equal(job.title, 'Ship');
  assert.deepEqual(job.series, [lead]);
  assert.deepEqual(job.projects, ['docs', 'web']);
  assert.deepEqual(job.progress, { done: 1, total: 102 });
  assert.equal(job.state, 'working');
  assert.equal(job.parts.length, 106);
  assert.ok(job.parts.some(p => p.id === sibling));
  assert.deepEqual(await detail(child), job);
  assert.doesNotMatch(JSON.stringify(job), /Private/);
  const { jobs } = await (await host.request('/jobs')).json() as { jobs: Job[] };
  assert.equal(jobs.filter(j => j.id === job.id).length, 1);
});

test('a change of pilot preserves the request and its small missions', async () => {
  const original = mission('Original');
  const check = mission('Check', original);
  const card = task('Prepare', original);
  const replacement = mission('Replacement');
  dbApi.finishMission(original, 'failed', 1);
  dbApi.remapSeriesOrchestratorMission(original, original, replacement);
  const job = await detail(replacement);
  assert.equal(job.id, 'mission:' + original);
  assert.ok(job.parts.some(p => p.id === check));
  assert.deepEqual(await detail(card, 'task'), job);
  assert.deepEqual(await detail(original), job);
  dbApi.updateTaskStatus(card, 'DONE', { doneComment: 'Ready' });
  dbApi.finishMission(check, 'completed', 0);
  dbApi.insertEvent(replacement, 'result', { type: 'result', subtype: 'success' });
  assert.equal((await detail(original)).state, 'done');
});

test('an inert mirror is not a request', async () => {
  const id = randomUUID();
  dbApi.createTask(id, 'Mirror', 'coder', { ownerUserId: ada, mirror: true });
  assert.equal((await host.request('/jobs/task:' + id)).status, 404);
});

test('small delegations without cards, decisions, open questions and a quiet stop', async () => {
  const lead = mission('Explore');
  const first = mission('Compare', lead);
  const second = mission('Choose', lead);
  for (const id of [lead, first, second]) dbApi.insertEvent(id, 'result', { type: 'result', subtype: 'success' });
  dbApi.setMissionLastOutcome(first, 'done', null);
  dbApi.setMissionLastOutcome(second, 'needs_decision', 'Private transcript');
  const waiting = await detail(first);
  assert.equal(waiting.state, 'waiting');
  assert.deepEqual(waiting.progress, { done: 0, total: 0 });
  assert.equal(waiting.actions[0]?.title, 'Choose');
  assert.doesNotMatch(JSON.stringify(waiting), /Private transcript/);
  dbApi.setMissionLastOutcome(second, 'done', null);
  assert.equal((await detail(lead)).state, 'done');
  const decision = requestPermission({ mission_id: lead, agent: 'pilot', tool_name: 'ask_user',
    input: { questions: [{ question: 'Which option?' }] }, tool_use_id: randomUUID() });
  try {
    assert.equal((await detail(lead)).actions[0]?.title, 'Which option?');
  } finally {
    expirePendingForMission(lead);
    await decision;
  }
  dbApi.setMissionLastOutcome(second, 'no_conclusion', null);
  assert.equal((await detail(lead)).state, 'no_conclusion');
});

test('a plain report concludes a delegation before and after idle cleanup', async () => {
  const lead = mission('Investigate');
  const child = mission('Check', lead);
  dbApi.insertEvent(lead, 'result', { type: 'result', subtype: 'success' });
  dbApi.openMissionTurn(child);
  assert.equal((await detail(lead)).state, 'working');
  dbApi.insertEvent(child, 'result', { type: 'result', subtype: 'success' });
  const job = await detail(lead);
  assert.equal(job.state, 'done');
  assert.equal(job.lastOutcome.outcome, 'done');
  assert.deepEqual(job.progress, { done: 0, total: 0 });
  dbApi.finishMission(child, 'terminated', 0, 'killed');
  assert.equal((await detail(child)).state, 'done');
  dbApi.setMissionLastOutcome(child, 'no_conclusion', null);
  assert.equal((await detail(child)).state, 'no_conclusion');
});

test('a failed delegation or a failed pilot alone has no conclusion', async () => {
  const lead = mission('Investigate failure');
  const child = mission('Check', lead);
  dbApi.finishMission(lead, 'completed', 0);
  dbApi.finishMission(child, 'failed', 1);
  assert.equal((await detail(lead)).state, 'no_conclusion');
  const alone = mission('Interrupted');
  dbApi.finishMission(alone, 'failed', 1);
  assert.equal((await detail(alone)).state, 'no_conclusion');
});

test('a restart preserves completed work when the pilot is terminated or marked failed', async () => {
  const terminated = mission('Orphan');
  const failed = mission('Zombie');
  for (const id of [terminated, failed]) {
    dbApi.insertEvent(id, 'result', { type: 'result', subtype: 'success' });
    dbApi.updateTaskStatus(task('Ship', id), 'DONE', { doneComment: 'Shipped' });
    assert.equal((await detail(id)).state, 'done');
  }
  await host.stop();
  dbApi.finishMission(terminated, 'terminated', 0, 'crash');
  const keep = new Set(dbApi.listRunningMissions().map(m => m.id).filter(id => id !== failed));
  const zombies = dbApi.markZombiesAsFailed(keep);
  host = await start();
  assert.deepEqual(zombies.map(m => m.id), [failed]);
  for (const id of [terminated, failed]) {
    const job = await detail(id);
    assert.equal(job.state, 'done');
    assert.equal(job.lastOutcome.outcome, 'done');
    assert.deepEqual(job.progress, { done: 1, total: 1 });
  }
});

test('twenty queued jobs cannot hide a blocked job in the overview', async () => {
  const ownerUserId = account('waiting-room');
  for (let i = 0; i < 20; i++) dbApi.createTask(randomUUID(), 'Queued', 'coder', { ownerUserId });
  const id = randomUUID();
  dbApi.createTask(id, 'Needs attention', 'coder', { ownerUserId });
  dbApi.updateTaskStatus(id, 'BLOCKED', { blockedReason: 'Missing input' });
  const { jobs } = await (await host.request('/jobs', ownerUserId)).json() as { jobs: Job[] };
  assert.equal(jobs.length, 20);
  assert.equal(jobs[0]?.id, 'task:' + id);
  assert.equal(jobs[0]?.state, 'blocked');
});

for (const status of ['DONE', 'BLOCKED', 'IN_PROGRESS'] as const) {
  test('the overview includes recent ' + status + ' work behind a long queue', async () => {
    const owner = account('overview-' + status.toLowerCase());
    const add = (title: string, created: number, changed: number, state: 'DONE' | 'BLOCKED' | 'IN_PROGRESS' | 'PENDING') => {
      const id = randomUUID();
      dbApi.createTask(id, title, 'coder', { ownerUserId: owner });
      if (state !== 'PENDING') dbApi.updateTaskStatus(id, state, { doneComment: 'Report' });
      db.prepare('UPDATE tasks SET created_at = ?, status_changed_at = ? WHERE id = ?').run(created, changed, id);
      return 'task:' + id;
    };
    for (let i = 1; i <= 40; i++) add('Old ' + i, i, 100 + i, status === 'IN_PROGRESS' ? 'PENDING' : status);
    const recent = add('Recent', 41, 200, status);
    // The last status change can belong to a task created long ago.
    const latest = status === 'IN_PROGRESS' ? recent : add('Just changed', 0, 201, status);
    const { jobs } = await (await host.request('/jobs', owner)).json() as { jobs: Job[] };
    assert.equal(jobs.length, 20);
    assert.equal(jobs[0]?.id, latest);
    assert.ok(jobs.some(j => j.id === recent));
  });
}

test('a blocked task, a fresh plugin instance, a completion and a pending approval', async () => {
  const id = task('Deploy');
  dbApi.updateTaskStatus(id, 'BLOCKED', { blockedReason: 'Missing domain' });
  const blocked = await detail(id, 'task');
  assert.equal(blocked.state, 'blocked');
  assert.equal(blocked.lastOutcome.reason, 'Missing domain');
  await host.stop();
  assert.equal(getMcp('timon-jobs'), null);
  host = await start();
  assert.deepEqual(await detail(id, 'task'), blocked);
  dbApi.updateTaskStatus(id, 'DONE', { doneComment: 'Delivered' });
  const done = await detail(id, 'task');
  assert.equal(done.state, 'done');
  assert.equal(done.lastOutcome.outcome, 'done');
  assert.deepEqual(done.progress, { done: 1, total: 1 });
  dbApi.createChainApproval({ id: randomUUID(), rootTaskId: id, taskId: id, stepId: 'deploy', iteration: 1 });
  const approval = await detail(id, 'task');
  assert.equal(approval.state, 'waiting');
  assert.equal(approval.actions[0]?.kind, 'step');
});

test('a mission reaches just job_status through the relay as its own account', async () => {
  const target = mission('Check status');
  dbApi.openMissionTurn(target);
  const server = getMcp('timon-jobs');
  assert.deepEqual(server?.transport, { type: 'plugin', plugin_id: 'jobs', path: '/mcp' });
  for (const owner of [ada, bob]) {
    const caller = mission('Orchestrator', undefined, undefined, owner);
    issueMissionApiToken(caller);
    const relay = mcpRelayLaunchTarget({ id: 'timon-jobs', url: 'plugin:' + JSON.stringify(['jobs', '/mcp']) },
      { agent: 'pilot', missionId: caller }, { port: host.port });
    assert.ok(relay);
    const post = async (body: unknown) => {
      const res = await fetch(relay.url, { method: 'POST', headers: { ...relay.headers, 'content-type': 'application/json' }, body: JSON.stringify(body) });
      assert.equal(res.status, 200);
      const data = await res.json() as { error?: unknown; result: { tools: { name: string }[]; isError: boolean; content: { text: string }[] } };
      assert.ok(!data.error, JSON.stringify(data.error));
      return data.result;
    };
    await post(rpc('initialize', { protocolVersion: '2025-06-18' }));
    assert.deepEqual((await post(rpc('tools/list'))).tools.map(t => t.name), ['job_status']);
    const result = await post(tool('mission:' + target));
    assert.equal(result.isError, owner === bob);
    if (owner === ada) assert.equal((JSON.parse(result.content[0]!.text) as Job).state, 'working');
  }
});
