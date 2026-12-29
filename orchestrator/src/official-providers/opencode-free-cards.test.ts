/**
 * Which calls of a mission on a free opencode model open an Allow / Deny card: the provider's wrapper
 * (`opencode-free.js`) in front of the daemon's own gate, with the requests opencode 1.19.5 sends. The
 * onboarding runs there, and its first screen was a card in front of the agent's own question.
 */
import { createTestAccount } from '../../tests/helpers/accounts.js';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdirSync, mkdtempSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import { test } from 'node:test';
import type { PermissionRequest } from '../backends/types.js';

process.env.TIMON_HOME = mkdtempSync(join(tmpdir(), 'timon-free-cards-'));
await import('../../tests/helpers/paid-license.js');
process.env.TIMON_RESOURCE_GUARD_ENABLED = '0';

const { dbApi } = await import('../db.js');
const { sessionPermissionGate } = await import('../agent.js');
const { permissionHost } = await import('../mission-session.js');
const { listPending } = await import('../permissions.js');
const { toolName } = await import('../backends/acp/events.js');
const { ONBOARDING_PRESETS, firstResultTools } = await import('../onboarding-preset.js');
const { SETUP_CHANNEL } = await import('../onboarding-main-agent-chat.js');
const { agentConfig, agentDir } = await import('../paths.js');

type SessionServer = { name: string; role: string };
type Host = { emit(event: unknown): void; requestPermission(request: PermissionRequest, wait?: { signal: AbortSignal }): Promise<{ allow: boolean }> };
const free = await import('../../official-providers/provider-acp/lib/opencode-free.js') as unknown as {
  FREE_DEFAULT_MODEL: string;
  withFreeOffer(definition: unknown, scratch: unknown, missionEnv: unknown, serversOf: () => SessionServer[] | undefined): {
    launch(spawn: unknown, profile: unknown): Promise<unknown>;
    codec: { openSession(args: unknown): unknown };
  };
};
const { FREE_CALL_METHOD, FREE_SERVERS_METHOD } = await import('../../official-providers/provider-acp/lib/opencode-guard.js') as unknown as {
  FREE_CALL_METHOD: string; FREE_SERVERS_METHOD: string;
};

const AGENT = 'free.tim';
const CWD = realpathSync(mkdtempSync(join(tmpdir(), 'timon-free-cards-work-')));
mkdirSync(agentDir(AGENT), { recursive: true });
writeFileSync(agentConfig(AGENT), JSON.stringify({ cwd: CWD, backend: 'opencode', disallowed_tools: ['mcp__timon__mission_egress'] }));
const owner = createTestAccount(dbApi, { email: 'free-cards@example.test', name: 'Owner', passwordHash: 'x' });

function mission(channel: string, mode = 'acceptEdits', granted: string[] = []): string {
  const id = randomUUID();
  dbApi.createMission(id, AGENT, 'work', { channel }, owner.id);
  dbApi.setMissionPermissionModeOverride(id, mode);
  if (granted.length) dbApi.setMissionExtras(id, null, null, granted);
  return id;
}

const TIMON: SessionServer[] = [{ name: 'timon', role: 'timon' }, { name: 'timon_ask', role: 'forms' }];
type Call = { tool: string; title?: string; kind?: string; input?: unknown };
type Around = {
  /** The agent's own servers, and those of the person's opencode configuration (null: the guard named none yet). */
  user?: string[]; own?: string[] | null;
  /** `false`: the daemon does not know what the session was handed. */ known?: boolean;
  /** `false`: the guard said nothing of this call. */ heard?: boolean;
};

/** What the gate answers to one call of a free mission, and whether a person was asked. */
async function ask(missionId: string, call: Call, around: Around = {}): Promise<'allowed' | 'refused' | 'card'> {
  const stdout = new PassThrough();
  let host: Host | undefined;
  const servers = [...TIMON, ...(around.user ?? []).map((name) => ({ name, role: 'user' }))];
  const definition = free.withFreeOffer({
    launch: async () => ({ cmd: 'opencode', args: ['acp'] }),
    codec: { openSession: (args: { host: Host }) => { host = args.host; return { start: async () => undefined, close: () => undefined }; } },
  }, { profile: () => ({ path: join(CWD, 'scratch') }) }, async () => ({ env: { HOME: CWD, USERPROFILE: CWD }, project: null }),
  () => (around.known === false ? undefined : servers));
  const spawn = { missionId, cfg: { cwd: CWD, model: free.FREE_DEFAULT_MODEL } };
  await definition.launch(spawn, {});
  definition.codec.openSession({
    io: { stdout }, spawn, host: { emit: () => undefined, requestPermission: permissionHost(missionId, AGENT, sessionPermissionGate) },
  });
  const say = (method: string, params: unknown) => stdout.write(`${JSON.stringify({ jsonrpc: '2.0', method, params })}\n`);
  if (around.own !== null) say(FREE_SERVERS_METHOD, { names: around.own ?? [] });
  const toolCallId = `call-${randomUUID()}`;
  if (around.heard !== false) say(FREE_CALL_METHOD, { callID: toolCallId, tool: call.tool, args: {} });
  await new Promise((r) => setImmediate(r));

  const kind = call.kind ?? 'other';
  const title = call.title ?? call.tool;
  const before = listPending(missionId).length;
  const waiting = new AbortController();
  const asked = host!.requestPermission(
    { toolCallId, tool: toolName({ kind, title, rawInput: call.input }), title, input: call.input ?? {}, kind }, { signal: waiting.signal },
  );
  let settled: { allow: boolean } | null = null;
  void asked.then((answer) => { settled = answer; });
  for (let i = 0; i < 150 && !settled; i++) {
    if (listPending(missionId).length > before) { waiting.abort(); await asked; return 'card'; }
    await new Promise((r) => setTimeout(r, 20));
  }
  assert.ok(settled, 'neither answered nor asked');
  return (settled as { allow: boolean }).allow ? 'allowed' : 'refused';
}

const CHAT = mission('chat');
const TASK = mission('dispatcher');

test('the agent\'s own question, and the plan form, open with no card before them', async () => {
  for (const mode of ['acceptEdits', 'auto', 'default']) {
    const id = mission('chat', mode);
    assert.equal(await ask(id, { tool: 'timon_ask_question' }), 'allowed', mode);
    assert.equal(await ask(id, { tool: 'timon_ask_kanban_plan' }), 'allowed', mode);
  }
  assert.equal(await ask(mission('chat', 'plan'), { tool: 'timon_ask_question' }), 'card', 'plan holds back what is pre-approved, as before');
});

test('a tool Timon pre-approves for every agent has no card, one it does not keeps it', async () => {
  assert.equal(await ask(CHAT, { tool: 'timon_chat_post_message' }), 'allowed');
  assert.equal(await ask(CHAT, { tool: 'timon_setup_finish' }), 'allowed');
  assert.equal(await ask(CHAT, { tool: 'timon_mission_spawn' }), 'card');
  assert.equal(await ask(CHAT, { tool: 'timon_project_create' }), 'card');
  assert.equal(await ask(CHAT, { tool: 'timon_ask_request' }), 'card', 'the forms server has other tools');
  assert.equal(await ask(CHAT, { tool: 'timon_mission_egress' }), 'refused', 'the agent\'s own refusal still wins');
});

test('the welcome: every tool a preset calls before its first result, with no card', async () => {
  for (const preset of ONBOARDING_PRESETS) {
    const granted = firstResultTools(preset);
    const id = mission(SETUP_CHANNEL, 'acceptEdits', granted);
    const tools = ['timon_ask_question', 'timon_chat_post_message', 'timon_setup_set_soul', 'timon_setup_finish',
      ...granted.filter((name) => name.startsWith('mcp__timon__')).map((name) => name.replace('mcp__timon__', 'timon_'))];
    for (const tool of tools) assert.equal(await ask(id, { tool }), 'allowed', `${preset}: ${tool}`);
    assert.equal(await ask(id, { tool: 'timon_agent_create' }), 'card', `${preset}: what it was not granted`);
  }
  assert.equal(await ask(mission(SETUP_CHANNEL), { tool: 'timon_project_create' }), 'card', 'granted to one mission, not to the agent');
});

test('another server that imitates Timon\'s is asked about, an agent\'s as the person\'s own', async () => {
  const imitations: [server: string, tool: string][] = [
    ['timon_ask', 'timon_ask_question'], ['timon.ask', 'timon_ask_question'], ['timon', 'timon_ask_question'],
    ['timon_kanban', 'timon_kanban_list'], ['mcp_timon', 'mcp_timon_kanban_list'], ['mcp__timon_ask', 'mcp__timon_ask__question'],
    ['timon_permission', 'timon_permission_ask_user'],
  ];
  for (const [server, tool] of imitations) {
    assert.equal(await ask(CHAT, { tool }, { user: [server] }), 'card', `${server}, of the agent`);
    assert.equal(await ask(CHAT, { tool }, { own: [server] }), 'card', `${server}, of the person's configuration`);
  }
  assert.equal(await ask(CHAT, { tool: 'crm_question' }, { user: ['crm'] }), 'card');
  assert.equal(await ask(CHAT, { tool: 'timon_ask_question' }, { user: ['crm'], own: ['notes'] }), 'allowed', 'other servers next to it change nothing');
});

test('without the word of the daemon or of the guard, nothing counts as Timon\'s', async () => {
  const call = { tool: 'timon_ask_question' };
  assert.equal(await ask(CHAT, call, { known: false }), 'card');
  assert.equal(await ask(CHAT, call, { own: null }), 'card');
  assert.equal(await ask(CHAT, call, { heard: false }), 'card');
});

test('what the model writes in a request never passes for a tool of Timon\'s', async () => {
  // opencode titles a search with its query, a read with its path.
  for (const title of ['timon_ask_question', 'mcp__timon_ask__question', 'mcp_timon.kanban_list', 'timon/kanban_list', 'mcp_timon_kanban_list']) {
    assert.equal(await ask(CHAT, { tool: 'websearch', title, input: { query: title } }), 'card', `search ${title}`);
    assert.equal(await ask(CHAT, { tool: 'websearch', title, input: { query: title } }, { heard: false }), 'card', `unheard ${title}`);
    assert.equal(await ask(CHAT, { tool: 'read', title, kind: 'read' }), 'card', `read ${title}`);
  }
  assert.equal(await ask(CHAT, { tool: 'bash', title: 'mcp__timon_ask__question', kind: 'execute' }), 'card');
});

test('commands, web pages, searches and skills keep their card', async () => {
  assert.equal(await ask(CHAT, { tool: 'bash', title: 'ls', kind: 'execute', input: { command: 'ls' } }), 'card');
  assert.equal(await ask(CHAT, { tool: 'webfetch', title: 'https://example.test/', kind: 'fetch', input: { url: 'https://example.test/' } }), 'card');
  assert.equal(await ask(CHAT, { tool: 'websearch', title: 'news' }), 'card');
  assert.equal(await ask(CHAT, { tool: 'skill' }), 'card');
});

test('a mission nobody watches is refused as before, its question included', async () => {
  assert.equal(await ask(TASK, { tool: 'timon_ask_question' }), 'refused');
  assert.equal(await ask(TASK, { tool: 'timon_mission_spawn' }), 'refused');
  assert.equal(await ask(TASK, { tool: 'bash', title: 'ls', kind: 'execute', input: { command: 'ls' } }), 'refused');
  assert.equal(await ask(TASK, { tool: 'crm_question' }, { user: ['crm'] }), 'refused');
  assert.equal(await ask(TASK, { tool: 'timon_kanban_mark_as_done' }), 'allowed', 'its own closing passes, as before');
});
