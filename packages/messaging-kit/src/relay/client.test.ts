/** The host's side of the relay protocol, against a relay of this machine that checks what the real one checks. */
import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { FakeRelay } from '../../testing/fake-relay.js';
import { until } from '../../testing/until.js';
import { DriverError, type InboundEvent } from '../driver.js';
import { askRelay, RelayClient, type RelayClientOptions } from './client.js';
import { createIdentitySecret, openIdentity } from './identity.js';
import { relayOrigin } from './protocol.js';

const cleanup: (() => Promise<void>)[] = [];
afterEach(async () => { for (const stop of cleanup.splice(0).reverse()) await stop(); });

const FAST = { firstDelayMs: 10, maxDelayMs: 400, handshakeMs: 1_000, patienceMs: 1_000 };

async function relay(): Promise<FakeRelay> {
  const fake = await FakeRelay.start();
  cleanup.push(() => fake.close());
  return fake;
}

function connect(url: string, options: Partial<RelayClientOptions> = {}): RelayClient & { events: InboundEvent[] } {
  const events: InboundEvent[] = [];
  const client = new RelayClient({
    url, identity: openIdentity(createIdentitySecret()), client: 'timon/test',
    onEvent: async (_route, event) => { events.push(event); },
    ...options, timing: { ...FAST, ...options.timing },
  });
  cleanup.push(() => client.close());
  client.start();
  return Object.assign(client, { events });
}

const refusedWith = (code: string) => (error: unknown) => error instanceof DriverError && error.code === code;

test('proves its identity, and says nothing else about the machine', async () => {
  const fake = await relay();
  const secret = createIdentitySecret();
  const client = connect(fake.url, { identity: openIdentity(secret) });
  await until(() => client.online);
  assert.deepEqual(fake.hellos, [{ host: openIdentity(secret).host, client: 'timon/test' }]);
  assert.equal(client.offers('telegram'), true);
});

test('never signs for a relay that says it is another one', async () => {
  const fake = await relay();
  fake.announced = 'https://relay.example.com';
  const reasons: string[] = [];
  const client = connect(fake.url, { onOffline: (reason) => { reasons.push(reason); } });
  await until(() => reasons.length > 0);
  assert.equal(fake.hellos.length, 0);
  assert.equal(client.online, false);
});

test('only https, except on this machine; an unreadable key is not quoted', () => {
  assert.equal(relayOrigin('https://relay.example.com/some/path'), 'https://relay.example.com');
  assert.equal(relayOrigin('http://127.0.0.1:8080'), 'http://127.0.0.1:8080');
  for (const address of ['http://relay.example.com', 'wss://relay.example.com', 'nowhere', '']) assert.throws(() => relayOrigin(address), /relay address/);
  assert.throws(() => openIdentity('c2VjcmV0'), (error: Error) => !error.message.includes('c2VjcmV0') && !('cause' in error && error.cause));
});

test('links, receives, acknowledges, and hears about removals', async () => {
  const fake = await relay();
  const added: string[] = [];
  const removed: string[] = [];
  const client = connect(fake.url, { onRouteAdded: (route) => { added.push(route.external); }, onRouteRemoved: (route, reason) => { removed.push(`${route.external} ${reason}`); } });
  const link = await client.startLink('discord');
  assert.ok(link.url.startsWith(fake.url) && link.directUrl && link.code && link.expiresAt > Date.now());
  assert.equal(link.check, '042917');
  const route = fake.link('42', 'Ada');
  await until(() => added.length === 1);
  assert.deepEqual([added, client.routes[0]?.label], [['42'], 'Ada']);
  await fake.say(route.id, { text: 'hello' });
  assert.equal(client.events[0]?.text, 'hello');
  fake.moveRoute(route.id, '-10042');
  await until(() => client.routes[0]?.external === '-10042');
  assert.deepEqual([added, client.routes.length], [['42'], 1], 'the route is replaced, nothing new was linked');
  fake.removeRoute(route.id, 'revoked');
  await until(() => removed.length === 1);
  assert.deepEqual([removed, client.routes], [['-10042 revoked'], []]);

  fake.check = '';
  await assert.rejects(client.startLink('telegram'), refusedWith('platform_error'), 'a link without its digits is never shown');
  fake.check = '000001';
  await client.startLink('telegram');
  await client.unlink(fake.link('43').id);
  assert.deepEqual([client.routes, fake.routes], [[], []]);
});

test('an event is acknowledged once it is kept: sent again while it is handled or when it failed, handled once', async () => {
  const fake = await relay();
  fake.ackMs = 60;
  let attempts = 0;
  const client = connect(fake.url, {
    onEvent: async () => {
      attempts += 1;
      if (attempts === 1) throw new Error('The disk is full');
      await delay(200);
      // The copy sent next is waited for: on a busy machine the answer could cross the one after it.
      fake.ackMs = 5_000;
      await delay(100);
    },
  });
  await until(() => client.online);
  const route = fake.addRoute(fake.connected[0]!, 'telegram', '42');
  await fake.say(route.id, { text: 'hello' });
  assert.equal(attempts, 2, 'the refused one came back; the copies of the slow one joined it');
});

test('comes back after a cut, finds what was linked meanwhile, and a request waits for it', async () => {
  const fake = await relay();
  const added: string[] = [];
  const client = connect(fake.url, { onRouteAdded: (route) => { added.push(route.external); } });
  await until(() => client.online);
  const host = fake.connected[0]!;
  fake.addRoute(host, 'telegram', 'before');
  await until(() => added.length === 1);
  fake.cut();
  await until(() => !client.online);
  const route = fake.addRoute(host, 'telegram', 'meanwhile');
  assert.deepEqual(await client.call(route.id, 'places', {}), { places: fake.places });
  assert.deepEqual(added, ['before', 'meanwhile']);
  assert.equal(new Set(fake.hellos.map((hello) => hello.host)).size, 1);
});

test('a relay that fails or restarts is joined again at once', async () => {
  const fake = await relay();
  const client = connect(fake.url, { timing: { maxDelayMs: 60_000 } });
  for (const code of [1011, 1001]) {
    await until(() => client.online);
    fake.cut(code);
    await until(() => !client.online);
  }
  await until(() => client.online, 'the third connection', 2_000);
});

test('replaced by another client of the same key, it does not fight for the place', async () => {
  const fake = await relay();
  const identity = openIdentity(createIdentitySecret());
  const reasons: string[] = [];
  const first = connect(fake.url, { identity, timing: { maxDelayMs: 60_000 }, onOffline: (reason) => { reasons.push(reason); } });
  await until(() => first.online);
  const second = connect(fake.url, { identity });
  await until(() => second.online && !first.online);
  await new Promise((resolve) => { setTimeout(resolve, 200); });
  assert.deepEqual([fake.hellos.length, second.online, reasons.length], [2, true, 1]);
  assert.match(reasons[0]!, /same key/);
});

test('a request that is cut fails at once, a refusal keeps its code and its delay', async () => {
  const fake = await relay();
  const client = connect(fake.url, { timing: { firstDelayMs: 200 } });
  await until(() => client.online);
  const route = fake.addRoute(fake.connected[0]!, 'telegram', '42');
  await assert.rejects(client.call('r_unknown', 'typing', {}), refusedWith('not_linked'));
  fake.refuse('places', 'rate_limited', 1_234);
  await assert.rejects(client.call(route.id, 'places', {}), (error: unknown) => refusedWith('rate_limited')(error) && (error as DriverError).retryAfterMs === 1_234);
  const pending = client.call(route.id, 'places', {});
  // Its answer is one turn away: the cut gets there first.
  fake.cut();
  await assert.rejects(pending, refusedWith('unavailable'));
});

test('files go both ways in pieces, whole, and within a limit', async () => {
  const fake = await relay();
  const client = connect(fake.url);
  await until(() => client.online);
  const route = fake.addRoute(fake.connected[0]!, 'telegram', '42');
  const data = Buffer.alloc(600_000, 'timon!');
  await fake.say(route.id, { files: [{ name: 'a.bin', data }] });
  const event = client.events[0]!;
  const options = { maxBytes: 1_000_000, signal: AbortSignal.timeout(5_000) };
  assert.ok(data.equals(await client.getFile(route.id, event.files![0]!.id, options)));
  await assert.rejects(client.getFile(route.id, event.files![0]!.id, { ...options, maxBytes: 1_000 }), refusedWith('too_large'));
  await assert.rejects(client.getFile(route.id, 'forged.file1', options), refusedWith('not_allowed'));

  await Promise.all(['b.bin', 'c.bin'].map((name) => client.sendFile(route.id, event.reply, { name, mime: 'application/octet-stream', data })));
  const sent = fake.of('file.send');
  assert.deepEqual(sent.map((call) => call.args.name).sort(), ['b.bin', 'c.bin']);
  for (const call of sent) assert.ok(data.equals(call.args.data as Buffer), 'the pieces of two files never mix');
  await client.sendFile(route.id, event.reply, { name: 'empty.txt', mime: 'text/plain', data: new Uint8Array() });
  assert.equal(fake.of('file.send').length, 3);
  await assert.rejects(client.sendFile(route.id, event.reply, { name: 'late.bin', mime: 'application/octet-stream', data }, AbortSignal.abort()), refusedWith('unavailable'));
  assert.equal(fake.of('file.send').length, 3);
});

test('notices a relay that went silent', async () => {
  const fake = await relay();
  const reasons: string[] = [];
  const client = connect(fake.url, { timing: { silenceMs: 40, answerMs: 40 }, onOffline: (reason) => { reasons.push(reason); } });
  await until(() => client.online);
  await new Promise((resolve) => { setTimeout(resolve, 200); });
  assert.deepEqual(reasons, [], 'it answers: nothing to do');
  fake.mute = true;
  await until(() => reasons.length > 0);
  assert.match(reasons[0]!, /stopped answering/);
});

test('forgets, and tells which platforms are there without staying', async () => {
  const fake = await relay();
  fake.platforms.whatsapp = false;
  const identity = openIdentity(createIdentitySecret());
  assert.deepEqual(await askRelay({ url: fake.url, identity, client: 'timon/test' }), { slack: true, discord: true, telegram: true, whatsapp: false });
  await until(() => fake.connected.length === 0);
  const client = connect(fake.url, { identity });
  await assert.rejects(client.startLink('whatsapp'), refusedWith('platform_off'));
  await client.forget();
  assert.deepEqual(fake.forgotten, [identity.host]);
  const { url } = fake;
  await fake.close();
  assert.equal(await askRelay({ url, identity, client: 'timon/test' }), null);
});
