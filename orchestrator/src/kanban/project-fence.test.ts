/**
 * TODO #1265 — a mission of an agent attached to a project changes, closes and
 * deletes only that project's tasks. On 29/11/2026 another project's
 * orchestrator put 23 tasks of `timon` back in the queue; the same calls are
 * replayed here and refused, while the board, the operator, the main agent,
 * an agent of the project and a series pilot keep their gestures.
 */
import { createTestAccount } from '../../tests/helpers/accounts.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import express from 'express';
process.env.TIMON_HOME = mkdtempSync(join(tmpdir(), 'timon-project-fence-'));
await import('../../tests/helpers/paid-license.js');
await import('../../tests/helpers/claude-provider.js');

process.env.TIMON_RESOURCE_GUARD_ENABLED = '0';
const { db, dbApi } = await import('../db.js');
const { agentDir } = await import('../paths.js');
const { issueMissionApiToken } = await import('../users/api-tokens.js');
const { createDaemonAuthMiddleware } = await import('../plugins-bundled/http/auth.js');
await import('../../tests/helpers/board.js');
const { registerRoutes: kanban } = await import('../../../plugins/kanban/src/routes.js');
const { registerRoutes: kanbanCode } = await import('../../../plugins/kanban-code/src/routes.js');
const { registerAttachmentRoutes } = await import('../../../plugins/kanban/src/attachment-routes.js');
type UserRow = import('../db.js').UserRow;

const OPERATOR = 'operator-test-token';
const home = process.env.TIMON_HOME;
for (const [name, config] of Object.entries({
  _main: { role: 'orchestrator' },
  'acme.main': { project: 'acme', role: 'orchestrator' },
  'timon.main': { project: 'timon', role: 'orchestrator' },
  'timon.coder': { project: 'timon' },
  'acme.coder': { project: 'acme' },
  helper: {},
})) {
  mkdirSync(agentDir(name), { recursive: true });
  writeFileSync(join(agentDir(name), 'system-prompt.md'), 'test');
  writeFileSync(join(agentDir(name), 'config.json'), JSON.stringify({ cwd: home, ...config }));
}
const owner = createTestAccount(dbApi, { email: 'owner@example.test', name: 'Owner', passwordHash: 'x', isSuperadmin: true });

function caller(agent: string) {
  const id = randomUUID();
  dbApi.createMission(id, agent, 'project fence test', undefined, owner.id);
  return { id, agent, bearer: issueMissionApiToken(id) };
}

function seed(agent = 'timon.coder', opts: { project?: string; creatorMissionId?: string } = {}): string {
  const id = randomUUID();
  dbApi.createTask(id, 'fence witness', agent, { ownerUserId: owner.id, type: 'research', ...opts });
  return id;
}

const daemonAuth = createDaemonAuthMiddleware({ token: OPERATOR, required: true });
const app = express();
// A browser session cannot be forged through the daemon middleware without a
// login: the header stands for one, every other call goes through the real check.
app.use((req, res, next) => {
  if (req.header('x-test-session') !== '1') { daemonAuth(req, res, next); return; }
  req.auth = { kind: 'session', user: dbApi.getUserById(owner.id) as UserRow, isSuperadmin: true };
  next();
});
app.use(express.json({ limit: '2mb' }));
kanban(app);
kanbanCode(app);
registerAttachmentRoutes(app);
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
test.after(() => { server.closeAllConnections(); server.close(); });

type As = string | { session: true } | null;
async function call(method: string, path: string, body: unknown, as: As) {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (typeof as === 'string') headers.authorization = `Bearer ${as}`;
  else if (as) headers['x-test-session'] = '1';
  return fetch(base + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
}

async function assertCrossProject(r: Response, agent: string, taskProject: string): Promise<void> {
  assert.equal(r.status, 403);
  const json = (await r.json()) as { code: string; error: string; params?: Record<string, string> };
  assert.equal(json.code, 'task_other_project');
  assert.match(json.error, new RegExp(`agent "${agent.replace('.', '\\.')}" belongs to project`));
  assert.match(json.error, taskProject ? new RegExp(`belongs to project "${taskProject}"$`) : /belongs to no project$/);
}

test('an agent of another project is refused: update, status, close, delete, nothing written', async () => {
  const acme = caller('acme.main');
  const id = seed();
  dbApi.updateTaskStatus(id, 'BLOCKED', { blockedReason: 'waiting' });
  await assertCrossProject(await call('PUT', `/api/tasks/${id}`, { status: 'PENDING' }, acme.bearer), 'acme.main', 'timon');
  await assertCrossProject(await call('PUT', `/api/tasks/${id}`, { priority: 5 }, acme.bearer), 'acme.main', 'timon');
  await assertCrossProject(await call('POST', '/api/tasks/close', { id, outcome: 'done', comment: 'not mine' }, acme.bearer), 'acme.main', 'timon');
  await assertCrossProject(await call('POST', '/api/tasks/close', { id, outcome: 'failed', reason: 'not mine' }, acme.bearer), 'acme.main', 'timon');
  await assertCrossProject(await call('DELETE', `/api/tasks/${id}`, undefined, acme.bearer), 'acme.main', 'timon');
  const task = dbApi.getTask(id);
  assert.equal(task?.status, 'BLOCKED');
  assert.equal(task?.priority, 3);
  assert.ok(dbApi.listAuditLog(50).some((row) => row.action === 'task.cross_project_denied' && row.target?.includes(id)));
});

test('the other writes of a task are refused across projects too', async () => {
  const acme = caller('acme.coder');
  const id = seed();
  const refused = [
    ['POST', `/api/tasks/${id}/mark-merged`, { sha: 'abcdef1234567' }],
    ['POST', `/api/tasks/${id}/attach-series`, { series: 'current' }],
    ['POST', `/api/tasks/${id}/merged-sha`, { sha: 'abcdef1234567' }],
    ['POST', `/api/tasks/${id}/worktree`, {}],
    ['DELETE', `/api/tasks/${id}/worktree`, undefined],
    ['POST', `/api/tasks/${id}/worktree/detach`, {}],
    ['POST', `/api/tasks/${id}/attachments`, { name: 'note.txt', data: Buffer.from('x').toString('base64') }],
  ] as const;
  for (const [method, path, body] of refused) {
    await assertCrossProject(await call(method, path, body, acme.bearer), 'acme.coder', 'timon');
  }
  assert.equal(dbApi.getTask(id)?.merged_commit_sha ?? null, null);
});

test('the explicit project of a task wins over its agent', async () => {
  const id = seed('helper', { project: 'timon' });
  await assertCrossProject(await call('PUT', `/api/tasks/${id}`, { priority: 4 }, caller('acme.main').bearer), 'acme.main', 'timon');
  assert.equal((await call('PUT', `/api/tasks/${id}`, { priority: 4 }, caller('timon.main').bearer)).status, 200);
});

test('a task with no project is refused to an attached agent, allowed to an unattached one', async () => {
  const id = seed('helper');
  await assertCrossProject(await call('PUT', `/api/tasks/${id}`, { priority: 4 }, caller('timon.main').bearer), 'timon.main', '');
  assert.equal((await call('PUT', `/api/tasks/${id}`, { priority: 4 }, caller('helper').bearer)).status, 200);
});

test('an agent of the same project goes through: update, status, close, delete', async () => {
  const lead = caller('timon.main');
  const id = seed();
  assert.equal((await call('PUT', `/api/tasks/${id}`, { priority: 4, status: 'BLOCKED', blocked_reason: 'held' }, lead.bearer)).status, 200);
  assert.equal(dbApi.getTask(id)?.priority, 4);
  assert.equal((await call('PUT', `/api/tasks/${id}`, { status: 'PENDING' }, lead.bearer)).status, 200);
  assert.equal((await call('POST', '/api/tasks/close', { id, outcome: 'done', comment: 'done here' }, lead.bearer)).status, 200);
  assert.equal(dbApi.getTask(id)?.status, 'DONE');
  const other = seed();
  assert.equal((await call('DELETE', `/api/tasks/${other}`, undefined, lead.bearer)).status, 200);
  assert.equal(dbApi.getTask(other), undefined);
});

test('the main agent, the operator and a browser session go through across projects', async () => {
  const id = seed('acme.coder');
  assert.equal((await call('PUT', `/api/tasks/${id}`, { priority: 2 }, caller('_main').bearer)).status, 200);
  assert.equal((await call('PUT', `/api/tasks/${id}`, { priority: 1 }, OPERATOR)).status, 200);
  assert.equal((await call('PUT', `/api/tasks/${id}`, { priority: 5 }, { session: true })).status, 200);
  assert.equal(dbApi.getTask(id)?.priority, 5);
  assert.equal((await call('DELETE', `/api/tasks/${id}`, undefined, { session: true })).status, 200);
});

test('an operator token claiming a mission is held to that mission\'s project', async () => {
  const id = seed();
  const acme = caller('acme.main');
  const r = await fetch(`${base}/api/tasks/${id}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${OPERATOR}`, 'X-TIMON-Mission': acme.id },
    body: JSON.stringify({ priority: 1 }),
  });
  await assertCrossProject(r, 'acme.main', 'timon');
});

test('the series pilot keeps its tasks in another project', async () => {
  const pilot = caller('acme.main');
  const id = seed('timon.coder', { creatorMissionId: pilot.id });
  assert.equal((await call('PUT', `/api/tasks/${id}`, { priority: 2 }, pilot.bearer)).status, 200);
  // Its wake mission, a new one, still pilots through its agent.
  assert.equal((await call('PUT', `/api/tasks/${id}`, { priority: 1 }, caller('acme.main').bearer)).status, 200);
  await assertCrossProject(await call('PUT', `/api/tasks/${id}`, { priority: 4 }, caller('acme.coder').bearer), 'acme.coder', 'timon');
});

test('a mission closes its own task whatever its project', async () => {
  const runner = caller('acme.coder');
  const id = seed('timon.coder');
  dbApi.assignTaskMission(id, runner.id);
  const r = await call('POST', '/api/tasks/close', { outcome: 'done', comment: 'mine' }, runner.bearer);
  assert.equal(r.status, 200);
  assert.equal(dbApi.getTask(id)?.status, 'DONE');
});

test('a chain delete stops at a task of another project', async () => {
  const lead = caller('timon.main');
  const root = seed();
  const foreign = seed('acme.coder');
  db.prepare('UPDATE tasks SET verification_root_id = ? WHERE id = ?').run(root, foreign);
  const r = await call('DELETE', `/api/tasks/${root}?chain=1`, undefined, lead.bearer);
  assert.equal(r.status, 403);
  assert.ok(dbApi.getTask(root));
  assert.ok(dbApi.getTask(foreign));
});

test('anonymous is refused before anything', async () => {
  const id = seed();
  const r = await fetch(`${base}/api/tasks/${id}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ priority: 1 }) });
  assert.equal(r.status, 401);
  assert.equal((await fetch(`${base}/api/tasks/${id}`, { method: 'DELETE' })).status, 401);
  assert.equal(dbApi.getTask(id)?.priority, 3);
});

test('reads stay open across projects', async () => {
  const id = seed();
  assert.equal((await call('GET', `/api/tasks/${id}`, undefined, caller('acme.main').bearer)).status, 200);
  const list = await call('GET', '/api/tasks?project=timon', undefined, caller('acme.main').bearer);
  assert.equal(list.status, 200);
});
