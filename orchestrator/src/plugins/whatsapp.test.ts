import '../test-home.js';
import '../../tests/helpers/paid-license.js';
import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FakeRelay } from '../../../packages/messaging-kit/testing/fake-relay.js';
import { officialDriver, eventOfRoute } from '../../../packages/messaging-kit/src/official.js';
import { RelayClient } from '../../../packages/messaging-kit/src/relay/client.js';
import { createIdentitySecret, openIdentity } from '../../../packages/messaging-kit/src/relay/identity.js';
import { whatsapp } from '../../../plugins/whatsapp/src/index.js';
import { startMessagingDaemon, type MessagingDaemonOptions } from '../../tests/helpers/messaging-daemon.js';
import { waitUntil } from '../../tests/helpers/wait-until.js';
import { requestPermission } from '../permissions.js';
import { readManifest } from './manifest.js';
import { resolveBuiltins } from './builtin.js';

const root = new URL('../../../plugins/whatsapp/', import.meta.url);
const { apply } = await import(new URL('lib/index.js', root).href) as Pick<MessagingDaemonOptions, 'apply'>;
const input = { mode: 'official', agent: 'witness' };

async function setup(t: TestContext) {
  const relay = await FakeRelay.start();
  const daemon = await startMessagingDaemon({ id: 'whatsapp', apply, relay: relay.url });
  t.after(async () => { await daemon.close(); await relay.close(); });
  return { relay, daemon };
}

async function linked(t: TestContext) {
  const { relay, daemon } = await setup(t);
  const made = await daemon.plugin('POST', '/connections', input);
  assert.equal(made.status, 200, made.text);
  const { id } = made.body.connection as { id: string };
  await waitUntil(() => daemon.status(id).state === 'online', 'the listener');
  await daemon.connection('POST', id, 'claim', {});
  const { body } = await daemon.plugin('POST', `/connections/${id}/link`, {});
  assert.match(String(body.url), /^https:\/\/wa\.me\/\d+\?text=[\w-]+$/);
  assert.equal(body.check, relay.check);
  assert.equal(body.groupUrl, undefined);
  const route = relay.link('33123456789', 'Ada');
  for (let tries = 0; tries < 100; tries++) {
    const rows = (await daemon.connection('GET', '')).body.connections as { access: { owner: { id: string } | null } }[];
    if (rows[0]?.access.owner?.id === route.external) return { relay, daemon, id, route };
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error('No owner');
}

test('shipped off, official only, unavailable without a relay offering WhatsApp', async (t) => {
  const pkg = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'));
  assert.equal(readManifest(pkg).ok, true);
  assert.equal(resolveBuiltins({ release: null }).find((b) => b.pkg === pkg.name)?.enabledByDefault, false);
  const { daemon, relay } = await setup(t);
  relay.platforms.whatsapp = false;
  assert.equal((await daemon.plugin('GET', '/official', undefined, null)).status, 401);
  assert.equal((await daemon.plugin('GET', '/official')).body.availability, 'off');
  assert.equal((await daemon.plugin('POST', '/connections', input)).body.reason, 'official_off');
  assert.equal((await daemon.plugin('POST', '/connections', { ...input, mode: 'own' })).body.reason, 'invalid');
  assert.deepEqual((await daemon.plugin('GET', '/connections')).body, { modes: { own: false, official: true }, connections: [] });
});

test('direct chats, reactions, typing, permission buttons and received files', async (t) => {
  const { daemon, relay, route, id } = await linked(t);
  await relay.say(route.id, { text: 'wrong', sender: { id: 'other' } });
  await relay.say(route.id, { text: 'group', place: { kind: 'group', id: 'family' } });
  const foreign = relay.addRoute(relay.connected[0]!, 'telegram', route.external);
  await relay.say(foreign.id, { text: 'another platform' });
  assert.equal(daemon.receipts().length, 0);
  const data = Buffer.alloc(300_000, 42);
  await relay.say(route.id, { text: 'read', files: [{ name: 'test.pdf', data }] });
  await daemon.until(() => relay.of('react').some(({ args }) => args.state === 'done'), 'reply');
  assert.deepEqual(daemon.prompts[0]?.files, ['test.pdf']);
  assert.equal(relay.of('send')[0]?.args.text, 'the answer');
  assert.ok(relay.of('typing').length);
  assert.equal(relay.of('react')[0]?.args.state, 'seen');
  assert.equal((await daemon.plugin('POST', `/connections/${id}/link`, {}, null)).status, 401);
  assert.equal((await daemon.plugin('POST', `/connections/${id}/link`, {}, daemon.signIn())).status, 404);
  daemon.agent.answer = null;
  await relay.say(route.id, { text: 'next' });
  await daemon.until(() => daemon.receipts().filter((r) => r.mission_id === daemon.prompts[0]?.missionId).length === 2, 'next turn');
  const decision = requestPermission({ mission_id: daemon.prompts[0]!.missionId, agent: 'witness', tool_name: 'Bash', input: { command: 'ls' }, tool_use_id: crypto.randomUUID() });
  const asked = () => relay.of('send').find(({ args }) => Array.isArray(args.buttons));
  await daemon.until(() => Boolean(asked()), 'buttons');
  await relay.press(asked()!, 'deny');
  assert.equal((await decision).behavior, 'deny');
});

test('outgoing files use the signed reply and the same window on every chunk', async (t) => {
  const relay = await FakeRelay.start();
  const values = new Map<string, unknown>();
  const official = whatsapp({
    async get<T>(key: string) { return values.get(key) as T | undefined; },
    async set(key, value) { values.set(key, value); },
    async del(key) { values.delete(key); },
    async list() { return []; },
  });
  assert.equal(official.validateLink?.('https://wa.me.example.test/123456?text=1234567890123456'), false);
  const data = Buffer.alloc(300_000, 42);
  let blocked = false;
  const client = new RelayClient({
    url: relay.url, client: 'timon/test', identity: openIdentity(createIdentitySecret()),
    beforeCall: (route, op) => official.beforeCall!('test', route, op),
    async onEvent(route, event) {
      if (!await official.accept!('test', route, event)) return;
      const { reply } = eventOfRoute(route, event, official);
      try { await driver.sendFile!(reply, { name: 'file.pdf', mime: 'application/pdf', data }); }
      catch { blocked = true; }
    },
  });
  const driver = officialDriver(client, official);
  t.after(async () => { await client.close(); await relay.close(); });
  client.start();
  await client.startLink('whatsapp');
  const route = relay.link('33123456789');
  await relay.say(route.id, { at: Date.now() - 86_400_000, text: 'old' });
  assert.ok(blocked);
  await relay.say(route.id, { text: 'send' });
  assert.equal(relay.of('file.send').length, 1);
  assert.deepEqual(relay.of('file.send')[0]?.args.data, data);
});

test('only a WhatsApp link is offered, and unlinking forgets the window of that route alone', async () => {
  const rows = new Map<string, unknown>([['window/c1/r1/', 1], ['window/c1/r2/', 2], ['window/c2/r1/', 3]]);
  const official = whatsapp({
    get: async <T,>(key: string) => rows.get(key) as T | undefined,
    set: async (key: string, value: unknown) => { rows.set(key, value); },
    del: async (key: string) => { rows.delete(key); },
    list: async (prefix = '') => [...rows].filter(([key]) => key.startsWith(prefix)).map(([key, value]) => ({ key, value })),
  } as unknown as Parameters<typeof whatsapp>[0]);
  assert.ok(official.validateLink!('https://wa.me/33123456789?text=abcdefghijklmnop'));
  for (const url of ['https://wa.me.example.test/33123456789?text=abcdefghijklmnop', 'http://wa.me/33123456789?text=abcdefghijklmnop', 'https://wa.me/33123456789']) {
    assert.ok(!official.validateLink!(url), url);
  }
  await official.forget!('c1', 'r1');
  assert.deepEqual([...rows.keys()], ['window/c1/r2/', 'window/c2/r1/']);
  await official.forget!('c1');
  assert.deepEqual([...rows.keys()], ['window/c2/r1/']);
});

test('expired replies remain visible with the reason and posts need a fresh message in the same chat', async (t) => {
  const { daemon, relay, route, id } = await linked(t);
  await relay.say(route.id, { text: 'old', at: Date.now() - 86_400_000 });
  await daemon.until(() => Boolean(daemon.receipts()[0]?.last_error), 'reason');
  const receipt = daemon.receipts()[0]!;
  assert.match(String(receipt.last_error), /24 hours/);
  assert.equal(receipt.reply_text, 'the answer');
  assert.equal(relay.calls.length, 0);
  const agent = daemon.missionToken(daemon.prompts[0]!.missionId);
  const post = () => daemon.connection('POST', id, 'post', { place: route.external, text: 'report' }, agent);
  assert.equal((await post()).status, 403);
  await daemon.connection('PUT', id, 'places', { id: route.external, kind: 'direct', members: 'listed', post: true });
  assert.match((await post()).text, /24 hours/);
  assert.equal(relay.of('post').length, 0);
  await relay.say(route.id, { text: 'new' });
  assert.equal((await post()).status, 201);
  await daemon.restart();
  await waitUntil(() => daemon.status(id).state === 'online', 'restart');
  assert.equal((await post()).status, 201);
  assert.equal(relay.of('post').length, 2);
  await daemon.until(() => Number(daemon.receipts().find((r) => r.id === receipt.id)?.attempts) > 1, 'a retried reply');
  assert.match(String(daemon.receipts().find((r) => r.id === receipt.id)?.last_error), /24 hours/);
  assert.equal(daemon.receipts().find((r) => r.id === receipt.id)?.stage, 'reply');
});
