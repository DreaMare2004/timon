/**
 * `context_tokens`, `context_window` and `context_percent` of
 * `GET /api/missions/:id?view=status` (mission-context-usage.ts), the route
 * `mission_status` relays: an agent reads there how full its context is.
 */
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { mountOfficialProviders, stubCliBinaries } from '../tests/helpers/official-providers.js';

const home = mkdtempSync(join(tmpdir(), 'timon-mission-context-usage-'));
process.env.TIMON_HOME = home;
process.env.TIMON_RESOURCE_GUARD_ENABLED = '0';
await import('../tests/helpers/paid-license.js');
await stubCliBinaries('claude');
await mountOfficialProviders();

const { createDaemonAuthMiddleware } = await import('./plugins-bundled/http/auth.js');
const { registerRoutes: registerMissionRoutes } = await import('./plugins-bundled/missions/routes.js');
const { db, dbApi, attachEventsArchive } = await import('./db.js');
const { AGENTS_DIR } = await import('./paths.js');
const { catalogBackend } = await import('./backends/catalog.js');
const { saveBackendOverlay } = await import('./backends/overlays.js');

const TOKEN = 'witness-daemon-token';
const app = express();
app.use(createDaemonAuthMiddleware({ token: TOKEN, required: true }));
app.use(express.json());
registerMissionRoutes(app);
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const { port } = server.address() as AddressInfo;
test.after(() => { server.close(); });

type Status = {
  events?: unknown[];
  tokens_in?: number | null;
  context_tokens?: number | null;
  context_window?: number | null;
  context_percent?: number | null;
};

async function read(id: string, query = '?view=status', bearer: string | null = TOKEN): Promise<{ status: number; json: Status }> {
  const res = await fetch(`http://127.0.0.1:${port}/api/missions/${id}${query}`, bearer ? { headers: { authorization: `Bearer ${bearer}` } } : {});
  return { status: res.status, json: (await res.json()) as Status };
}

async function usage(id: string, query?: string): Promise<[number | null | undefined, number | null | undefined, number | null | undefined]> {
  const { status, json } = await read(id, query);
  assert.equal(status, 200);
  return [json.context_tokens, json.context_window, json.context_percent];
}

type Insert = (type: string, payload: Record<string, unknown>) => number;

function newMission(model: string | null = null, agent = 'context.agent', backend: string | null = 'claude'): { id: string; ins: Insert } {
  const id = randomUUID();
  dbApi.createMission(id, agent, 'context usage witness');
  if (backend) dbApi.setMissionLlmOverrides(id, backend, model);
  return { id, ins: (type, payload) => dbApi.insertEvent(id, type, { type, ...payload }).id };
}

const step = (model: string | null, input: number, read = 0, created = 0, extra: Record<string, unknown> = {}) => ({
  message: {
    ...(model ? { model } : {}),
    content: [{ type: 'text', text: 'ok' }],
    usage: { input_tokens: input, cache_read_input_tokens: read, cache_creation_input_tokens: created, output_tokens: 7 },
  },
  ...extra,
});
const windows = (byModel: Record<string, number>) => ({
  modelUsage: Object.fromEntries(Object.entries(byModel).map(([model, contextWindow]) => [model, { contextWindow }])),
});

test('the cached prompt counts, and the window is the one the runtime reports', async () => {
  const m = newMission();
  m.ins('assistant', step('claude-opus-4-6', 4, 79_996, 1_000));
  m.ins('result', windows({ 'claude-opus-4-6': 200_000 }));
  dbApi.updateMissionUsage(m.id, 0, 4, 7);
  const { json } = await read(m.id);
  assert.equal(json.tokens_in, 4, 'the input of the last turn says nothing of the context');
  assert.deepEqual([json.context_tokens, json.context_window, json.context_percent], [81_000, 200_000, 40.5]);
});

test('the light view still carries no events; the full view says the same figures', async () => {
  const m = newMission();
  m.ins('assistant', step('claude-opus-4-6', 50_000));
  m.ins('result', windows({ 'claude-opus-4-6': 200_000 }));
  assert.equal('events' in (await read(m.id)).json, false);
  const full = await read(m.id, '');
  assert.equal(full.json.events?.length, 2);
  assert.deepEqual(await usage(m.id, ''), [50_000, 200_000, 25]);
});

test('an anonymous caller learns nothing of the context', async () => {
  const m = newMission();
  m.ins('assistant', step('claude-opus-4-6', 50_000));
  const anonymous = await read(m.id, '?view=status', null);
  assert.equal(anonymous.status, 401);
  assert.equal(anonymous.json.context_tokens, undefined);
});

test('a subagent has its own context: its steps never replace the mission\'s, however many follow', async () => {
  const m = newMission();
  m.ins('assistant', step('claude-opus-4-6', 60_000));
  m.ins('result', windows({ 'claude-opus-4-6': 200_000, 'claude-haiku-4-5': 100_000 }));
  // More rows than one page of the walk back.
  for (let i = 0; i < 120; i += 1) m.ins('assistant', step('claude-haiku-4-5', 900 + i, 0, 0, { parent_tool_use_id: 'task-1' }));
  assert.deepEqual(await usage(m.id), [60_000, 200_000, 30]);
});

test('a provider that counts its context on the result (ACP) is read there', async () => {
  const m = newMission('sonnet');
  m.ins('assistant', { message: { content: [{ type: 'text', text: 'no usage here' }] } });
  m.ins('result', { usage: { input_tokens: 900 }, context_tokens: 12_345, context_window: 128_000 });
  assert.deepEqual(await usage(m.id), [12_345, 128_000, 9.6], 'the session\'s own window wins over the catalogue\'s');
});

test('during the first turn, before any result, the window comes from the model catalogue', async () => {
  const listed = (slug: string): number => catalogBackend('claude')!.models.find((model) => model.slug === slug)!.contextWindow!;
  const named = newMission();
  named.ins('assistant', step('haiku', 20_000));
  assert.deepEqual(await usage(named.id), [20_000, listed('haiku'), 10]);

  // The CLI signs its answers with a full id the catalogue does not list: the mission's own model does.
  const alias = newMission('opus');
  alias.ins('assistant', step('claude-opus-4-6', 20_000));
  assert.deepEqual(await usage(alias.id), [20_000, listed('opus'), 2]);

  // No override: the agent's configured model.
  mkdirSync(join(AGENTS_DIR, 'haiku.agent'), { recursive: true });
  writeFileSync(join(AGENTS_DIR, 'haiku.agent', 'config.json'), JSON.stringify({ backend: 'claude', model: 'haiku' }));
  const configured = newMission(null, 'haiku.agent', null);
  configured.ins('assistant', step('claude-haiku-4-5', 20_000));
  assert.deepEqual(await usage(configured.id), [20_000, listed('haiku'), 10]);
});

test('a rewound step no longer fills the context', async () => {
  const m = newMission();
  m.ins('assistant', step('claude-opus-4-6', 20_000));
  m.ins('result', windows({ 'claude-opus-4-6': 200_000 }));
  const cut = m.ins('user', { message: { role: 'user', content: 'take this back' } });
  m.ins('assistant', step('claude-opus-4-6', 150_000));
  m.ins('result', windows({ 'claude-opus-4-6': 500_000 }));
  assert.deepEqual(await usage(m.id), [150_000, 500_000, 30]);
  dbApi.rewindMission(m.id, cut);
  assert.deepEqual(await usage(m.id), [20_000, 200_000, 10]);
});

test('a mission that has not answered yet has no figure, and no percentage', async () => {
  const m = newMission();
  const [tokens, , percent] = await usage(m.id);
  assert.deepEqual([tokens, percent], [null, null]);
  m.ins('assistant', step('<synthetic>', 0));
  m.ins('result', { is_error: true });
  assert.equal((await usage(m.id))[0], null, 'an error the CLI wrote itself holds no context');
});

test('an unknown model has no window: null, never a made-up percentage', async () => {
  const m = newMission('model-nobody-knows');
  m.ins('assistant', step('model-nobody-knows', 20_000));
  assert.deepEqual(await usage(m.id), [20_000, null, null]);
  m.ins('result', { modelUsage: { 'model-nobody-knows': { contextWindow: 0 } }, context_window: 0 });
  assert.deepEqual(await usage(m.id), [20_000, null, null], 'a zero window divides nothing');
  m.ins('result', { modelUsage: 'not a map' });
  assert.deepEqual(await usage(m.id), [20_000, null, null]);
});

test('among several reported windows, the model of the last step picks its own', async () => {
  const m = newMission();
  m.ins('assistant', step('claude-sonnet-4-5', 100_000));
  m.ins('result', windows({ 'claude-sonnet-4-5-20250929': 200_000, 'claude-opus-4-6': 1_000_000 }));
  assert.deepEqual(await usage(m.id), [100_000, 200_000, 50]);

  // The CLI tags the long window on the key, never on the answer.
  const tagged = newMission();
  tagged.ins('assistant', step('claude-opus-4-6', 100_000));
  tagged.ins('result', windows({ 'claude-opus-4-6[1m]': 1_000_000, 'claude-haiku-4-5': 200_000 }));
  assert.deepEqual(await usage(tagged.id), [100_000, 1_000_000, 10]);
});

test('no reported name matches: the widest window, until the model changes', async () => {
  const m = newMission('served-under-another-name');
  m.ins('assistant', step('proxy-model', 100_000));
  m.ins('result', windows({ 'runtime-main': 400_000, 'runtime-helper': 200_000 }));
  assert.deepEqual(await usage(m.id), [100_000, 400_000, 25]);
  m.ins('model_switch', { model: 'something-else', status: 'applied' });
  m.ins('assistant', step('something-else', 100_000));
  assert.deepEqual(await usage(m.id), [100_000, null, null], 'the old model\'s window is not the new one\'s');
});

test('a failed turn that reports nothing keeps the window of the turn before', async () => {
  const m = newMission();
  m.ins('assistant', step('claude-opus-4-6', 100_000));
  m.ins('result', windows({ 'claude-opus-4-6': 400_000 }));
  m.ins('result', { is_error: true });
  assert.deepEqual(await usage(m.id), [100_000, 400_000, 25]);
});

test('a compaction lowers the figure at once, on the same window', async () => {
  const m = newMission('opus');
  m.ins('assistant', step('claude-opus-4-6', 180_000));
  m.ins('result', windows({ 'claude-opus-4-6': 200_000 }));
  m.ins('system', { subtype: 'compact_boundary', compact_metadata: { pre_tokens: 180_000, post_tokens: 20_000 } });
  assert.deepEqual(await usage(m.id), [20_000, 200_000, 10]);
});

test('a window the user typed wins over the reported one', async () => {
  saveBackendOverlay('claude', { models: [{ slug: 'opus', label: 'opus', contextWindow: 500_000 }] });
  try {
    const m = newMission('opus');
    m.ins('assistant', step('claude-opus-4-6', 100_000));
    m.ins('result', windows({ 'claude-opus-4-6': 200_000 }));
    assert.deepEqual(await usage(m.id), [100_000, 500_000, 20]);
  } finally {
    db.prepare('DELETE FROM backend_overlays').run();
  }
});

test('an archived mission keeps its figures', async () => {
  attachEventsArchive(join(home, 'archive-events.db'));
  const m = newMission();
  m.ins('assistant', step('claude-opus-4-6', 80_000));
  m.ins('result', windows({ 'claude-opus-4-6': 200_000 }));
  db.prepare('INSERT INTO archive.events (id, mission_id, type, timestamp, payload) SELECT id, mission_id, type, timestamp, payload FROM events WHERE mission_id = ?').run(m.id);
  db.prepare('DELETE FROM events WHERE mission_id = ?').run(m.id);
  assert.deepEqual(await usage(m.id), [80_000, 200_000, 40]);
});
