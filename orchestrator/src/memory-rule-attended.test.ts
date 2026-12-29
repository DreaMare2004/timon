/**
 * A memory rule limited to attended missions (`attended_only`): it reaches the
 * missions a person takes part in, never a Kanban task, a routine or a
 * delegated mission; its removal resets only the agents it may have reached;
 * the curation keeps the restriction; the API, the CLI and the MCP tool carry it.
 */
import './test-home.js';
import '../tests/helpers/paid-license.js';
import '../tests/helpers/no-load-gate.js';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { after, test } from 'node:test';
import express from 'express';
import { cli, session, withDaemon } from '../tests/helpers/mcp-cli-parity.js';

process.env.TIMON_WAKE_SWEEP_MS = '100';

const { until } = await import('../tests/helpers/fake-cli.js');
const { witnessCli } = await import('../tests/helpers/witness-cli.js');
const { collectMemoryInjection, isAutonomousMission, killAgent, loadConfig, resolveSpawnResume, spawnAgent, upsertAgent } = await import('./agent.js');
const { registerDialect, registerProfile } = await import('./backends/registry.js');
const { db, dbApi } = await import('./db.js');
const { applyBackfillDecisions } = await import('./memory-backfill.js');
const { addMemoryRule, MemoryRuleError } = await import('./memory-rule-add.js');
const { applyCuration } = await import('./memory-synthesize.js');
const { createDaemonAuthMiddleware } = await import('./plugins-bundled/http/auth.js');
const { buildInjections } = await import('./prompt-injections.js');
const { startWake } = await import('./wake.js');
const { registerRoutes } = await import('../../plugins/memory/src/routes.js');
const { useTimon } = await import('../../plugins/memory/src/timon.js');
const { systemApi } = await import('../tests/helpers/system-api.js');
useTimon(await systemApi('memory'));

/* A provider whose sessions any mission can resume: what a wake needs to carry on a chat. */
const BACKEND = 'attended-rule-global';
const CLI_PATH = witnessCli(tmpdir());
const prompts: string[] = [];
const removals = [
  registerDialect(BACKEND, BACKEND, {
    defaultCmd: CLI_PATH, persistentProcess: true, finishMissionOnExit: false,
    sessionResumable: true, sessionStore: 'global', permissionModel: 'none', rateLimitReporting: 'none', hostedConnectors: false,
    async buildSpawn(opts) {
      prompts.push(opts.systemPrompt);
      return { cmd: CLI_PATH, args: [], cwd: opts.cfg.cwd, initialStdin: null };
    },
    writeUserInput() {},
    parseLine() { return []; },
    extractSessionId() { return null; },
  }),
  registerProfile(BACKEND, {
    id: BACKEND, dialect: BACKEND, label: BACKEND, vendor: 'Test', custom: true,
    defaultModel: 'witness', models: [{ slug: 'witness', label: 'Witness' }],
  }),
];

const TOKEN = 'memory-rule-attended-token';
const app = express();
app.use(createDaemonAuthMiddleware({ token: TOKEN, required: true }));
app.use(express.json());
registerRoutes(app);
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
after(() => {
  server.closeAllConnections();
  server.close();
  for (const remove of removals) remove();
});

async function call(method: string, path: string, body?: unknown): Promise<{ status: number; body: Record<string, unknown> }> {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: { 'content-type': 'application/json', authorization: `Bearer ${TOKEN}` },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return { status: res.status, body: await res.json() as Record<string, unknown> };
}

function newAgent(config: { project?: string; role?: string } = {}): string {
  const name = `att-${randomUUID().slice(0, 8)}`;
  upsertAgent({ name, system_prompt: 'Test agent.',
    config: { cwd: tmpdir(), backend: BACKEND, skills: [], mcp_servers: [], memory_scope: 'NONE', ...config } });
  return name;
}

type Source = { channel: string; meta?: Record<string, unknown> };

/** A mission of the agent as its launcher writes it. */
function missionOf(agent: string, source?: Source, opts: { session?: string; owner?: string } = {}): string {
  const id = randomUUID();
  dbApi.createMission(id, agent, 'work', source, opts.owner ?? null);
  if (opts.session) dbApi.setMissionSession(id, opts.session);
  return id;
}

const DELEGATED: Source = { channel: 'agent', meta: { parent_mission_id: 'p', parent_agent: 'pilot.main' } };
const UNATTENDED: Source[] = [
  { channel: 'dispatcher', meta: { task_id: 't' } },
  { channel: 'routine' },
  { channel: 'wake', meta: { parent_agent: 'pilot.main' } },
  { channel: 'workflow' },
  DELEGATED,
];
const ATTENDED: (Source | undefined)[] = [undefined, { channel: 'chat' }, { channel: 'telegram' }];

const recalled = (agent: string, missionId: string, text = ''): string[] =>
  collectMemoryInjection(agent, loadConfig(agent), text, null, dbApi.missionAttended(missionId)).rules.map((r) => r.text);

for (const tier of ['normal', 'core']) {
  for (const scope of ['agent', 'project', 'role', 'global']) {
    test(`a ${tier} ${scope} rule limited to attended missions reaches them alone, one without the limit reaches all`, () => {
      const project = `att-${randomUUID().slice(0, 6)}`;
      const role = `att-role-${tier}`;
      const agent = newAgent({ project, role });
      const always = addMemoryRule({ scope, agent, project, role, tier, text: 'zebra always' });
      const limited = addMemoryRule({ scope, agent, project, role, tier, text: 'zebra limited', attended_only: true });
      // With words that match (full-text search) and without any (most recent rules).
      for (const words of ['zebra', '']) {
        for (const source of ATTENDED) {
          assert.deepEqual(recalled(agent, missionOf(agent, source), words).sort(), [always.text, limited.text], JSON.stringify(source));
        }
        for (const source of UNATTENDED) {
          assert.deepEqual(recalled(agent, missionOf(agent, source), words), [always.text], JSON.stringify(source));
        }
      }
      // A role or global rule would reach the agents of the other tests.
      for (const rule of [always, limited]) dbApi.deleteRule(rule.id);
    });
  }
}

test('attended-only rules never take the place of the others in an unattended mission', () => {
  const agent = newAgent();
  const kept = addMemoryRule({ scope: 'agent', agent, text: 'giraffe kept' });
  for (let i = 0; i < 40; i++) addMemoryRule({ scope: 'agent', agent, text: `giraffe limited ${i}`, attended_only: true });
  assert.deepEqual(recalled(agent, missionOf(agent, { channel: 'routine' }), 'giraffe'), [kept.text]);
});

test('a mission is attended once a person wrote in it, a Kanban task never is', () => {
  const agent = newAgent();
  for (const source of UNATTENDED) {
    const id = missionOf(agent, source);
    assert.equal(dbApi.missionAttended(id), false, source.channel);
    dbApi.markMissionUserEngaged(id);
    const task = source.channel === 'dispatcher' || source.channel === 'routine';
    assert.equal(dbApi.missionAttended(id), !task, `${source.channel}, joined`);
  }
  assert.equal(dbApi.missionAttended(missionOf(agent, { channel: 'plugin:x' }, { owner: 'plugin:x' })), false, 'plugin job');
  assert.equal(dbApi.missionAttended(randomUUID()), false, 'unknown mission');
  // The machine channels of the permission checks: none of them reads as attended.
  for (const channel of ['recovery', 'verification', 'verification-loop', 'pipeline', 'librarian', 'doc', 'routine', 'dispatcher', 'wake']) {
    assert.ok(isAutonomousMission({ source_channel: channel, task_id: null }));
    assert.equal(dbApi.missionAttended(missionOf(agent, { channel })), false, channel);
  }
});

test('the prompt a launch sends, and the view of it, follow the mission', async () => {
  const agent = newAgent();
  addMemoryRule({ scope: 'agent', agent, text: 'offer the user a handoff', attended_only: true });
  addMemoryRule({ scope: 'agent', agent, text: 'run the targeted tests' });
  const started: string[] = [];
  const sent = async (source?: Source, userEngaged?: boolean): Promise<string> => {
    started.push(await spawnAgent(agent, 'Do it.', source, { explicitResume: null, userEngaged }));
    return prompts.at(-1)!;
  };
  for (const source of ATTENDED) assert.match(await sent(source), /offer the user a handoff/);
  for (const source of [{ channel: 'dispatcher' }, { channel: 'routine' }, DELEGATED]) {
    const prompt = await sent(source);
    assert.doesNotMatch(prompt, /offer the user a handoff/, source.channel);
    assert.match(prompt, /run the targeted tests/, source.channel);
  }
  assert.match(await sent({ channel: 'wake' }, true), /offer the user a handoff/, 'a wake that carries on a chat');
  for (const id of started) killAgent(id, { source: 'test' });

  const shown = (mission: Parameters<typeof buildInjections>[2]) =>
    buildInjections(agent, '', mission).blocks.find((b) => b.id === 'memory')!.items.map((i) => i.label).sort();
  const row = dbApi.getMission(started[0]!)!;
  assert.deepEqual(shown({ ...row, attended: true }), ['agent', 'agent · attended only']);
  assert.deepEqual(shown({ ...row, attended: false }), ['agent']);
  assert.deepEqual(shown(null), ['agent', 'agent · attended only'], 'the agent in general');
});

test('a wake that resumes the chat of a person gets the rule from its first turn, another wake does not', { timeout: 30_000 }, async () => {
  const chatting = newAgent();
  const working = newAgent();
  for (const [agent, source] of [[chatting, undefined], [working, { channel: 'routine' }]] as const) {
    addMemoryRule({ scope: 'agent', agent, text: `handoff rule of ${agent}`, attended_only: true });
    dbApi.finishMission(missionOf(agent, source, { session: `sess-${agent}` }), 'completed', 0, null);
    // An answer to a question the agent asked wakes it.
    const pilot = missionOf('pilot.main');
    const asked = randomUUID();
    dbApi.enqueueMessage({ id: asked, fromMission: pilot, fromAgent: agent, toAgent: 'pilot.main', kind: 'request', payload: '{"text":"q"}' });
    dbApi.pickMessage(asked);
    dbApi.enqueueMessage({ id: randomUUID(), fromMission: pilot, fromAgent: 'pilot.main', toAgent: agent, kind: 'response', inReplyTo: asked, payload: '{"text":"a"}' });
  }
  const wakeOf = (agent: string) => dbApi.listMissions(50, [agent]).find((m) => m.source_channel === 'wake');
  const before = prompts.length;
  const stop = startWake();
  try {
    await until(() => prompts.length >= before + 2, 'both wakes');
  } finally {
    stop();
  }
  const woken = prompts.slice(before).join('\n');
  assert.equal(dbApi.getMissionOrigin(wakeOf(chatting)!.id), 'user');
  assert.equal(dbApi.getMissionOrigin(wakeOf(working)!.id), 'agent');
  assert.match(woken, new RegExp(`handoff rule of ${chatting}`));
  assert.doesNotMatch(woken, new RegExp(`handoff rule of ${working}`));
  for (const agent of [chatting, working]) killAgent(wakeOf(agent)!.id, { source: 'test' });
});

test('removing an attended-only rule resets the agents a person talked to, and no other', async () => {
  const project = `att-${randomUUID().slice(0, 6)}`;
  const chatting = newAgent({ project });
  const working = newAgent({ project });
  const idle = newAgent({ project });
  missionOf(chatting, undefined, { session: 'sess-chat' });
  for (const source of UNATTENDED) missionOf(working, source, { session: 'sess-work' });
  // Read as the user's when it started, filed under a parent afterwards: its prompt had the rule.
  const filedLater = newAgent({ project });
  const child = missionOf(filedLater, { channel: 'plugin:x' }, { session: 'sess-filed', owner: 'u-person' });
  assert.equal(dbApi.missionAttended(child), true);
  dbApi.setMissionLineage(child, { parentMissionId: 'p' });
  assert.equal(dbApi.missionAttended(child), false);

  const reached = [chatting, filedLater].sort();
  const limited = addMemoryRule({ scope: 'project', project, text: 'limited', attended_only: true });
  assert.deepEqual((await call('DELETE', `/api/memory/rules/${limited.id}?dry_run=1`)).body.fresh_conversation, reached);
  assert.deepEqual((await call('DELETE', `/api/memory/rules/${limited.id}`)).body.fresh_conversation, reached);
  assert.equal(resolveSpawnResume(chatting, randomUUID(), undefined), null);
  assert.equal(resolveSpawnResume(working, randomUUID(), undefined), 'sess-work');

  const always = addMemoryRule({ scope: 'project', project, text: 'always' });
  assert.deepEqual((await call('DELETE', `/api/memory/rules/${always.id}`)).body.fresh_conversation, [chatting, working, idle, filedLater].sort());
});

test('PATCH: limiting a rule takes it away from every agent it reached, lifting the limit resets nobody', async () => {
  const agent = newAgent();
  missionOf(agent, { channel: 'routine' }, { session: `sess-${agent}` });
  const { id } = addMemoryRule({ scope: 'agent', agent, text: 'narrowed' });
  for (const attended_only of [1, 'true', null]) {
    const refused = await call('PATCH', `/api/memory/rules/${id}`, { attended_only });
    assert.equal(refused.status, 400, String(attended_only));
    assert.match(String(refused.body.error), /attended_only must be true or false/);
  }
  assert.equal(dbApi.getRule(id)!.attended_only, 0);

  const limited = await call('PATCH', `/api/memory/rules/${id}`, { attended_only: true });
  assert.equal(limited.body.attended_only, 1);
  assert.deepEqual(limited.body.fresh_conversation, [agent]);
  const lifted = await call('PATCH', `/api/memory/rules/${id}`, { attended_only: false });
  assert.equal(lifted.body.attended_only, 0);
  assert.deepEqual(lifted.body.fresh_conversation, []);
});

test('the curation keeps the restriction, and loses no rule of the unattended missions to it', () => {
  const project = `att-${randomUUID().slice(0, 6)}`;
  const add = (text: string, attended_only: boolean) => addMemoryRule({ scope: 'project', project, text, attended_only });
  const [limited, always] = [add('old limited', true), add('old always', false)];
  applyCuration([
    { action: 'supersede', targetId: limited.id, text: 'new limited' },
    { action: 'supersede', targetId: always.id, text: 'new always' },
    { action: 'new', text: 'brand new' },
  ], 'project', project, null, [limited, always], randomUUID());
  const audience = () => Object.fromEntries(dbApi.listRules({ project }).filter((r) => r.status === 'active').map((r) => [r.text, r.attended_only]));
  assert.deepEqual(audience(), { 'new limited': 1, 'new always': 0, 'brand new': 0 });

  const rules = dbApi.listRules({ project }).filter((r) => r.status === 'active');
  const idOf = (text: string) => rules.find((r) => r.text === text)!.id;
  applyBackfillDecisions([
    { id: idOf('new always'), action: 'merge', intoId: idOf('new limited') },
    { id: idOf('new limited'), action: 'merge', intoId: idOf('brand new') },
  ], rules, 'project', project, new Set([project]), randomUUID());
  assert.deepEqual(audience(), { 'new always': 0, 'brand new': 0 });
});

test('API: the limit is stored and listed, absent by default, refused when it is no boolean', async () => {
  const agent = newAgent();
  const post = (body: Record<string, unknown>) => call('POST', '/api/memory/rules', { scope: 'agent', agent, ...body });
  assert.equal((await post({ text: 'limited', attended_only: true })).status, 201);
  assert.equal((await post({ text: 'explicit', attended_only: false })).status, 201);
  assert.equal((await post({ text: 'default' })).status, 201);
  for (const attended_only of ['true', 1, {}]) {
    assert.equal((await post({ text: 'typo', attended_only })).status, 400, JSON.stringify(attended_only));
  }
  const { rules } = (await call('GET', `/api/memory/rules?agent=${agent}`)).body as { rules: { text: string; attended_only: number }[] };
  assert.deepEqual(Object.fromEntries(rules.map((r) => [r.text, r.attended_only])), { limited: 1, explicit: 0, default: 0 });
});

test('a duplicate with another audience is refused, and says which audience the rule in place has', () => {
  const agent = newAgent();
  const refusal = (text: string, attended_only: boolean): string => {
    try { addMemoryRule({ scope: 'agent', agent, text, attended_only }); } catch (err) {
      assert.ok(err instanceof MemoryRuleError && err.status === 409);
      return err.message;
    }
    return assert.fail('inserted');
  };
  addMemoryRule({ scope: 'agent', agent, text: 'always' });
  addMemoryRule({ scope: 'agent', agent, text: 'limited', attended_only: true });
  assert.match(refusal('always', true), /on this scope, for every mission — nothing inserted/);
  assert.match(refusal('limited', false), /on this scope, for attended missions only — nothing inserted/);
  assert.match(refusal('limited', true), /on this scope — nothing inserted/);
});

test('a rule stored before the column existed stays a rule for every mission', () => {
  const agent = newAgent();
  db.prepare(`INSERT INTO memory_rules (scope, agent, kind, text, created_at) VALUES ('agent', ?, 'pitfall', 'older', 1)`).run(agent);
  assert.deepEqual(recalled(agent, missionOf(agent, { channel: 'routine' })).filter((t) => t === 'older'), ['older']);
});

const env = { TIMON_API_TOKEN: TOKEN };

test('timon memory rule add --attended-only: saved, announced and listed', async () => {
  const agent = newAgent();
  const added = await cli(base, ['memory', 'rule', 'add', '--attended-only', 'offer', 'a', 'handoff', '--agent', agent], env);
  assert.equal(added.code, 0, added.out);
  assert.match(added.out, /saved \(agent, attended missions only\)\n {2}offer a handoff\n/);
  const plain = await cli(base, ['memory', 'rule', 'add', 'plain rule', '--agent', agent], env);
  assert.match(plain.out, /saved \(agent\)\n/);
  assert.deepEqual(Object.fromEntries(dbApi.listRules({ agent }).map((r) => [r.text, r.attended_only])), { 'offer a handoff': 1, 'plain rule': 0 });

  const listed = await cli(base, ['memory', 'rule', 'list', '--agent', agent], env);
  assert.match(listed.out, /pitfall \[attended only\]\n {2}offer a handoff/);
  assert.match(listed.out, /pitfall\n {2}plain rule/);
});

test('memory_rule_add with attended_only, then memory_rule_list', async () => {
  const agent = newAgent();
  const tool = (name: string, args: Record<string, unknown>) => ({ method: 'tools/call', params: { name, arguments: args } });
  const run = async (name: string, args: Record<string, unknown>): Promise<unknown> => {
    const [reply] = await session(base, [tool(name, args)], false, { ...env, TIMON_AGENT: agent });
    assert.ok(!reply?.result?.isError, JSON.stringify(reply));
    return JSON.parse(reply?.result?.content?.[0]?.text ?? 'null');
  };
  assert.equal((await run('memory_rule_add', { text: 'offer a handoff', attended_only: true }) as { attended_only: number }).attended_only, 1);
  const rules = await run('memory_rule_list', {}) as { text: string; attended_only: number }[];
  assert.deepEqual(rules.map((r) => [r.text, r.attended_only]), [['offer a handoff', 1]]);

  // Without the option, the request is the one it always was.
  await withDaemon(async (daemon, seen) => {
    await session(daemon, [tool('memory_rule_add', { text: 'plain', agent })]);
    assert.ok(!('attended_only' in seen.find((r) => r.method === 'POST')!.body));
  }, { status: 201, body: { ok: true, rule: { id: 1 } } });
});
