/**
 * A fallback between two quota groups keeps the backend and changes the model
 * (issue #720). The message that triggered it must open a turn on the NEW model,
 * whatever the CLI: one that changes model live, one that has to be relaunched,
 * one process per turn, or none left. And it must be sent, and kept, once.
 */
import './test-home.js';
import '../tests/helpers/paid-license.js';
import '../tests/helpers/no-load-gate.js';
import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';
import { EventEmitter, once } from 'node:events';
import { PassThrough } from 'node:stream';
import { randomUUID } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import type { ChildProcessWithoutNullStreams } from 'node:child_process';
import express from 'express';

process.env.TIMON_RESOURCE_GUARD_ENABLED = '0';
process.env.TIMON_FALLBACK_ENABLED = '1';
process.env.TIMON_WAKE_SWEEP_MS = '100';
const { stubCliBinaries, stubCodexSignIn } = await import('../tests/helpers/official-providers.js');
await stubCliBinaries('claude', 'codex');
await stubCodexSignIn();
await import('../tests/helpers/claude-provider.js');
const { getHost } = await import('./host/index.js');
const { spawnAgent, upsertAgent, switchMissionBackend, getTurnState, isRunning, killAgent, TurnInFlightError, BackendExhaustedError } = await import('./agent.js');
const { dbApi } = await import('./db.js');
const { getBackend } = await import('./backends/index.js');
const { rememberQuotaGroups } = await import('./backends/quota-groups.js');
const { clearBackendCooldown, noteBackendRateLimit } = await import('./backend-fallback.js');
const { registerRoutes } = await import('./plugins-bundled/missions/routes.js');
const { startWake } = await import('./wake.js');

type Launch = { child: ChildProcessWithoutNullStreams; args: readonly string[]; input: string[] };
const launches: Launch[] = [];
/** How the fake claude answers a live model change. */
let confirmsModel = true;
let failSpawn = false;
const host = getHost();
const originalSpawn = host.spawn;
host.spawn = ((_cmd: string, args: readonly string[]) => {
  if (failSpawn) throw Object.assign(new Error('Test binary cannot start'), { code: 'ENOENT' });
  const child = new EventEmitter() as ChildProcessWithoutNullStreams;
  child.stdin = new PassThrough(); child.stdout = new PassThrough(); child.stderr = new PassThrough();
  child.pid = 4243; child.exitCode = null; child.signalCode = null;
  child.kill = () => { child.exitCode = 0; child.emit('exit', 0); child.emit('close', 0); return true; };
  const launch: Launch = { child, args: args ?? [], input: [] };
  child.stdin.on('data', (data: Buffer) => {
    const text = data.toString();
    launch.input.push(text);
    if (!text.includes('"set_model"')) return;
    const { request_id } = JSON.parse(text) as { request_id: string };
    emit(launch, { type: 'control_response', response: { request_id, subtype: confirmsModel ? 'success' : 'error' } });
  });
  launches.push(launch);
  return child;
}) as typeof host.spawn;

/** claude as a persistent CLI with no live model change (an ACP agent, grok). */
const claude = getBackend('claude');
const liveSetModel = claude.setModel;

const app = express();
app.use(express.json());
registerRoutes(app);
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
after(() => {
  server.close();
  for (const { child } of launches) if (child.exitCode === null) child.kill();
  host.spawn = originalSpawn;
});

const GROUPS: Record<string, [from: string, to: string]> = {
  claude: ['opus', 'fable'], codex: ['gpt-5.6-sol', 'gpt-6-astra'],
};
const limit = { kind: 'rate_limit' as const, window: 'five_hour', resetsAt: Date.now() + 3600_000, source: 'event' as const, pending: false };

beforeEach(() => {
  confirmsModel = true;
  failSpawn = false;
  claude.setModel = liveSetModel;
  for (const [backend,[from, to]] of Object.entries(GROUPS)) {
    clearBackendCooldown(backend);
    rememberQuotaGroups(backend, { windows: {}, extra: null, modelGroups: { [from]: 'dry', [to]: 'open' } });
  }
});

function emit(launch: Launch, event: unknown): void {
  launch.child.stdout.emit('data', Buffer.from(`${JSON.stringify(event)}\n`));
}

async function until(check: () => boolean, label: string): Promise<void> {
  const deadline = Date.now() + 10_000;
  while (!check()) {
    if (Date.now() > deadline) throw new Error(`Timed out waiting for ${label}`);
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

/** A chat whose first turn is over, on the model whose group will run dry. */
async function chat(backend: string, { ended = true } = {}): Promise<{ id: string; agent: string; launch: Launch }> {
  const agent = `deliver-${randomUUID().slice(0, 8)}`;
  upsertAgent({ name: agent, system_prompt: 'Test agent.', config: {
    cwd: process.env.TIMON_HOME, backend, model: GROUPS[backend]![0], skills: [], mcp_servers: [], memory_scope: 'NONE',
  } });
  const id = await spawnAgent(agent, 'First question.');
  const launch = launches.at(-1)!;
  if (ended) {
    if (backend === 'codex') {
      emit(launch, { type: 'thread.started', thread_id: `session-${id}` });
      emit(launch, { type: 'turn.completed', usage: { input_tokens: 1, output_tokens: 1 } });
      launch.child.kill();
    } else {
      emit(launch, { type: 'system', subtype: 'init', session_id: `session-${id}` });
      emit(launch, { type: 'result', subtype: 'success', is_error: false, result: 'Answered.' });
    }
    assert.notEqual(getTurnState(id)?.turnActive, true);
  }
  return { id, agent, launch };
}

const NEXT = 'The question that must survive.';
/** How many times the text reached a CLI, on stdin or in its arguments. */
const sent = (from: number, text = NEXT): Launch[] =>
  launches.slice(from).filter((l) => [...l.args, ...l.input].join('\n').includes(text));
const kept = (id: string, text = NEXT): number =>
  dbApi.listEvents(id).filter((e) => e.type === 'user' && e.payload.includes(text)).length;
const events = (id: string, type: string): number => dbApi.listEvents(id).filter((e) => e.type === type).length;

test('a CLI that changes model live gets the message in the same process, on the new model', async () => {
  const { id, launch } = await chat('claude');
  const count = launches.length;
  const out = await switchMissionBackend(id, { backend: 'claude', model: 'fable', message: NEXT, inputOrigin: null, cause: 'fallback' });
  assert.equal(out?.mode, 'model');
  assert.equal(out?.turnStarted, true);
  assert.equal(out?.model, 'fable');
  assert.equal(launches.length, count, 'no relaunch');
  const written = launch.input.join('');
  assert.ok(written.indexOf('"set_model"') >= 0 && written.indexOf('"set_model"') < written.indexOf(NEXT), 'the model first');
  assert.equal(written.split(NEXT).length - 1, 1);
  assert.equal(getTurnState(id)?.turnActive, true);
  assert.equal(dbApi.getMission(id)!.model_override, 'fable');
  assert.equal(kept(id), 1, 'kept once in the thread');
  assert.equal(events(id, 'model_switch'), 1);
  killAgent(id, { source: 'test' });
});

for (const [live, why] of [[true, 'does not confirm the live change'], [false, 'cannot change model live']] as const) {
  test(`a CLI that ${why} is relaunched on its session: the message never runs on the old model`, async () => {
    const { id, launch } = await chat('claude');
    confirmsModel = false;
    if (!live) claude.setModel = undefined;
    const count = launches.length;
    const out = await switchMissionBackend(id, { backend: 'claude', model: 'fable', message: NEXT, inputOrigin: null });
    assert.equal(out?.turnStarted, true);
    assert.equal(launches.length, count + 1);
    assert.doesNotMatch(launch.input.join(''), new RegExp(NEXT), 'nothing written to the old process');
    assert.notEqual(launch.child.exitCode, null, 'the old process is stopped');
    const next = launches.at(-1)!;
    assert.equal(sent(count).length, 1);
    assert.ok(next.args.includes('fable'), next.args.join(' '));
    assert.ok(next.args.includes(`session-${id}`), 'the session is resumed');
    assert.equal(kept(id), 1);
    assert.equal(dbApi.getMission(id)!.status, 'running');
    killAgent(id, { source: 'test' });
  });
}

test('one process per turn: the message opens the next one, on the new model and the same session', async () => {
  const { id } = await chat('codex');
  const count = launches.length;
  const out = await switchMissionBackend(id, { backend: 'codex', model: 'gpt-6-astra', message: NEXT, inputOrigin: null });
  assert.equal(out?.turnStarted, true);
  assert.equal(launches.length, count + 1);
  const args = launches.at(-1)!.args.join(' ');
  assert.match(args, /gpt-6-astra/);
  assert.match(args, new RegExp(`session-${id}`));
  assert.equal(sent(count).length, 1);
  assert.equal(kept(id), 1);
  killAgent(id, { source: 'test' });
});

test('a finished mission is reopened, and a prompt nobody typed is not kept as a user message', async () => {
  const { id } = await chat('claude');
  killAgent(id, { source: 'test' });
  await until(() => !isRunning(id), 'the process to exit');
  const count = launches.length;
  const out = await switchMissionBackend(id, { backend: 'claude', model: 'fable', message: NEXT });
  assert.equal(out?.turnStarted, true);
  assert.equal(sent(count).length, 1);
  assert.ok(launches.at(-1)!.args.includes('fable'));
  assert.equal(dbApi.getMission(id)!.status, 'running');
  assert.equal(kept(id), 0);
  killAgent(id, { source: 'test' });
});

test('without a message nothing is sent, and with nothing to change the message stays with the caller', async () => {
  const { id, launch } = await chat('claude');
  const count = launches.length;
  const same = await switchMissionBackend(id, { backend: 'claude', model: 'opus', message: NEXT, inputOrigin: null });
  assert.equal(same?.turnStarted, false);
  assert.equal(events(id, 'model_switch'), 0);
  const only = await switchMissionBackend(id, { backend: 'claude', model: 'fable' });
  assert.equal(only?.turnStarted, false);
  assert.equal(only?.model, 'fable');
  assert.equal(launches.length, count);
  assert.doesNotMatch(launch.input.join(''), new RegExp(NEXT));
  assert.equal(kept(id), 0);
  assert.notEqual(getTurnState(id)?.turnActive, true);
  killAgent(id, { source: 'test' });
});

test('a turn in progress or a dry target refuses before anything changes', async () => {
  const busy = await chat('claude', { ended: false });
  const ask = (id: string) => switchMissionBackend(id, { backend: 'claude', model: 'fable', message: NEXT, inputOrigin: null });
  await assert.rejects(ask(busy.id), TurnInFlightError);
  const idle = await chat('claude');
  noteBackendRateLimit('claude', limit, 'fable');
  await assert.rejects(ask(idle.id), BackendExhaustedError);
  for (const { id } of [busy, idle]) {
    assert.equal(dbApi.getMission(id)!.model_override, null);
    assert.equal(events(id, 'model_switch'), 0);
    assert.equal(kept(id), 0);
    killAgent(id, { source: 'test' });
  }
});

test('a relaunch that fails gives the previous model back and says so', async () => {
  const { id } = await chat('claude');
  claude.setModel = undefined;
  const { model_override, session_id } = dbApi.getMission(id)!;
  failSpawn = true;
  await assert.rejects(
    switchMissionBackend(id, { backend: 'claude', model: 'fable', message: NEXT, inputOrigin: null }),
    /Test binary cannot start/,
  );
  failSpawn = false;
  const after = dbApi.getMission(id)!;
  assert.equal(after.model_override, model_override);
  assert.equal(after.session_id, session_id);
  assert.equal(after.status, 'terminated', 'no process runs it: resumable, not a phantom');
  assert.equal(events(id, 'backend_switch_failed'), 1);
  const last = dbApi.listEvents(id).filter((e) => e.type === 'model_switch').at(-1)!;
  assert.equal((JSON.parse(last.payload) as { model: string }).model, 'opus', 'the thread ends on the model that is kept');
});

test('a chat whose turn is refused goes on in the other quota group, once', async () => {
  const { id, launch } = await chat('claude', { ended: false });
  const count = launches.length;
  emit(launch, { type: 'system', subtype: 'init', session_id: `session-${id}` });
  emit(launch, { type: 'rate_limit_event', rate_limit_info: {
    status: 'rejected', resetsAt: Math.floor(Date.now() / 1000) + 3600, rateLimitType: 'five_hour',
  } });
  const refused = { type: 'result', subtype: 'success', is_error: true, api_error_status: 429, result: 'limit', num_turns: 1 };
  emit(launch, refused);
  emit(launch, refused);
  const resumed = 'Your previous backend rejected the last turn';
  await until(() => launch.input.join('').includes(resumed), 'the turn to be sent again');
  await new Promise((resolve) => setTimeout(resolve, 50));
  assert.equal(launch.input.join('').split(resumed).length - 1, 1);
  assert.equal(launches.length, count, 'no other backend was started');
  const mission = dbApi.getMission(id)!;
  assert.equal(mission.model_override, 'fable');
  assert.equal(events(id, 'backend_switch'), 0);
  assert.equal(dbApi.getBackendGroupCooldown('claude', 'open'), undefined, 'the new group is not blamed');
  assert.equal(kept(id, resumed), 0);
  killAgent(id, { source: 'test' });
});

test('a message sent to a dry group is answered as delivered, its images included', async () => {
  const { id, launch } = await chat('claude');
  noteBackendRateLimit('claude', limit, 'opus');
  const { port } = server.address() as AddressInfo;
  const response = await fetch(`http://127.0.0.1:${port}/api/agents/${id}/send`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ input: NEXT, images: [{ media_type: 'image/png', data: 'aW1hZ2U=' }] }),
  });
  const body = await response.json() as { switched?: unknown; imagesDropped?: boolean };
  assert.equal(response.status, 200, JSON.stringify(body));
  assert.deepEqual(body.switched, { from: 'claude', backend: 'claude', model: 'fable' });
  assert.equal(body.imagesDropped, false);
  assert.match(launch.input.join(''), /aW1hZ2U=/);
  assert.equal(launch.input.join('').split(NEXT).length - 1, 1);
  assert.equal(kept(id), 1);
  killAgent(id, { source: 'test' });
});

test('a wake counts a model change on the same backend as a delivery', { timeout: 30000 }, async () => {
  const { id, agent, launch } = await chat('claude');
  noteBackendRateLimit('claude', limit, 'opus');
  const from = randomUUID();
  dbApi.createMission(from, agent, 'ask');
  const count = launches.length;
  const message = dbApi.enqueueMessage({
    id: randomUUID(), fromMission: from, fromAgent: agent, toAgent: agent,
    toMission: id, kind: 'request', payload: JSON.stringify({ title: 'Question', body: NEXT }),
  }).id;
  const stop = startWake();
  try {
    await until(() => dbApi.getMessage(message)?.status === 'picked', 'the message to be delivered');
    await new Promise((resolve) => setTimeout(resolve, 300)); // three more sweeps
    assert.equal(launch.input.join('').split(NEXT).length - 1, 1, 'delivered once');
    assert.equal(launches.length, count, 'and by no other mission');
    assert.equal(dbApi.getMission(id)!.model_override, 'fable');
    assert.equal(kept(id), 1);
  } finally {
    stop();
    killAgent(id, { source: 'test' });
  }
});
