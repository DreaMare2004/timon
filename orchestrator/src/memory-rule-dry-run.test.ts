/**
 * The preview of a memory rule's removal (`DELETE /api/memory/rules/:id?dry_run=1`,
 * `memory_rule_rm` with `dry_run`, `timon memory rule rm --dry-run`): it names
 * the agents the removal would fence, writes nothing, answers only a caller
 * who may delete the rule, and a value it does not know never deletes.
 */
import './test-home.js';
import '../tests/helpers/paid-license.js';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import express from 'express';
import type { RequestAuth } from './users/identity.js';
import { cli, session, withDaemon } from '../tests/helpers/mcp-cli-parity.js';

const { createTestAccount, grantTestPermissions } = await import('../tests/helpers/accounts.js');
const { dbApi } = await import('./db.js');
const { AGENTS_DIR } = await import('./paths.js');
const { createProject } = await import('./projects.js');
const { createDaemonAuthMiddleware } = await import('./plugins-bundled/http/auth.js');
const { registerProjectMembershipSource } = await import('./users/project-access.js');
const { createProjectSharingGate } = await import('./users/sharing-gate.js');
const { registerRoutes } = await import('../../plugins/memory/src/routes.js');
const { useTimon } = await import('../../plugins/memory/src/timon.js');
const { systemApi } = await import('../tests/helpers/system-api.js');
useTimon(await systemApi('memory'));

const TOKEN = 'memory-rule-dry-run-token';

const account = (name: string) => {
  const created = createTestAccount(dbApi, { email: `dry-run-${name}@test.local`, name, passwordHash: 'unused' });
  grantTestPermissions(dbApi, created.id, ['agents:read', 'agents:manage', 'projects:manage']);
  return created;
};
const owner = account('owner');
const reader = account('reader');
const outsider = account('outsider');

for (const slug of ['x', 'y']) {
  createProject(slug, { name: slug, cwd: mkdtempSync(join(tmpdir(), `timon-dry-run-${slug}-`)) });
  dbApi.setProjectOwner(slug, owner.id);
}
for (const [name, project, role] of [['x.coder', 'x', 'coder'], ['x.reviewer', 'x', 'reviewer'], ['y.coder', 'y', 'coder']] as const) {
  mkdirSync(join(AGENTS_DIR, name), { recursive: true });
  writeFileSync(join(AGENTS_DIR, name, 'config.json'), JSON.stringify({ project, role }));
}
const AGENTS = ['x.coder', 'x.reviewer', 'y.coder'];
registerProjectMembershipSource('dry-run-team', (userId) => (userId === reader.id ? [{ project: 'x', role: 'reader' }] : []));

const accounts = { reader, outsider };
const app = express();
app.use((req, res, next) => {
  const who = accounts[req.header('x-test-who') as keyof typeof accounts];
  if (!who) { createDaemonAuthMiddleware({ token: TOKEN, required: true })(req, res, next); return; }
  req.auth = { kind: 'session', user: who, isSuperadmin: false } satisfies RequestAuth;
  next();
});
app.use(createProjectSharingGate());
registerRoutes(app);
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
after(() => { server.closeAllConnections(); server.close(); });

type Caller = 'operator' | 'anonymous' | keyof typeof accounts;
async function remove(id: number | string, query = '', who: Caller = 'operator'): Promise<{ status: number; body: Record<string, unknown> }> {
  const headers: Record<string, string> = who === 'operator' ? { authorization: `Bearer ${TOKEN}` } : who === 'anonymous' ? {} : { 'x-test-who': who };
  const res = await fetch(`${base}/api/memory/rules/${id}${query}`, { method: 'DELETE', headers });
  return { status: res.status, body: await res.json() as Record<string, unknown> };
}

const fences = () => AGENTS.map((agent) => dbApi.agentSessionFence(agent));
const auditOf = (id: number) => dbApi.listMemoryAudit({}).filter((line) => line.rule_id === id);

const SCOPES = [
  { rule: { scope: 'agent', agent: 'x.coder' }, reached: ['x.coder'] },
  { rule: { scope: 'project', project: 'x' }, reached: ['x.coder', 'x.reviewer'] },
  { rule: { scope: 'role', role: 'coder' }, reached: ['x.coder', 'y.coder'] },
  { rule: { scope: 'global' }, reached: AGENTS },
  { rule: { scope: 'project', project: 'without-agents' }, reached: [] },
];

for (const { rule, reached } of SCOPES) {
  test(`${JSON.stringify(rule)}: the preview names the agents the removal fences, and writes nothing`, async () => {
    const id = dbApi.insertRule({ ...rule, kind: 'pitfall', text: `previewed ${JSON.stringify(rule)}` });
    dbApi.logMemoryAudit({ scope: rule.scope, action: 'add', ruleId: id, candidateText: 'kept by the preview' });
    const stored = dbApi.getRule(id);
    const before = { fences: fences(), audit: auditOf(id) };

    for (const query of ['?dry_run=1', '?dry_run=true']) {
      const preview = await remove(id, query);
      assert.equal(preview.status, 200, query);
      assert.deepEqual(preview.body, { ok: true, dry_run: true, rule: { ...stored }, fresh_conversation: reached }, query);
    }
    assert.deepEqual(dbApi.getRule(id), stored);
    assert.deepEqual({ fences: fences(), audit: auditOf(id) }, before);

    const removed = await remove(id);
    assert.equal(removed.status, 200);
    assert.deepEqual(removed.body.fresh_conversation, reached);
    assert.equal(dbApi.getRule(id), undefined);
  });
}

test('a dry_run that is neither yes nor no is refused, and the rule stays', async () => {
  const id = dbApi.insertRule({ scope: 'agent', agent: 'x.coder', kind: 'pitfall', text: 'survives a typo' });
  const before = fences();
  for (const query of ['?dry_run=yes', '?dry_run=', '?dry_run=TRUE', '?dry_run=1&dry_run=1', '?dry_run[a]=1']) {
    const refused = await remove(id, query);
    assert.equal(refused.status, 400, query);
    assert.equal(refused.body.code, 'dry_run_invalid', query);
  }
  assert.ok(dbApi.getRule(id));
  assert.deepEqual(fences(), before);
});

test('dry_run=0 and dry_run=false delete, as no dry_run does', async () => {
  for (const query of ['?dry_run=0', '?dry_run=false']) {
    const id = dbApi.insertRule({ scope: 'agent', agent: 'x.coder', kind: 'pitfall', text: `deleted with ${query}` });
    const removed = await remove(id, query);
    assert.equal(removed.status, 200, query);
    assert.equal((removed.body.deleted as { id: number }).id, id, query);
    assert.equal(dbApi.getRule(id), undefined, query);
  }
});

test('the preview answers only a caller who may delete the rule', async () => {
  const id = dbApi.insertRule({ scope: 'project', project: 'x', kind: 'pitfall', text: 'secret of x' });
  assert.equal((await remove(id, '?dry_run=1', 'anonymous')).status, 401);
  const unseen = await remove(id, '?dry_run=1', 'outsider');
  assert.equal(unseen.status, 404);
  assert.equal(unseen.body.code, 'rule_not_found');
  const readOnly = await remove(id, '?dry_run=1', 'reader');
  assert.equal(readOnly.status, 403);
  assert.equal(readOnly.body.code, 'project_role_denied');
  for (const answer of [unseen, readOnly]) assert.ok(!JSON.stringify(answer.body).includes('secret of x'));
  assert.ok(dbApi.getRule(id));
});

test('the preview of a missing rule or a bad id answers as the removal does', async () => {
  const missing = await remove(999_999, '?dry_run=1');
  assert.equal(missing.status, 404);
  assert.equal(missing.body.code, 'rule_not_found');
  const invalid = await remove('abc', '?dry_run=1');
  assert.equal(invalid.status, 400);
  assert.equal(invalid.body.code, 'rule_id_invalid');
});

const PREVIEW = { ok: true, dry_run: true, rule: { id: 5, text: 'a rule' }, fresh_conversation: ['x.coder', 'y.coder'] };
const REMOVAL = { ok: true, deleted: { id: 5 }, fresh_conversation: ['x.coder'] };
const answering = (body: Record<string, unknown>) => ({ status: 200, body });

/** What `memory_rule_rm` returns to the agent, and the request it sent. */
async function tool(args: Record<string, unknown>, answer: Record<string, unknown>): Promise<{ result: Record<string, unknown>; urls: string[] }> {
  let out: { result: Record<string, unknown>; urls: string[] } | undefined;
  await withDaemon(async (daemon, seen) => {
    const [reply] = await session(daemon, [{ method: 'tools/call', params: { name: 'memory_rule_rm', arguments: args } }]);
    const urls = seen.filter((request) => request.method === 'DELETE').map((request) => request.url);
    out = { result: JSON.parse(reply?.result?.content?.[0]?.text ?? '{}') as Record<string, unknown>, urls };
  }, answering(answer));
  return out ?? assert.fail('no answer');
}

test('memory_rule_rm: dry_run asks for the preview and says the rule was not deleted', async () => {
  const { result, urls } = await tool({ id: 5, dry_run: true }, PREVIEW);
  assert.deepEqual(urls, ['/api/memory/rules/5?dry_run=1']);
  const { note, ...rest } = result;
  assert.deepEqual(rest, { dry_run: true, rule: PREVIEW.rule, fresh_conversation: PREVIEW.fresh_conversation });
  assert.match(String(note), /NOT deleted/);

  const nobody = await tool({ id: 5, dry_run: true }, { ...PREVIEW, fresh_conversation: [] });
  assert.deepEqual(nobody.result, { dry_run: true, rule: PREVIEW.rule, fresh_conversation: [] });
});

test('memory_rule_rm: without dry_run it deletes; a value that is no boolean is left for the daemon to refuse', async () => {
  for (const args of [{ id: 5 }, { id: 5, dry_run: false }]) {
    const { result, urls } = await tool(args, REMOVAL);
    assert.deepEqual(urls, ['/api/memory/rules/5']);
    assert.deepEqual(result.deleted, REMOVAL.deleted);
  }
  assert.deepEqual((await tool({ id: 5, dry_run: 'yes' }, REMOVAL)).urls, ['/api/memory/rules/5?dry_run=yes']);
});

test('timon memory rule rm --dry-run: previews wherever the flag stands', async () => {
  await withDaemon(async (daemon, seen) => {
    for (const argv of [['5', '--dry-run'], ['--dry-run', '5']]) {
      seen.length = 0;
      const { code, out } = await cli(daemon, ['memory', 'rule', 'rm', ...argv]);
      assert.equal(code, 0, out);
      assert.deepEqual(seen.map((request) => `${request.method} ${request.url}`), ['DELETE /api/memory/rules/5?dry_run=1']);
      assert.match(out, /dry run: rule #5 was not deleted/);
      assert.match(out, /would make these agents start a fresh conversation at their next mission: x\.coder, y\.coder/);
    }
  }, answering(PREVIEW));
  await withDaemon(async (daemon) => {
    const { out } = await cli(daemon, ['memory', 'rule', 'rm', '5', '--dry-run']);
    assert.match(out, /not deleted\ndeleting it would not affect the conversation of any agent/);
  }, answering({ ...PREVIEW, fresh_conversation: [] }));
});

test('timon memory rule rm: a plain removal is unchanged, a misspelt flag sends nothing', async () => {
  await withDaemon(async (daemon, seen) => {
    const removed = await cli(daemon, ['memory', 'rule', 'rm', '5']);
    assert.deepEqual(seen.map((request) => request.url), ['/api/memory/rules/5']);
    assert.match(removed.out, /rule #5 deleted/);
    // A daemon that predates the preview deletes the rule: the command says so.
    assert.match((await cli(daemon, ['memory', 'rule', 'rm', '5', '--dry-run'])).out, /^rule #5 deleted/);
    seen.length = 0;
    for (const argv of [['5', '--dryrun'], ['--dry-run'], []]) {
      const refused = await cli(daemon, ['memory', 'rule', 'rm', ...argv]);
      assert.equal(refused.code, 64, argv.join(' '));
      assert.match(refused.out, /usage: timon memory rule rm <id> \[--dry-run\]/);
    }
    assert.deepEqual(seen, []);
  }, answering(REMOVAL));
});
