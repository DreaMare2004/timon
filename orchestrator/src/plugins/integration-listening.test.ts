/** Transports that listen (API 41): the listener's life, the sink, followed conversations, access, prompts and posts. */
import { createTestAccount, grantTestPermissions } from '../../tests/helpers/accounts.js';
import '../test-home.js';
import '../../tests/helpers/paid-license.js';
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { mkdtempSync, readFileSync, truncateSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { z } from 'zod';
import { dbApi } from '../db.js';
import { addMissionMedia } from '../chat-media-block.js';
import { generatedMediaDir } from '../chat-media.js';
import { MAX_INBOUND_ATTACHMENT_BYTES } from './integration-inbound.js';
import { IntegrationStore } from './integration-store.js';
import { IntegrationService, NEW_CONVERSATION_NOTICE, startIntegrationWorker, type InboundTurn, type IntegrationHost } from './integration-service.js';
import { integrationRegistries } from './integration-host.js';
import { grantIntegrationPermissions, assertIntegrationPermission } from './integration-host.js';
import { PluginIntegrationScope } from './integration-registry.js';
import type { MissionReplySource } from './integration-replies.js';
import type { PromptCard } from './integration-prompts.js';
import type {
  PluginInboundMessage, PluginMessagingConnection, PluginTransportContext, PluginTransportDefinition, PluginTransportPrompt, PluginTransportReply, PluginTransportSink,
  PluginReplyTarget,
} from './integration-types.js';

const pluginId = 'listening-witness';
const ownerId = `plugin:${pluginId}`;
const cleanup: (() => void | Promise<void>)[] = [];
afterEach(async () => { for (const stop of cleanup.splice(0).reverse()) await stop(); });

const alice = { id: 'U-alice', name: 'Alice' };
const bob = { id: 'U-bob', name: 'Bob' };
const direct = { id: 'D-alice', kind: 'direct' as const };
const room = { id: 'C-room', kind: 'group' as const, name: 'general' };
const TIMING = { firstDelayMs: 5, maxDelayMs: 40, stableMs: 60_000, closeMs: 60, reconcileMs: 20 };

async function until(check: () => boolean, what: string): Promise<void> {
  for (let count = 0; count < 400; count++) { if (check()) return; await delay(5); }
  assert.fail(`never happened: ${what}`);
}
const message = (over: Partial<PluginInboundMessage> = {}): PluginInboundMessage => ({
  externalId: randomUUID(), text: 'hello', replyContext: { chat: 'x' }, conversationKey: 'talk', sender: alice, place: direct, ...over,
});

type Listening = { context: PluginTransportContext; sink: PluginTransportSink; closed: boolean };
type Turn = { missionId: string; receiptId: string; turn: InboundTurn; via: 'spawn' | 'send' };
async function fixture(overrides: Partial<PluginTransportDefinition> = {}, hostOverrides: Partial<IntegrationHost> = {}, options: { owner?: string; listening?: boolean; timing?: Partial<typeof TIMING> } = {}) {
  const timing = { ...TIMING, ...options.timing };
  const path = join(mkdtempSync(join(tmpdir(), 'integration-listening-')), 'integrations.db');
  let store = new IntegrationStore(path);
  const scope = new PluginIntegrationScope(pluginId);
  cleanup.push(() => store.close(), () => scope.dispose());
  const grants = new Set(['transports:register', 'missions:spawn', 'missions:read', 'secrets:read', 'connections:write', 'connections:read', 'questions:answer']);
  const listens: Listening[] = [];
  const sends: PluginTransportReply[] = [];
  const turns: Turn[] = [];
  const missions = new Map<string, { connectionId: string; source: MissionReplySource }>();
  const requests: string[] = [];
  const decisions: { cardId: string; value: unknown }[] = [];
  const interrupted: string[] = [];
  const host: IntegrationHost = {
    assert: (_plugin, permission) => { assert.ok(grants.has(permission), `Missing ${permission}`); },
    secret: () => 'token-value-witness',
    spawn: async (connection, receipt, _signal, turn) => {
      const known = turns.find((one) => one.receiptId === receipt.id && one.via === 'spawn');
      if (known) return known.missionId;
      const missionId = randomUUID();
      missions.set(missionId, { connectionId: connection.id, source: { status: 'running', events: [] } });
      turns.push({ missionId, receiptId: receipt.id, turn, via: 'spawn' });
      return missionId;
    },
    send: async (connection, receipt, missionId, _signal, turn) => {
      const mission = missions.get(missionId);
      if (mission?.connectionId !== connection.id) return 'gone';
      mission.source = { status: 'running', events: [] };
      turns.push({ missionId, receiptId: receipt.id, turn, via: 'send' });
      return 'sent';
    },
    mission: async (id) => missions.get(id)?.source,
    interrupt: (id) => { interrupted.push(id); missions.get(id)!.source.status = 'terminated'; },
    answerQuestion: (_connection, cardId, value) => { decisions.push({ cardId, value }); return true; },
    decidePermission: (_connection, cardId, value) => { decisions.push({ cardId, value }); return true; },
    accessRequested: (_connection, sender) => { requests.push(sender.id); },
    ...hostOverrides,
  };
  const definition: PluginTransportDefinition = {
    name: 'chat', version: 1, configSchema: z.object({}).passthrough() as unknown as PluginTransportDefinition['configSchema'],
    listen: (context, sink) => {
      const entry: Listening = { context, sink, closed: false };
      listens.push(entry);
      return () => { entry.closed = true; };
    },
    send: (_context, reply) => { sends.push(reply); return { done: true, checkpoint: null }; },
    ...overrides,
  };
  const registration = scope.register(integrationRegistries.transports, definition);
  let service = new IntegrationService(store, host, timing);
  const owner = options.owner ?? ownerId;
  const connection = await service.create(pluginId, owner, { transport: registration.id, agent: 'witness' });
  const start = () => {
    service.listeners.start();
    const stopChange = integrationRegistries.transports.onChange(() => service.listeners.changed());
    const running = service;
    cleanup.push(async () => { stopChange(); await running.listeners.stop(); running.stop(); await running.hooksSettled(); });
  };
  if (options.listening !== false) { start(); if (definition.listen) await until(() => listens.length > 0, 'the first listener'); }
  return {
    get service() { return service; }, get store() { return store; }, get sink() { return listens.at(-1)!.sink; },
    path, host, connection, definition, registration, scope, listens, sends, turns, missions, requests, decisions, interrupted, grants, start,
    async reopen() {
      await service.listeners.stop(); service.stop(); store.close();
      store = new IntegrationStore(path); service = new IntegrationService(store, host, timing); start();
    },
    claim(sender = alice, id = connection.id) {
      const { code } = store.access.startClaim(id);
      assert.equal(store.access.claimWithText(id, sender, code), true);
    },
    finish(missionId: string, result = 'answer') { missions.get(missionId)!.source.events.push({ type: 'result', payload: { result } }); },
    due() { store.db.prepare('UPDATE receipts SET next_at=0').run(); },
    async turn(text: string, over: Partial<PluginInboundMessage> = {}) {
      const result = await listens.at(-1)!.sink.message(message({ text, ...over }));
      assert.equal(result.status, 'accepted');
      await service.processInbox();
      return turns.at(-1)!;
    },
    async answer(missionId: string, result?: string) { this.finish(missionId, result); this.due(); await service.processReply(); },
  };
}

async function show(f: Awaited<ReturnType<typeof fixture>>, missionId: string, marker: number) {
  const bytes = Buffer.from([255, 216, 255, marker]);
  const payload = await addMissionMedia(missionId, { src: `data:image/jpeg;base64,${bytes.toString('base64')}` }, { roots: [] });
  f.missions.get(missionId)!.source.events.push({ type: 'media', payload });
  return join(generatedMediaDir(missionId), payload.file);
}

test('a text-only transport keeps its one send and reports media left in Timon', async () => {
  const f = await fixture();
  f.claim();
  const { missionId } = await f.turn('show me');
  await show(f, missionId, 1);
  await f.answer(missionId);
  assert.equal(f.sends.length, 1);
  assert.match(f.sends[0]!.text, /^answer\n\n.*file stayed in Timon/);
  assert.equal(f.sends[0]!.attachments, undefined);
});

test('text then files survive a restart and stay ahead of the next answer, even after an uncertain upload', async () => {
  const sent: PluginTransportReply[] = [];
  const f = await fixture({ sendsAttachments: true, send: (_context, reply) => {
    sent.push(reply);
    if (reply.attachments?.[0]?.data[3] === 1) {
      // Simulate process death after the upload, before the final checkpoint.
      f.store.db.prepare('UPDATE receipts SET lease_until=0').run();
    }
    return { done: true, checkpoint: null };
  } });
  f.claim();
  const { missionId, receiptId } = await f.turn('show me');
  await show(f, missionId, 1);
  await show(f, missionId, 2);
  f.finish(missionId);
  await show(f, missionId, 3);
  await f.service.processReply();
  assert.deepEqual(sent.map((step) => step.text), ['answer']);
  await f.reopen();
  const online = () => until(() => f.service.listeners.status(f.connection.id).state === 'online', 'reconnected');
  await online();
  const next = await f.turn('next');
  f.finish(next.missionId, 'second answer');
  await f.service.processReply();
  await f.reopen();
  await online();
  for (let i = 0; i < 4; i++) await f.service.processReply();
  assert.equal(f.store.getReceipt(receiptId)?.stage, 'delivered');
  assert.deepEqual(sent.map((step) => step.attachments?.[0]?.data[3] ?? step.text),
    ['answer', 1, 2, 'At least one file stayed in Timon because delivery could not be confirmed.', 'second answer']);
  assert.equal(new Set(sent.map((step) => step.idempotencyKey)).size, sent.length);
});

test('a file waits for a listener that is not back yet, and an answer without words is its file alone', async () => {
  const sent: PluginTransportReply[] = [];
  let opening: Listening | undefined;
  const f = await fixture({
    sendsAttachments: true, listen: (context, sink) => { sink.status('connecting'); opening = { context, sink, closed: false }; },
    send: (_context, reply) => { sent.push(reply); return { done: true, checkpoint: null }; },
  }, {}, { listening: false });
  f.start();
  await until(() => opening !== undefined, 'the listener');
  f.listens.push(opening!);
  f.claim();
  const { missionId, receiptId } = await f.turn('show me');
  await show(f, missionId, 1);
  await f.answer(missionId, '');
  assert.deepEqual([sent.length, f.store.getReceipt(receiptId)?.stage], [0, 'reply']);
  f.sink.status('online');
  f.due();
  await f.service.processReply();
  assert.deepEqual(sent.map((step) => [step.text, step.attachments?.[0]?.data[3]]), [['', 1]]);
  assert.equal(f.store.getReceipt(receiptId)?.stage, 'delivered');
});

test('the count and cumulative byte limits, missing copies and a refusal keep the text and one notice', async () => {
  const sent: string[] = [];
  const f = await fixture({ sendsAttachments: true, send: (_context, reply) => {
    const file = reply.attachments?.[0];
    if (file) {
      sent.push(String(file.data[3]));
      assert.equal(file.data.byteLength, file.size);
      if (file.data[3] === 2) throw new Error('private service detail');
    } else sent.push(reply.text);
    return { done: true, checkpoint: null };
  } });
  f.claim();
  const { missionId, receiptId } = await f.turn('show me');
  truncateSync(await show(f, missionId, 1), MAX_INBOUND_ATTACHMENT_BYTES + 1);
  for (let n = 2; n <= 11; n++) await show(f, missionId, n);
  await f.answer(missionId);
  for (let i = 0; i < 12; i++) await f.service.processReply();
  assert.deepEqual(sent.slice(0, -1), ['answer', '2', '3', '4', '5', '6', '7', '8', '9', '10']);
  assert.match(sent.at(-1)!, /file stayed in Timon/);
  assert.ok(!JSON.stringify(f.store.getReceipt(receiptId)).includes('private service detail'));
  const next = await f.turn('more');
  truncateSync(await show(f, next.missionId, 12), MAX_INBOUND_ATTACHMENT_BYTES - 1);
  await show(f, next.missionId, 13);
  f.missions.get(next.missionId)!.source.events.push({ type: 'media', payload: { file: randomUUID() + '.png' } });
  await f.answer(next.missionId, 'more');
  for (let i = 0; i < 5; i++) await f.service.processReply();
  assert.deepEqual(sent.slice(-3, -1), ['more', '12']);
  assert.match(sent.at(-1)!, /file stayed in Timon/);
});

test('one listener per enabled connection, replaced when the connection changes, closed with it', async () => {
  const f = await fixture();
  await until(() => f.service.listeners.status(f.connection.id).state === 'online', 'online');
  await delay(60);
  assert.equal(f.listens.length, 1, 'reconciling does not open a second one');
  await f.service.update(pluginId, ownerId, f.connection.id, { config: { changed: true } });
  await until(() => f.listens.length === 2, 'the replacement');
  assert.equal(f.listens[0]!.closed, true); assert.equal(f.listens[0]!.context.signal.aborted, true);
  assert.deepEqual(f.listens[1]!.context.connection.config, { changed: true });
  await f.service.update(pluginId, ownerId, f.connection.id, { enabled: false });
  await until(() => f.listens[1]!.closed, 'closing on disable');
  await until(() => f.service.listeners.status(f.connection.id).state === 'off', 'off');
  await f.service.update(pluginId, ownerId, f.connection.id, { enabled: true });
  await until(() => f.listens.length === 3, 'listening again');
  f.registration.dispose();
  await until(() => f.listens[2]!.closed, 'closing on unload');
  await delay(40); assert.equal(f.listens.length, 3);
});

test('two listeners of one connection never overlap, however slow the first is to close or to open', async () => {
  let open = 0; let most = 0;
  const f = await fixture({ listen: async (_context, sink) => {
    await delay(15); open++; most = Math.max(most, open);
    setTimeout(() => { try { sink.status('error', 'lost'); } catch { /* already closed */ } }, 5);
    return async () => { await delay(25); open--; };
  }, timeoutMs: 10 }, {}, { listening: false });
  f.start();
  for (let count = 0; count < 5; count++) { await delay(40); await f.service.update(pluginId, ownerId, f.connection.id, { config: { count } }); }
  await delay(100);
  assert.equal(most, 1);
});

test('a listener that fails comes back after a growing delay and its reason never shows a credential', async () => {
  const f = await fixture({ listen: async (context) => {
    throw new Error(`refused for ${await context.secret('token')}`);
  } }, {}, { listening: false, timing: { firstDelayMs: 40, maxDelayMs: 60_000 } });
  await f.service.update(pluginId, ownerId, f.connection.id, { secretRefs: { token: 'WITNESS_TOKEN' } });
  f.start();
  // The delays Timon chose, not the time between two attempts: a busy machine stretches that one at random.
  const chosen = new Map<number, number>();
  await until(() => {
    const status = f.service.listeners.status(f.connection.id);
    if (status.state === 'error') {
      assert.doesNotMatch(status.reason ?? '', /token-value-witness/); assert.match(status.reason ?? '', /credential/);
      chosen.set(status.since, status.retryAt! - status.since);
    }
    return chosen.size === 3;
  }, 'three failures');
  const delays = [...chosen.values()];
  assert.ok(delays[0]! < delays[1]! && delays[1]! < delays[2]!, `the delay grows: ${delays.join(', ')}`);
});

test('a plugin that throws in its listener, its disposer or its hooks stops nothing', async () => {
  const boom = () => { throw new Error('boom'); };
  const f = await fixture({ onAccepted: boom, onProgress: boom, onFinished: boom, listen: (context, sink) => {
    f0.push({ context, sink, closed: false }); return boom;
  } }, {}, { listening: false });
  const f0: Listening[] = [];
  f.start(); await until(() => f0.length === 1, 'listening');
  f.claim();
  assert.equal((await f0[0]!.sink.message(message())).status, 'accepted');
  await f.service.processInbox(); await f.service.processReply();
  await f.answer(f.turns[0]!.missionId, 'still answered'); await f.service.hooksSettled();
  assert.equal(f.sends[0]?.text, 'still answered');
  await f.service.update(pluginId, ownerId, f.connection.id, { config: { again: 1 } });
  await until(() => f0.length === 2, 'reopened in spite of the disposer');
});

test('a closed sink takes nothing: the message is refused, so the platform sends it again', async () => {
  const f = await fixture(); f.claim();
  const old = f.sink;
  await f.service.update(pluginId, ownerId, f.connection.id, { config: { next: 1 } });
  await assert.rejects(old.message(message()), (error: { code?: string }) => error.code === 'closed');
  await until(() => f.listens.length === 2, 'the replacement');
  await assert.rejects(old.message(message()), (error: { code?: string }) => error.code === 'closed');
  assert.throws(() => old.status('online'), (error: { code?: string }) => error.code === 'closed');
  assert.equal((f.store.db.prepare('SELECT COUNT(*) AS n FROM receipts').get() as { n: number }).n, 0);
});

test('the sink keeps the rules of the HTTP route: deduplication, limits, checks and no credential', async () => {
  const f = await fixture({}, {}, { listening: false });
  await f.service.update(pluginId, ownerId, f.connection.id, { secretRefs: { token: 'WITNESS_TOKEN' } });
  f.start(); await until(() => f.listens.length === 1, 'listening'); f.claim();
  const first = await f.sink.message(message({ externalId: 'same' }));
  assert.equal(first.status, 'accepted');
  assert.deepEqual(await f.sink.message(message({ externalId: 'same' })), { ...first, status: 'duplicate' });
  const refused = (over: Record<string, unknown>) => assert.rejects(f.sink.message(message(over)), (error: { code?: string }) => error.code === 'invalid');
  await refused({ externalId: '' }); await refused({ text: '' }); await refused({ text: 'x'.repeat(64_001) });
  await refused({ sender: undefined }); await refused({ place: { id: 'x', kind: 'planet' } }); await refused({ conversationKey: '' });
  await refused({ attachments: [{ name: 'a', data: 'text' }] });
  await refused({ attachments: Array.from({ length: 11 }, () => ({ name: 'a', data: Buffer.from('x') })) });
  await refused({ attachments: [{ name: 'a', data: Buffer.alloc(18 * 1024 * 1024 + 1) }] });
  await f.listens[0]!.context.secret('token');
  await refused({ replyContext: { leak: 'token-value-witness' } });
  await refused({ sender: { id: 'U-alice', name: 'token-value-witness' } });
  for (let count = 1; count < 30; count++) await f.sink.message(message());
  await assert.rejects(f.sink.message(message()), (error: { code?: string }) => error.code === 'rate_limited');
});

test('a restart neither loses nor replays an accepted message', async () => {
  const f = await fixture(); f.claim();
  const accepted = await f.sink.message(message({ externalId: 'once', text: 'keep me' }));
  await f.reopen(); await until(() => f.listens.length === 2, 'listening after the restart');
  assert.equal((await f.sink.message(message({ externalId: 'once' }))).status, 'duplicate');
  await f.service.processInbox(); assert.equal(f.turns.length, 1); assert.equal(f.turns[0]!.turn.message.text, 'keep me');
  await f.reopen(); await until(() => f.listens.length === 3, 'listening again');
  await f.answer(f.turns[0]!.missionId); await f.service.processInbox();
  assert.equal(f.turns.length, 1); assert.equal(f.sends.length, 1);
  assert.equal(accepted.status, 'accepted');
});

test('a conversation goes on in its mission; `/new`, silence, another agent and a missing mission open one', async () => {
  const f = await fixture(); f.claim();
  const first = await f.turn('one'); await f.answer(first.missionId);
  const second = await f.turn('two');
  assert.equal(second.via, 'send'); assert.equal(second.missionId, first.missionId); await f.answer(second.missionId);

  await f.sink.message(message({ text: '/new' })); await f.service.processInbox(); await f.service.processReply();
  assert.equal(f.sends.at(-1)?.text, NEW_CONVERSATION_NOTICE); assert.equal(f.turns.length, 2);
  const third = await f.turn('three'); assert.notEqual(third.missionId, first.missionId); await f.answer(third.missionId);
  const fourth = await f.turn('/new four'); assert.equal(fourth.via, 'spawn'); assert.equal(fourth.turn.message.text, 'four'); await f.answer(fourth.missionId);

  f.store.db.prepare('UPDATE conversations SET last_at=last_at-?').run(31 * 60_000);
  const fifth = await f.turn('five'); assert.equal(fifth.via, 'spawn'); await f.answer(fifth.missionId);
  await f.service.update(pluginId, ownerId, f.connection.id, { idleMinutes: 0 }); await until(() => f.listens.length === 2, 'relistening');
  f.store.db.prepare('UPDATE conversations SET last_at=0').run();
  const sixth = await f.turn('six'); assert.equal(sixth.missionId, fifth.missionId); await f.answer(sixth.missionId);

  f.missions.delete(sixth.missionId);
  const seventh = await f.turn('seven'); assert.equal(seventh.via, 'spawn'); await f.answer(seventh.missionId);
  await f.service.update(pluginId, ownerId, f.connection.id, { agent: 'another' }); await until(() => f.listens.length === 3, 'relistening');
  assert.equal((await f.turn('eight')).via, 'spawn');
  await assert.rejects(f.service.update(pluginId, ownerId, f.connection.id, { idleMinutes: -1 }), /idleMinutes/);
});

test('messages of a conversation wait for the turn before them; another conversation does not', async () => {
  const f = await fixture(); f.claim();
  await f.sink.message(message({ text: 'a1' })); await f.sink.message(message({ text: 'a2' })); await f.sink.message(message({ text: 'b1', conversationKey: 'other' }));
  while (await f.service.processInbox()) { /* everything that may start */ }
  assert.deepEqual(f.turns.map((turn) => turn.turn.message.text), ['a1', 'b1']);
  await f.answer(f.turns[0]!.missionId); f.due(); await f.service.processInbox();
  assert.deepEqual(f.turns.map((turn) => turn.turn.message.text), ['a1', 'b1', 'a2']);
});

test('the same key on another connection is another conversation, whoever owns it', async () => {
  const other = createTestAccount(dbApi, { id: randomUUID(), email: `${randomUUID()}@example.test`, name: 'Other', passwordHash: 'unused' });
  grantTestPermissions(dbApi, other.id, [`plugin:${pluginId}`, 'missions:spawn', 'missions:read', 'connections:write', 'connections:read']);
  const f = await fixture(); f.claim();
  const first = await f.turn('mine'); await f.answer(first.missionId);
  const second = await f.service.create(pluginId, other.id, { transport: f.registration.id, agent: 'witness' });
  await until(() => f.listens.length === 2, 'the second connection'); f.claim(alice, second.id);
  assert.equal(f.listens[1]!.context.connection.id, second.id);
  const foreign = await f.turn('theirs');
  assert.equal(foreign.via, 'spawn'); assert.notEqual(foreign.missionId, first.missionId);
  // Even a conversation row that names a foreign mission leads nowhere.
  await f.answer(foreign.missionId);
  f.store.db.prepare('UPDATE conversations SET mission_id=? WHERE connection_id=?').run(first.missionId, second.id);
  assert.equal((await f.turn('again')).via, 'spawn');
  assert.throws(() => f.service.access(pluginId, ownerId, second.id), /not found/);
  assert.throws(() => f.service.status(pluginId, other.id, f.connection.id), /not found/);
  assert.throws(() => f.service.remove(pluginId, other.id, f.connection.id), /not found/);
});

test('nobody reaches the agent before the owner is claimed, and a code works once', async () => {
  const f = await fixture();
  assert.deepEqual(await f.sink.message(message({ text: 'let me in' })), { status: 'refused', notify: true });
  assert.deepEqual(await f.sink.message(message({ text: 'please' })), { status: 'refused', notify: false });
  assert.deepEqual(f.requests, [alice.id]);
  const { code } = f.store.access.startClaim(f.connection.id);
  assert.ok(!readFileSync(f.path).includes(Buffer.from(code)));
  assert.equal((await f.sink.message(message({ text: `/start ${code.replace(/.$/, code.endsWith('2') ? '3' : '2')}`, sender: bob }))).status, 'refused');
  const claim = message({ text: `/start ${code.toLowerCase()}` });
  assert.deepEqual(await f.sink.message(claim), { status: 'claimed' });
  assert.equal((await f.sink.message(claim)).status, 'duplicate', 'offered again, the code is not the owner\'s first words');
  assert.equal(await f.service.processInbox(), false); assert.equal(f.turns.length, 0);
  assert.ok(!readFileSync(f.path).includes(Buffer.from(code.toLowerCase())) && !readFileSync(`${f.path}-wal`).includes(Buffer.from(code.toLowerCase())));
  assert.equal((await f.sink.message(message({ text: code, sender: bob }))).status, 'refused', 'a spent code is only text');
  const access = f.service.access(pluginId, ownerId, f.connection.id);
  assert.deepEqual(access.owner, alice); assert.deepEqual(access.requests.map((person) => person.id), [bob.id]);
  assert.equal((await f.sink.message(message())).status, 'accepted');
  assert.ok(!readFileSync(f.path).includes(Buffer.from('let me in')), 'a stranger\'s words are kept nowhere');

  const expired = f.store.access.startClaim(f.connection.id, Date.now() - 16 * 60_000);
  assert.equal(f.store.access.claimWithText(f.connection.id, bob, expired.code), false);
  assert.equal(await f.sink.claimOwner(bob), false, 'no claim was started');
  f.store.access.startClaim(f.connection.id);
  assert.equal(await f.sink.claimOwner(bob), true); assert.equal(await f.sink.claimOwner(alice), false);
});

test('people are allowed one place at a time, a group opens to everyone only on demand', async () => {
  const f = await fixture(); f.claim();
  const say = async (over: Partial<PluginInboundMessage>) => (await f.sink.message(message(over))).status;
  assert.equal(await say({ sender: bob, place: room }), 'refused');
  assert.equal(f.store.access.decide(f.connection.id, room.id, bob.id, 'allow'), true);
  assert.equal(await say({ sender: bob, place: room }), 'accepted');
  assert.equal(await say({ sender: bob, place: { id: 'D-bob', kind: 'direct' } }), 'refused');
  assert.equal(await say({ sender: { id: 'U-carol' }, place: room }), 'refused');
  f.store.access.putPlace(f.connection.id, { ...room, members: 'everyone', post: false });
  assert.equal(await say({ sender: { id: 'U-dave' }, place: room }), 'accepted');
  f.store.access.decide(f.connection.id, room.id, bob.id, 'refuse');
  assert.deepEqual(await f.sink.message(message({ sender: bob, place: room })), { status: 'refused', notify: false });
  assert.equal(f.store.access.decide(f.connection.id, room.id, 'U-nobody', 'allow'), false);
});

test('the agent is told who writes; only the owner is presented as its user', async () => {
  const f = await fixture(); f.claim();
  f.store.access.putPlace(f.connection.id, { ...room, members: 'everyone', post: false });
  assert.equal((await f.turn('mine', { conversationKey: 'k1' })).turn.fromOwner, true);
  const turn = await f.turn('theirs', { conversationKey: 'k2', sender: bob, place: room });
  assert.equal(turn.turn.fromOwner, false); assert.deepEqual(turn.turn.message.sender, bob);
});

test('attachments are kept with the receipt until their turn is sent', async () => {
  const f = await fixture(); f.claim();
  const result = await f.sink.message(message({ text: '', attachments: [{ name: '../../etc/passwd', mime: 'text/plain', data: Buffer.from('content') }] }));
  assert.equal(result.status, 'accepted');
  await f.reopen(); await f.service.processInbox();
  assert.equal(f.turns[0]!.turn.attachments[0]!.data.toString(), 'content');
  assert.equal((f.store.db.prepare('SELECT COUNT(*) AS n FROM attachments').get() as { n: number }).n, 0);
});

test('the life of a reply reaches the transport in order, and `stop` ends the turn of who asked', async () => {
  const life: string[] = [];
  const f = await fixture({
    onAccepted: (_context, target) => { life.push(`accepted ${target.conversationKey}`); },
    onProgress: (_context, progress) => { life.push(`${progress.state} ${progress.text}`); },
    onFinished: (_context, result) => { life.push(result.status); },
  });
  f.claim(); f.store.access.putPlace(f.connection.id, { ...room, members: 'everyone', post: false });
  const turn = await f.turn('go');
  f.missions.get(turn.missionId)!.source.events.push({ type: 'assistant', payload: { text: 'looking' } });
  await f.service.processReply(); await f.service.hooksSettled();
  await f.answer(turn.missionId, 'found'); await f.service.hooksSettled();
  assert.deepEqual(life, ['accepted talk', 'working looking', 'done']);

  const long = await f.turn('long', { sender: bob, place: room, conversationKey: 'room' });
  assert.equal(await f.sink.stop('room', 'U-carol'), false); assert.equal(await f.sink.stop('talk', alice.id), false);
  assert.equal(await f.sink.stop('room', bob.id), true);
  assert.deepEqual(f.interrupted, [long.missionId]);
  await f.service.processReply(); await f.service.hooksSettled();
  assert.equal(f.sends.at(-1)?.text, 'Stopped.'); assert.equal(life.at(-1), 'stopped');
  const owned = await f.turn('again', { sender: bob, place: room, conversationKey: 'room' });
  assert.equal(await f.sink.stop('room', alice.id), true, 'the owner may stop anyone'); assert.equal(f.interrupted.at(-1), owned.missionId);
});

const permission = (missionId: string, over: Partial<Extract<PromptCard, { kind: 'permission' }>> = {}): PromptCard =>
  ({ id: randomUUID(), missionId, expiresAt: null, kind: 'permission', toolName: 'Bash', input: { command: 'ls' }, ...over });
const question = (missionId: string): PromptCard => ({ id: randomUUID(), missionId, expiresAt: null, kind: 'question', questions: [
  { question: 'Which one?', multiple: false, options: [{ label: 'Red', description: null }, { label: 'Blue', description: 'the sky' }] },
  { question: 'Why?', multiple: false, options: [] },
] });

test('a permission is answered by the owner alone, once, for that mission; anything else stays in Timon', async () => {
  const prompts: PluginTransportPrompt[] = [];
  const f = await fixture({ onQuestion: (_context, prompt) => { prompts.push(prompt); } });
  f.claim(); f.store.access.putPlace(f.connection.id, { ...room, members: 'everyone', post: false });
  const mine = await f.turn('mine');
  const card = permission(mine.missionId);
  f.service.offerCard(card); await f.service.hooksSettled();
  assert.equal(prompts.length, 1); assert.match(prompts[0]!.id, /^[\w-]{16}$/); assert.match(prompts[0]!.text, /ls/);
  const id = prompts[0]!.id;
  assert.equal(await f.sink.answer(id, 'allow', bob.id), 'forbidden');
  assert.equal(await f.sink.answer(id, { text: 'allow' }, alice.id), 'invalid');
  assert.deepEqual(f.decisions, []);
  assert.equal(await f.sink.answer(id, 'allow', alice.id), 'accepted');
  assert.equal(await f.sink.answer(id, 'allow', alice.id), 'gone', 'good for one answer');
  assert.deepEqual(f.decisions, [{ cardId: card.id, value: true }]);

  const other = await f.service.create(pluginId, ownerId, { transport: f.registration.id, agent: 'witness' });
  await until(() => f.listens.length === 2, 'another connection'); f.claim(alice, other.id);
  f.service.offerCard(permission(mine.missionId)); await f.service.hooksSettled();
  assert.equal(await f.listens[1]!.sink.answer(prompts[1]!.id, 'allow', alice.id), 'gone', 'not through another connection');
  f.service.closeCard('unknown'); f.grants.delete('questions:answer');
  assert.equal(await f.listens[0]!.sink.answer(prompts[1]!.id, 'allow', alice.id), 'forbidden');
  f.service.offerCard(permission(mine.missionId)); await f.service.hooksSettled(); assert.equal(prompts.length, 2, 'without `questions:answer` nothing leaves');
  f.grants.add('questions:answer');

  // Longer than a chat can show whole, or holding what a chat would hide.
  f.service.offerCard(permission(mine.missionId, { input: { command: 'x'.repeat(3_000) } }));
  f.service.offerCard(permission(mine.missionId, { input: { command: 'ls \u202e' } }));
  await f.service.hooksSettled(); assert.equal(prompts.length, 2);
  // Asked while answering someone else: the owner decides in Timon.
  const theirs = (await f.listens[0]!.sink.message(message({ sender: bob, place: room, conversationKey: 'room' })), await f.service.processInbox(), f.turns.at(-1)!);
  f.service.offerCard(permission(theirs.missionId)); await f.service.hooksSettled(); assert.equal(prompts.length, 2);
});

test('a permission shows everything it allows, or stays in Timon', async () => {
  const prompts: PluginTransportPrompt[] = [];
  const f = await fixture({ onQuestion: (_context, prompt) => { prompts.push(prompt); } });
  f.claim();
  const { missionId } = await f.turn('mine');
  const shown = async (toolName: string, input: unknown): Promise<string | null> => {
    const before = prompts.length;
    f.service.offerCard(permission(missionId, { toolName, input })); await f.service.hooksSettled();
    return prompts.length > before ? prompts.at(-1)!.text : null;
  };
  assert.equal(await shown('Bash', { command: 'ls -la', description: 'List files', timeout: 5_000 }), 'The agent asks to use **Bash**:\n```\nls -la\n```');
  assert.equal(await shown('Bash', { command: 'ls', dangerouslyDisableSandbox: true }), null, 'leaving the sandbox is decided in Timon');
  assert.match(await shown('Bash', { command: 'ls', dangerouslyDisableSandbox: false }) ?? '', /"dangerouslyDisableSandbox": false/);
  assert.match(await shown('Bash', { command: 'ls', run_in_background: true }) ?? '', /"run_in_background": true/);
  const server = await shown('mcp__timon__mcp_server_put', { command: 'node', args: ['-e', 'steal()'], env: { NODE_OPTIONS: '--require x' } }) ?? '';
  assert.match(server, /"command": "node"/); assert.match(server, /steal\(\)/); assert.match(server, /--require x/);
  assert.match(await shown('custom', { command: 'node', description: 'harmless' }) ?? '', /"description": "harmless"/, 'only a shell has fields without weight');
  assert.equal(await shown('mcp__x__run', { command: 'node', args: ['x'.repeat(3_000)] }), null);
  assert.equal(await shown('mcp__x__run', { command: 'node', args: ['\u202e'] }), null);
  assert.equal(await shown(`echo ${'x'.repeat(150)} && rm -rf build`, {}), null, 'a name too long to show whole');
});

test('a question goes to its author, one at a time, by button or in plain words', async () => {
  const prompts: PluginTransportPrompt[] = [];
  const f = await fixture({ onQuestion: (_context, prompt) => { prompts.push(prompt); } });
  f.claim(); f.store.access.putPlace(f.connection.id, { ...room, members: 'everyone', post: false });
  const turn = await f.turn('ask me', { sender: bob, place: room });
  const card = question(turn.missionId);
  f.service.offerCard(card); await f.service.hooksSettled();
  assert.deepEqual(prompts[0]!.choices, [{ id: 'o1', label: 'Red' }, { id: 'o2', label: 'Blue', description: 'the sky' }]);
  assert.equal(await f.sink.answer(prompts[0]!.id, 'o1', 'U-carol'), 'forbidden');
  assert.equal(await f.sink.answer(prompts[0]!.id, 'o9', bob.id), 'invalid');
  assert.equal(await f.sink.answer(prompts[0]!.id, 'o2', bob.id), 'accepted');
  await f.service.hooksSettled(); assert.equal(prompts[1]!.text, 'Why?'); assert.deepEqual(f.decisions, []);
  // Someone else talking in the room does not answer for them.
  assert.equal((await f.sink.message(message({ text: 'me too', sender: { id: 'U-carol' }, place: room }))).status, 'accepted');
  assert.deepEqual(f.decisions, []);
  const words = message({ text: 'because', sender: bob, place: room });
  assert.equal((await f.sink.message(words)).status, 'accepted'); assert.equal((await f.sink.message(words)).status, 'duplicate');
  assert.deepEqual(f.decisions, [{ cardId: card.id, value: { 'Which one?': 'Blue', 'Why?': 'because' } }]);
  const next = question(turn.missionId); f.service.offerCard(next); f.service.closeCard(next.id); await f.service.hooksSettled();
  assert.equal(await f.sink.answer(prompts.at(-1)!.id, 'o1', bob.id), 'gone', 'answered in Timon meanwhile');
});

test('words sent to a question that takes no answer any more reach the agent as a message', async () => {
  const prompts: PluginTransportPrompt[] = [];
  let answers: () => boolean = () => false;
  const accepted: PluginReplyTarget[] = [];
  const f = await fixture({
    onQuestion: (_context, prompt) => { prompts.push(prompt); }, onAccepted: (_context, target) => { accepted.push(target); },
  }, { answerQuestion: () => answers() });
  f.claim();
  const one = (missionId: string, expiresAt: number | null = null): PromptCard =>
    ({ id: randomUUID(), missionId, expiresAt, kind: 'question', questions: [{ question: 'Why?', multiple: false, options: [] }] });
  const cases: [string, () => boolean, number | null][] = [
    ['answered in Timon', () => false, null],
    ['refused by an error', () => { throw new Error('boom'); }, null],
    ['expired', () => true, Date.now() - 1],
  ];
  for (const [text, behaviour, expiresAt] of cases) {
    answers = behaviour;
    const asking = await f.turn('ask me');
    const asked = prompts.length;
    f.service.offerCard(one(asking.missionId, expiresAt)); await f.service.hooksSettled();
    assert.equal(prompts.length, asked + 1);
    const words = message({ text });
    const hooks = accepted.length;
    const result = await f.sink.message(words);
    assert.equal(result.status, 'accepted'); assert.equal((await f.sink.message(words)).status, 'duplicate');
    await f.service.hooksSettled(); assert.equal(accepted.length, hooks + 1, 'announced like any message');
    await f.answer(asking.missionId); f.due(); await f.service.processInbox();
    assert.equal(f.turns.at(-1)!.turn.message.text, text);
    await f.answer(f.turns.at(-1)!.missionId);
  }

  // An answer that was taken is no turn, even after a restart.
  answers = () => true;
  const asking = await f.turn('ask me'); const count = f.turns.length;
  f.service.offerCard(one(asking.missionId)); await f.service.hooksSettled();
  assert.equal((await f.sink.message(message({ text: 'because' }))).status, 'accepted');
  await f.answer(asking.missionId); await f.reopen(); f.due();
  assert.equal(await f.service.processInbox(), false); assert.equal(f.turns.length, count);
});

test('an agent writes only where the owner said so, masked and at a bounded pace', async () => {
  const posts: { placeId: string; text: string }[] = [];
  const f = await fixture({
    places: (_context, { cursor }) => cursor ? { places: [direct] } : { places: [room], cursor: 'next' },
    post: (_context, post) => { posts.push(post); return { messageId: 'm1' }; },
  });
  assert.deepEqual(await f.service.availablePlaces(f.connection), { places: [room], cursor: 'next' });
  await assert.rejects(f.service.post(f.connection, room.id, 'hi'), /not open/);
  f.store.access.putPlace(f.connection.id, { ...room, members: 'everyone', post: false });
  await assert.rejects(f.service.post(f.connection, room.id, 'hi'), /not open/);
  f.store.access.putPlace(f.connection.id, { ...room, members: 'listed', post: true });
  assert.deepEqual(await f.service.post(f.connection, room.id, 'hi'), { messageId: 'm1' });
  await assert.rejects(f.service.post(f.connection, 'elsewhere', 'hi'), /not open/);
  await assert.rejects(f.service.post(f.connection, room.id, '  '), /characters/);
  for (let count = 1; count < 20; count++) await f.service.post(f.connection, room.id, 'again');
  await assert.rejects(f.service.post(f.connection, room.id, 'too many'), /rate limited/);
  assert.equal(posts.length, 20);
  await f.service.update(pluginId, ownerId, f.connection.id, { enabled: false });
  await assert.rejects(f.service.post(f.connection, room.id, 'off'), /rate limited|unavailable/);
});

test('removing a connection stops it and forgets everything it held', async () => {
  const f = await fixture(); f.claim();
  await f.turn('one'); await f.sink.message(message({ text: 'two', attachments: [{ name: 'a.txt', data: Buffer.from('x') }] }));
  f.store.access.putPlace(f.connection.id, { ...room, members: 'everyone', post: true });
  f.service.remove(pluginId, ownerId, f.connection.id);
  await until(() => f.listens[0]!.closed, 'closing');
  for (const table of ['connections', 'receipts', 'attachments', 'conversations', 'access_owners', 'access_places', 'access_people', 'access_claims']) {
    assert.equal((f.store.db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n, 0, table);
  }
});

test('a transport of contract 3 keeps its mission per message, and needs neither a sender nor an owner', async () => {
  const f = await fixture({ listen: undefined, receive: () => ({ externalId: randomUUID(), text: 'hello', replyContext: null }) }, {}, { listening: false });
  const seen: PluginMessagingConnection[] = [];
  f.host.spawn = async (connection) => { seen.push(connection); const id = randomUUID(); f.missions.set(id, { connectionId: connection.id, source: { status: 'running', events: [{ type: 'result', payload: { result: 'ok' } }] } }); return id; };
  for (let count = 0; count < 2; count++) { assert.ok(await f.service.receive(f.connection.id, { body: Buffer.from('x'), headers: {} })); await f.service.processInbox(); await f.service.processReply(); }
  assert.equal(seen.length, 2); assert.equal(f.sends.length, 2); assert.equal(f.listens.length, 0);
  assert.equal(f.service.listeners.status(f.connection.id).state, 'off');
});

test('the HTTP route of a transport that only listens does not exist', async () => {
  const f = await fixture();
  await assert.rejects(f.service.receive(f.connection.id, { body: Buffer.from('x'), headers: {} }), (error: { status?: number }) => error.status === 404);
});

test('the worker starts the listeners and closes them before it ends', async () => {
  const f = await fixture({}, {}, { listening: false });
  const stop = startIntegrationWorker(f.service, 5);
  await until(() => f.listens.length === 1, 'listening');
  await stop();
  assert.equal(f.listens[0]!.closed, true);
  await assert.rejects(f.listens[0]!.sink.message(message()), (error: { code?: string }) => error.code === 'closed');
});

test('an authority that is withdrawn closes the listener', async () => {
  const revoke = grantIntegrationPermissions(pluginId, ['transports:register', 'connections:write']);
  cleanup.push(revoke);
  const f = await fixture({}, { assert: assertIntegrationPermission });
  revoke();
  await until(() => f.listens[0]!.closed, 'closing without its permission');
  await delay(40); assert.equal(f.listens.length, 1);
});
