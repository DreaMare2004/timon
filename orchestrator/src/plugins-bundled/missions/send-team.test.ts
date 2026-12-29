/**
 * `POST /api/agents/:id/send` from a mission whose agent is in a team (#649).
 *
 * The id is a MISSION id: the team gate used to read it as an agent name, and
 * refused every message a teamed mission sent. Real middleware, real mission
 * tokens and the real route, in the order of `kernel-boot.ts`: the message
 * reaches a mission of the same team, and a mission out of the team answers
 * exactly like one that does not exist.
 */
import '../../test-home.js';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import type { Dialect, NormalizedEvent } from '../../backends/types.js';

await import('../../../tests/helpers/paid-license.js');
// Members' missions start on any machine, fence or not: the team is under test.
await import('../../../tests/helpers/trusted-members.js');
process.env.TIMON_RESOURCE_GUARD_ENABLED = '0';

const { createDaemonAuthMiddleware } = await import('../http/auth.js');
const { registerRoutes: registerMissionRoutes } = await import('./routes.js');
const { dbApi } = await import('../../db.js');
const { AGENTS_DIR } = await import('../../paths.js');
const { killAgent } = await import('../../agent.js');
const { issueMissionApiToken } = await import('../../users/api-tokens.js');
const { createProjectSharingGate } = await import('../../users/sharing-gate.js');
const { createTeamGate } = await import('../../users/team-access.js');
const { registerDialect, registerProfile } = await import('../../backends/registry.js');
const { witnessCli } = await import('../../../tests/helpers/witness-cli.js');
const { createTestAccount } = await import('../../../tests/helpers/accounts.js');

const BACKEND = 'send-team-oneshot';
const WITNESS_CLI = witnessCli(tmpdir());
const SCRIPT = `
const out = (e) => console.log(JSON.stringify(e));
out({ type: 'system', payload: { subtype: 'init', session_id: 'send-team-session' } });
out({ type: 'result', payload: { subtype: 'success', is_error: false, result: 'ok' } });
setInterval(() => {}, 1000);
`;
const ONE_SHOT: Dialect = {
  defaultCmd: WITNESS_CLI, persistentProcess: false, finishMissionOnExit: false,
  sessionResumable: true, sessionStore: 'global', permissionModel: 'mcp-bridge', rateLimitReporting: 'none', hostedConnectors: false,
  async buildSpawn(opts) {
    return { cmd: WITNESS_CLI, args: ['-e', SCRIPT], cwd: opts.cfg.cwd, initialStdin: null, env: {} };
  },
  writeUserInput(proc, text) { proc.stdin.write(`${text.replace(/\n/g, ' ')}\n`); },
  parseLine(line) { return [JSON.parse(line) as NormalizedEvent]; },
  extractSessionId(event) { const payload = event.payload as { session_id?: string }; return payload.session_id ?? null; },
};
const disposers = [
  registerDialect('send-team-test', BACKEND, ONE_SHOT),
  registerProfile('send-team-test', {
    id: BACKEND, dialect: BACKEND, label: 'SendTeam', vendor: 'Test', custom: true,
    defaultModel: 'witness', models: [{ slug: 'witness', label: 'Witness' }],
  }),
];

const app = express();
app.use(createDaemonAuthMiddleware({ token: 'send-team-daemon-token', required: true }));
app.use(createProjectSharingGate());
app.use(createTeamGate());
app.use(express.json());
registerMissionRoutes(app);
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
const missions: string[] = [];
after(() => {
  server.close();
  for (const id of missions) killAgent(id, { source: 'test' });
  for (const dispose of disposers.reverse()) dispose();
});

const alice = createTestAccount(dbApi, { email: 'send-team-alice@test.local', name: 'Alice', passwordHash: 'unused' });
const bob = createTestAccount(dbApi, { email: 'send-team-bob@test.local', name: 'Bob', passwordHash: 'unused' });
const red = dbApi.createTeam(`tm-${randomUUID()}`, 'Red');
const blue = dbApi.createTeam(`tm-${randomUUID()}`, 'Blue');

function seedAgent(name: string, config: Record<string, unknown>): void {
  mkdirSync(join(AGENTS_DIR, name), { recursive: true });
  writeFileSync(join(AGENTS_DIR, name, 'system-prompt.md'), 'You are a witness.');
  writeFileSync(join(AGENTS_DIR, name, 'config.json'), JSON.stringify({
    backend: BACKEND, cwd: mkdtempSync(join(tmpdir(), 'timon-send-team-')),
    skills: [], mcp_servers: [], memory_scope: 'NONE', permission_mode: 'default', ...config,
  }));
}
seedAgent('pilot', {});
seedAgent('boss', { team: blue.id });
seedAgent('red-a', { team: red.id, reports_to: 'boss' });
seedAgent('red-b', { team: red.id });
seedAgent('blue-a', { team: blue.id });
seedAgent('free', {});

/** A mission between two turns, idle: the next message starts its CLI again. */
function mission(agent: string, opts: { owner?: string; pilot?: { id: string; agent: string } } = {}): string {
  const id = randomUUID();
  missions.push(id);
  dbApi.createMission(id, agent, 'hello', { channel: 'chat' }, opts.owner ?? alice.id);
  if (opts.pilot) dbApi.setMissionLineage(id, { parentMissionId: opts.pilot.id, parentAgent: opts.pilot.agent });
  dbApi.insertEvent(id, 'user', { type: 'user', message: { role: 'user', content: 'hello' } });
  return id;
}
const pilot = mission('pilot');
const caller = mission('red-a', { pilot: { id: pilot, agent: 'pilot' } });
const callerToken = issueMissionApiToken(caller);

type Reply = { status: number; json: Record<string, unknown> };
async function send(id: string, token: string | null, body: unknown = { input: 'status?' }, path = `/api/agents/${id}/send`): Promise<Reply> {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (token) headers.authorization = `Bearer ${token}`;
  const res = await fetch(`${base}${path}`, { method: 'POST', headers, body: JSON.stringify(body) });
  return { status: res.status, json: await res.json().catch(() => ({})) as Record<string, unknown> };
}
const received = (id: string) => dbApi.listEvents(id).filter((e) => e.type === 'user' && e.payload.includes('status?')).length;

test('a teamed mission writes to missions of its team, of its pilot and of the agent it reports to', { timeout: 60_000 }, async () => {
  const targets = {
    'its own child': mission('red-b', { pilot: { id: caller, agent: 'red-a' } }),
    'a mission of its team': mission('red-b'),
    'its pilot': pilot,
    'the agent it reports to, in another team': mission('boss'),
  };
  for (const [what, id] of Object.entries(targets)) {
    const reply = await send(id, callerToken);
    assert.equal(reply.status, 200, `${what}: ${JSON.stringify(reply.json)}`);
    assert.equal(reply.json.ok, true, what);
    assert.equal(received(id), 1, `${what}: the message is in the thread`);
  }
});

test('a mission out of the team answers like one that does not exist, and receives nothing', async () => {
  const unreadable = mission('broken');
  mkdirSync(join(AGENTS_DIR, 'broken'), { recursive: true });
  writeFileSync(join(AGENTS_DIR, 'broken', 'config.json'), '{ not json');
  const hidden = {
    'another team': mission('blue-a'),
    'another team, launched by the caller': mission('blue-a', { pilot: { id: caller, agent: 'red-a' } }),
    'an agent in no team': mission('free'),
    'an agent deleted since': mission('gone'),
    'an agent whose team cannot be read': unreadable,
    'same team, a mission of another account': mission('red-b', { owner: bob.id }),
  };
  // With a valid body and with an invalid one: the route's 400 must not tell them apart.
  for (const body of [{ input: 'status?' }, {}]) {
    const missing = await send(randomUUID(), callerToken, body);
    assert.equal(missing.status, 404);
    assert.equal(missing.json.code, 'mission_not_found');
    for (const [what, id] of Object.entries(hidden)) {
      assert.deepEqual(await send(id, callerToken, body), missing, what);
      assert.deepEqual(await send(id, callerToken, body, `/API/Agents/${id}/SEND/`), missing, `${what}: another spelling of the route`);
      assert.equal(received(id), 0, what);
    }
  }
});

test('a mission in no team keeps its reach', { timeout: 60_000 }, async () => {
  const target = mission('blue-a');
  const reply = await send(target, issueMissionApiToken(mission('free')));
  assert.equal(reply.status, 200, JSON.stringify(reply.json));
  assert.equal(received(target), 1);
});

test('an anonymous request is refused, whatever the mission', async () => {
  const target = mission('red-b');
  for (const id of [target, randomUUID()]) assert.equal((await send(id, null)).status, 401);
  assert.equal(received(target), 0);
});
