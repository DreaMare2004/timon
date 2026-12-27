import '../test-home.js';
import '../../tests/helpers/paid-license.js';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { test, type TestContext } from 'node:test';
import { WebSocketServer, type WebSocket as Peer } from 'ws';
import type { DriverSession, InboundEvent, MessagingPlatform } from '../../../packages/messaging-kit/src/index.js';
import { Voice } from '../../../packages/messaging-kit/src/voice.js';
import { FakeRelay } from '../../../packages/messaging-kit/testing/fake-relay.js';
import { startMessagingDaemon } from '../../tests/helpers/messaging-daemon.js';
import { waitUntil } from '../../tests/helpers/wait-until.js';
import { resolveBuiltins } from './builtin.js';
import { readManifest } from './manifest.js';

// Exercise the exact package the daemon loads, including its bundled schemas.
const { discord, apply } = await import(new URL('../../../plugins/discord/lib/index.js', import.meta.url).href) as { discord: MessagingPlatform; apply: typeof import('../../../plugins/discord/src/index.js').apply };
const own = discord.own!;
const bot = { id: '90', username: 'Tim', bot: true };
const author = { id: '20', username: 'Ada' };
const dm = { id: '1', channel_id: '10', type: 0, author, content: 'hello', attachments: [], mentions: [] };
const token = 'dummy-credential';

/** A local Gateway in the place of Discord's, until `stop`. */
async function fakeGateway() {
  const server = new WebSocketServer({ host: '127.0.0.1', port: 0 });
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const { port } = address;
  const Native = globalThis.WebSocket;
  const urls: string[] = [];
  globalThis.WebSocket = class extends Native {
    constructor(url: string | URL) {
      urls.push(String(url));
      super('ws://127.0.0.1:' + port);
    }
  };
  const packets: { op: number; d: unknown }[] = [];
  let peer!: Peer;
  let ack = true;
  const frame = (op: number, d: unknown, name?: string, s?: number) => peer.send(JSON.stringify({ op, d, t: name, s }));
  server.on('connection', (ws) => {
    peer = ws;
    ws.on('message', (raw) => {
      const packet = JSON.parse(String(raw));
      packets.push(packet);
      if (packet.op === 1 && ack) ws.send('{"op":11,"d":null}');
      if (packet.op === 2) frame(0, { session_id: 'session', resume_gateway_url: 'wss://gateway-us-east1-b.discord.gg', user: bot }, 'READY', 1);
      if (packet.op === 6) frame(0, {}, 'RESUMED', 9);
    });
    frame(10, { heartbeat_interval: 150 });
  });
  return {
    urls, packets, frame,
    cut: (code: number, reason: string) => peer.close(code, reason),
    mute: () => { ack = false; },
    dispatch: (type: string, value: unknown, s = 8) => frame(0, value, type, s),
    async stop() {
      globalThis.WebSocket = Native;
      for (const ws of server.clients) ws.terminate();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };
}

async function gateway(t: TestContext, secret = token) {
  const { stop, cut, ...server } = await fakeGateway();
  const events: InboundEvent[] = [];
  const errors: string[] = [];
  const calls: { url: string; init?: RequestInit }[] = [];
  const replies: (Response | Promise<Response>)[] = [];
  let online = 0;
  const session: DriverSession = {
    signal: new AbortController().signal, config: {}, secrets: { token: secret },
    log: { info() {}, warn() {}, error() {} },
    async fetch(input, init) {
      calls.push({ url: String(input), init });
      return replies.shift() ?? Response.json({ id: '123' });
    },
    online() { online++; }, connecting() {}, failed(error) { errors.push(String(error)); },
    async receive(event) { events.push(event); },
  };
  const driver = await own.open(session);
  t.after(async () => { await driver.close(); await stop(); });
  await waitUntil(() => online === 1, 'READY', 3_000);
  return {
    ...server, session, driver, events, calls, errors,
    cut: (code: number) => cut(code, secret),
    /** The next answers of Discord, in order. */
    reply: (...next: (Response | Promise<Response>)[]) => { replies.push(...next); },
  };
}

test('disabled by default, verified bot identity, least privilege invitation and safe refusals', async () => {
  const manifest = JSON.parse(readFileSync(new URL('../../../plugins/discord/package.json', import.meta.url), 'utf8'));
  const parsed = readManifest(manifest);
  assert.ok(parsed.ok, JSON.stringify(parsed));
  assert.equal(resolveBuiltins({ release: null }).find((b) => b.pkg === manifest.name)?.enabledByDefault, false);
  const input = { secrets: { token }, signal: new AbortController().signal, config: {} };
  const identity = await own.identify({ ...input, fetch: async (url, init) => {
    assert.equal(String(url), 'https://discord.com/api/v10/users/@me');
    assert.equal(new Headers(init?.headers).get('authorization'), 'Bot ' + token);
    return Response.json(bot);
  } });
  assert.equal(identity.name, bot.username);
  const link = new URL(identity.url!);
  assert.deepEqual(Object.fromEntries(link.searchParams), { client_id: '90', scope: 'bot', permissions: String(2 ** 38 + 1024 + 2048 + 64 + 32768 + 65536) });
  for (const fetch of [async () => new Response(token, { status: 401 }), async () => { throw Error(token); }]) {
    await assert.rejects(own.identify({ ...input, fetch }), (error: Error) => !error.message.includes(token));
  }
});

test('heartbeat, lost ACK, resume at the last sequence, and invalid session starts over', async (t) => {
  const g = await gateway(t);
  const identify = g.packets.find((p) => p.op === 2)?.d as { intents: number };
  assert.equal(identify.intents, 4609);
  g.dispatch('MESSAGE_CREATE', dm);
  g.frame(1, null);
  await waitUntil(() => g.packets.some(({ op, d }) => op === 1 && d === 8), 'heartbeat');
  g.mute();
  await waitUntil(() => g.packets.some(({ op }) => op === 6), 'resume', 4_000);
  assert.equal(g.urls[1], 'wss://gateway-us-east1-b.discord.gg/?v=10&encoding=json');
  assert.deepEqual(g.packets.find(({ op }) => op === 6)?.d, { token, session_id: 'session', seq: 8 });
  g.frame(9, false);
  await waitUntil(() => g.packets.filter(({ op }) => op === 2).length === 2, 'new session', 6_000);
  assert.equal(g.urls[2], g.urls[0]);
});

test('a heartbeat Discord asks for does not count as a missing ACK at the next tick', async (t) => {
  t.mock.method(Math, 'random', () => 0.99);
  const g = await gateway(t);
  g.mute();
  g.frame(1, null);
  await waitUntil(() => g.packets.length >= 3, 'the regular heartbeat', 2_000);
  assert.deepEqual(g.packets.slice(0, 3).map(({ op }) => op), [2, 1, 1], 'still the same connection');
});

for (const code of [4004, 4014]) test(`fatal close ${code} explains the problem and stops even across host retries`, async (t) => {
  const g = await gateway(t, token + code);
  g.cut(code);
  await waitUntil(() => g.errors.length > 0, 'permanent error', 2_000);
  assert.match(g.errors[0]!, code === 4004 ? /token/ : /intent/);
  assert.ok(!g.errors[0]!.includes(token));
  assert.throws(() => own.open(g.session), /Discord/);
  assert.equal(g.urls.length, 1);
});

test('only DMs, mentions, replies and our buttons arrive, with parent access and separate threads', async (t) => {
  const g = await gateway(t);
  const group = { ...dm, guild_id: '60', channel_id: '61' };
  g.dispatch('GUILD_CREATE', { id: '60', name: 'Lab', channels: [{ id: '61', type: 0, name: 'notes' }, { id: '63', type: 2, name: 'voice' }, { id: '64', type: 4, name: 'category' }], threads: [{ id: '62', type: 11, parent_id: '61' }] });
  g.dispatch('MESSAGE_CREATE', group);
  g.dispatch('MESSAGE_CREATE', { ...dm, author: bot });
  g.dispatch('MESSAGE_CREATE', { ...dm, webhook_id: '30' });
  g.dispatch('MESSAGE_UPDATE', dm);
  g.dispatch('MESSAGE_CREATE', dm);
  g.dispatch('MESSAGE_CREATE', { ...group, id: '2', mentions: [bot], content: '<@!90> help' });
  g.dispatch('MESSAGE_CREATE', { ...group, id: '3', type: 19, channel_id: '62', referenced_message: { author: bot } });
  const click = {
    id: '4', type: 3, token: 'interaction-secret', channel_id: '62', guild_id: '60', member: { user: author },
    data: { component_type: 2, custom_id: '["yes","prompt:yes"]' }, message: { id: '55', author: bot },
  };
  g.dispatch('INTERACTION_CREATE', { ...click, member: {} });
  g.dispatch('INTERACTION_CREATE', click);
  await waitUntil(() => g.calls.length === 1 && g.events.length >= 4, 'button ACK', 2_900);
  assert.deepEqual(g.events.map((e) => [e.place.id, e.conversation, e.text]), [
    ['10', '10', 'hello'], ['61', '61', 'help'], ['61', '62', 'hello'], ['61', '62', ''],
  ]);
  assert.equal(g.events[3]?.action?.value, 'prompt:yes');
  assert.equal(g.events[3]?.sender.id, '20');
  assert.ok(!JSON.stringify(g.events).includes(click.token));
  assert.equal(g.calls[0]?.init?.body, '{"type":6}');
  assert.equal(new Headers(g.calls[0]?.init?.headers).has('authorization'), false);
  assert.deepEqual((await g.driver.places!()).places, [{ id: '61', kind: 'group', name: 'Lab / #notes' }, { id: '63', kind: 'group', name: 'Lab / #voice' }]);
});

test('balanced code, no mentions on replies, edits, posts or uploads, reactions, typing and bounded downloads', async (t) => {
  const g = await gateway(t);
  const d = g.driver;
  const reply = { channel: '62', message: '42' };
  const voice = new Voice(d, g.session.signal, 0);
  const fence = '```';
  const pieces = voice.pieces(fence + 'ts\n' + 'x'.repeat(5000) + '\n' + fence);
  assert.equal(pieces.length, 3);
  assert.ok(pieces.every((p) => p.length <= 2000 && p.startsWith(fence + 'ts') && p.endsWith(fence)));
  const message = { text: '@everyone', key: 'unique', buttons: Array.from({ length: 6 }, (_, index) => ({ id: String(index), value: 'p:' + index, label: 'Pick' })) };
  await d.send(reply, message);
  await d.edit!(reply, '123', { text: 'answered' });
  await d.post!('61', message);
  await d.sendFile!(reply, { name: 'notes.txt', mime: 'text/plain', data: Uint8Array.of(42) });
  const bodies = g.calls.map(({ init }) => JSON.parse(String(init?.body instanceof FormData ? init.body.get('payload_json') : init?.body)));
  for (const body of bodies) assert.deepEqual(body.allowed_mentions, { parse: [], replied_user: false });
  assert.deepEqual(bodies[0].components.map((row: { components: unknown[] }) => row.components.length), [5, 1]);
  assert.deepEqual(bodies[1].components, []);
  assert.equal(bodies[0].message_reference.message_id, '42');
  assert.equal(bodies[0].enforce_nonce, true);
  assert.equal(bodies[2].message_reference, undefined);
  assert.equal(((g.calls[3]!.init!.body as FormData).get('files[0]') as File).size, 1);
  await d.typing!(reply);
  await d.react!(reply, 'seen');
  await d.react!(reply, 'done');
  assert.deepEqual(g.calls.slice(4).map(({ init }) => init?.method), ['POST', 'PUT', 'DELETE', 'PUT']);
  const file = { id: 'https://cdn.discordapp.com/attachments/62/1/a?signature=temporary', size: 2, name: 'a', mime: 'text/plain' };
  await assert.rejects(d.getFile!({ ...file, id: 'https://other.invalid/file' }, g.session.signal));
  g.reply(new Response('ab'));
  assert.equal(new TextDecoder().decode(await d.getFile!(file, g.session.signal)), 'ab');
  assert.equal(g.calls.at(-1)?.init?.headers, undefined);
  g.reply(new Response('abc'));
  await assert.rejects(d.getFile!(file, g.session.signal));
  await assert.rejects(d.post!('../users', message));
});

test('an upload that lasts holds up no other conversation', async (t) => {
  const g = await gateway(t);
  let finish!: (response: Response) => void;
  g.reply(new Promise((resolve) => { finish = resolve; }));
  const upload = g.driver.sendFile!({ channel: '62', message: '42' }, { name: 'a.png', mime: 'image/png', data: Uint8Array.of(1) });
  assert.equal(await g.driver.send({ channel: '61', message: '43' }, { text: 'meanwhile', key: 'k' }), '123');
  finish(Response.json({ id: '1' }));
  await upload;
});

test('an upload Timon stops waiting for is cancelled, not left to arrive after the notice', async (t) => {
  const g = await gateway(t);
  const waiting = new AbortController();
  g.reply(new Promise((_, reject) => { waiting.signal.addEventListener('abort', () => reject(Error('aborted'))); }));
  const upload = new Voice(g.driver, g.session.signal, 0).file({ reply: { channel: '62', message: '42' }, place: '61' }, { name: 'a.png', mime: 'image/png', data: Uint8Array.of(1) }, waiting.signal);
  await waitUntil(() => g.calls.length === 1, 'the upload');
  assert.equal(g.calls[0]!.init!.signal!.aborted, false);
  waiting.abort();
  await assert.rejects(upload, { code: 'unavailable' });
  assert.equal(g.calls[0]!.init!.signal!.aborted, true);
  assert.equal(g.calls.length, 1);
});

/** One reaction every quarter of a second, setting and removing counted together. */
const spent = () => new Response(null, { status: 204, headers: { 'X-RateLimit-Bucket': 'reactions', 'X-RateLimit-Remaining': '0', 'X-RateLimit-Reset-After': '0.25' } });
const reactionsOf = (calls: { url: string; init?: RequestInit }[]) => calls.filter(({ url }) => url.includes('/reactions/')).map(({ url, init }) => [init?.method, url.split('/').at(-4), decodeURIComponent(url.split('/').at(-2)!)]);

test('no reaction is lost to a short limit, and the wait holds up no other channel', async (t) => {
  const g = await gateway(t);
  const on = (message: string) => ({ channel: '62', message });
  g.reply(spent());
  await g.driver.react!(on('1'), 'seen');
  const second = g.driver.react!(on('2'), 'seen');
  assert.equal(await g.driver.send({ channel: '61', message: '43' }, { text: 'meanwhile', key: 'k' }), '123');
  assert.equal(reactionsOf(g.calls).length, 1, 'still waiting');
  g.reply(spent());
  await second;
  g.reply(spent(), spent());
  await g.driver.react!(on('1'), 'done');
  // Discord may say it with a refusal instead: the same request goes again, in its turn.
  g.reply(Response.json({ retry_after: 0.3, global: false }, { status: 429 }));
  await g.driver.react!(on('3'), 'seen');
  assert.deepEqual(reactionsOf(g.calls), [
    ['PUT', '1', '👀'], ['PUT', '2', '👀'], ['DELETE', '1', '👀'], ['PUT', '1', '✅'], ['PUT', '3', '👀'], ['PUT', '3', '👀'],
  ]);
});

test('remaining, reset-after, bucket scope and global retry-after', async (t) => {
  const g = await gateway(t);
  const post = (id: string) => g.driver.post!(id, { text: 'hey', key: '1' });
  g.reply(Response.json({ id: '1' }, { headers: { 'X-RateLimit-Bucket': 'messages', 'X-RateLimit-Remaining': '0', 'X-RateLimit-Reset-After': '20.5' } }));
  await post('10');
  await assert.rejects(post('10'), { code: 'rate_limited' });
  assert.equal(g.calls.length, 1);
  g.reply(Response.json({ global: true }, { status: 429, headers: { 'Retry-After': '25' } }));
  await assert.rejects(post('11'), { code: 'rate_limited', retryAfterMs: 25000 });
  await assert.rejects(post('12'), { code: 'rate_limited' });
  assert.equal(g.calls.length, 2);
});

test('own bot, from its token to an answer with a file, through the package the daemon loads', async (t) => {
  const g = await fakeGateway();
  const calls: { path: string; init?: RequestInit }[] = [];
  const network: typeof fetch = async (input, init) => {
    const path = new URL(String(input)).pathname.replace('/api/v10', '');
    calls.push({ path, init });
    if (path.includes('/reactions/') || path.endsWith('/typing')) return new Response(null, { status: 204 });
    return Response.json(path === '/users/@me' ? bot : { id: '123' });
  };
  const daemon = await startMessagingDaemon({ id: 'discord', apply: (ctx) => apply(Object.create(ctx, { fetch: { value: network } })) });
  t.after(async () => { await daemon.close(); await g.stop(); });
  const made = await daemon.plugin('POST', '/connections', { mode: 'own', agent: 'witness', secrets: { token: token + 'own' } });
  assert.equal(made.status, 200, made.text);
  const { id } = made.body.connection as { id: string };
  await waitUntil(() => daemon.status(id).state === 'online', 'the listener', 5_000);
  const { body } = await daemon.connection('POST', id, 'claim', {});
  const posts = () => calls.filter(({ path, init }) => path === '/channels/10/messages' && init?.method === 'POST');
  g.dispatch('MESSAGE_CREATE', { ...dm, content: String(body.code) });
  await waitUntil(() => posts().length === 1, 'the owner is named', 5_000);
  daemon.agent.shows = [`data:image/jpeg;base64,${Buffer.from([255, 216, 255, 7]).toString('base64')}`];
  g.dispatch('MESSAGE_CREATE', { ...dm, id: '2', content: 'show me' }, 9);
  await daemon.until(() => calls.some(({ path }) => decodeURIComponent(path).includes('/2/reactions/✅')), 'the end of the turn');
  assert.equal(posts().length, 3, 'the welcome, the words, the file, and no notice');
  assert.equal(JSON.parse(String(posts()[1]!.init!.body)).content, 'the answer');
  const form = posts()[2]!.init!.body as FormData;
  const payload = JSON.parse(String(form.get('payload_json')));
  assert.equal(payload.message_reference.message_id, '2');
  assert.deepEqual(payload.allowed_mentions, { parse: [], replied_user: false });
  assert.deepEqual([...new Uint8Array(await (form.get('files[0]') as File).arrayBuffer())], [255, 216, 255, 7]);
});

test('official Discord needs an active relay, a signed-in user and a separate owner claim', async (t) => {
  const relay = await FakeRelay.start();
  const daemon = await startMessagingDaemon({ id: 'discord', relay: relay.url, apply });
  t.after(async () => { await daemon.close(); await relay.close(); });
  const start = () => daemon.plugin('POST', '/connections', { mode: 'official', agent: 'witness' });
  assert.equal((await daemon.plugin('GET', '/connections', undefined, null)).status, 401);
  relay.platforms.discord = false;
  assert.equal((await start()).body.reason, 'official_off');
  relay.platforms.discord = true;
  const made = await start();
  assert.equal(made.status, 200, made.text);
  const { id } = made.body.connection as { id: string };
  await waitUntil(() => daemon.status(id).state === 'online', 'relay online', 5_000);
  const link = await daemon.plugin('POST', `/connections/${id}/link`, {});
  assert.ok(link.body.directUrl && link.body.code && link.body.check === relay.check);
  const route = relay.link('user:20', 'Ada');
  const sender = { id: '20' };
  await relay.say(route.id, { sender, text: 'private untrusted text' });
  assert.deepEqual(daemon.prompts, []);
  assert.ok(!JSON.stringify(daemon.receipts()).includes('private untrusted text'));
  const { body } = await daemon.connection('POST', id, 'claim', {});
  await relay.say(route.id, { sender, text: String(body.code) });
  await relay.say(route.id, { sender, text: 'hello' });
  await daemon.until(() => relay.of('send').some(({ args }) => args.text === 'the answer'), 'agent answer');
  await daemon.until(() => relay.of('react').some(({ args }) => args.state === 'done'), 'completion reaction');
  assert.equal(daemon.prompts.length, 1);
  assert.ok(!JSON.stringify(daemon.receipts()).includes(String(body.code)));
});
