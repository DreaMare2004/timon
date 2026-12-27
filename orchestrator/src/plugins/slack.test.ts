import '../test-home.js';
import '../../tests/helpers/paid-license.js';
import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { WebSocketServer, type WebSocket as Peer } from 'ws';
import { startMessagingDaemon } from '../../tests/helpers/messaging-daemon.js';
import { waitUntil } from '../../tests/helpers/wait-until.js';
import { resolveBuiltins } from './builtin.js';
import { readManifest } from './manifest.js';
import { FakeRelay } from '../../../packages/messaging-kit/testing/fake-relay.js';
import { installMessaging, type Driver, type InboundEvent } from '../../../packages/messaging-kit/src/index.js';
import { slack } from '../../../plugins/slack/src/platform.js';
import { scopes } from '../../../plugins/slack/src/manifest.js';
import manifest from '../../../plugins/slack/package.json' with { type: 'json' };

const secrets = { appToken: 'xapp-fixture', botToken: 'xoxb-fixture' };
const options = { mode: 'own', agent: 'witness', language: 'en', secrets };
const answer = (value: object) => Response.json({ ok: true, ...value });

async function fakeSlack(t: TestContext) {
  const server = new WebSocketServer({ host: '127.0.0.1', port: 0 });
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const peers: Peer[] = [];
  const acks: string[] = [];
  const calls: { method: string; args: Record<string, unknown> }[] = [];
  const state = { app: 'A1', scopes, limited: false, download: 'https://files.slack.com/download', pause: false, spoke: false };
  server.on('connection', (ws) => {
    peers.push(ws);
    ws.on('message', (raw) => acks.push(JSON.parse(raw.toString()).envelope_id));
    if (!state.pause) ws.send(JSON.stringify({ type: 'hello', connection_info: { app_id: state.app } }));
  });
  t.after(() => { for (const ws of peers) ws.terminate(); server.close(); });
  const platform = slack(() => new WebSocket(`ws://127.0.0.1:${address.port}`));
  const fetchSlack: typeof fetch = async (input, init) => {
    const url = new URL(String(input));
    const method = url.pathname.split('/').at(-1)!;
    const token = new Headers(init?.headers).get('authorization');
    if (method === 'upload') {
      assert.equal(token, null);
      calls.push({ method, args: { bytes: [...init?.body as Uint8Array] } });
      return new Response('OK');
    }
    assert.equal(url.hostname, method === 'download' ? 'files.slack.com' : 'slack.com');
    if (token !== 'Bearer ' + (method === 'apps.connections.open' ? secrets.appToken : secrets.botToken)) return answer({ ok: false, error: 'invalid_auth', detail: token });
    if (method === 'download') return new Response('abc');
    const body = String(init?.body ?? url.search);
    const args = body.startsWith('{') ? JSON.parse(body) : Object.fromEntries(new URLSearchParams(body));
    calls.push({ method, args });
    switch (method) {
      case 'auth.test': return Response.json({ ok: true, team_id: 'T1', user_id: 'U1', bot_id: 'B1', user: 'Tim' }, { headers: { 'x-oauth-scopes': state.scopes.join(', ') } });
      case 'bots.info': return answer({ bot: { app_id: 'A1' } });
      case 'apps.connections.open': return answer({ url: 'wss://wss-primary.slack.com/link?ticket=private' });
      case 'chat.postMessage':
        if (state.limited) {
          state.limited = false;
          return new Response('', { status: 429, headers: { 'retry-after': '0.3' } });
        }
        return answer({ ts: '33.123' });
      case 'files.info': return answer({ file: { url_private_download: state.download } });
      case 'files.getUploadURLExternal': return answer({ file_id: 'F1', upload_url: 'https://files.slack.com/upload' });
      case 'users.conversations': return answer({ channels: [{ id: 'C1', name: 'work' }], response_metadata: { next_cursor: 'page' } });
      case 'users.info': return answer({ user: { name: 'login', real_name: args.user === 'U3' ? 'Eve' : 'Ada', profile: { display_name: '' } } });
      case 'conversations.info': return answer({ channel: { name: 'work' } });
      case 'conversations.replies': return answer({ messages: [{ user: 'U2', reply_users: state.spoke ? ['U2', 'U1'] : ['U2'] }] });
      default: return answer({});
    }
  };
  const emit = (envelope_id: string, event: object, peer = peers.at(-1)!) => peer.send(JSON.stringify({
    type: 'events_api', envelope_id, payload: { team_id: 'T1', api_app_id: 'A1', event: { type: 'message', user: 'U2', channel: 'D1', ...event } },
  }));
  return { platform, fetchSlack, peers, acks, calls, state, emit, of: (method: string) => calls.filter((c) => c.method === method).map((c) => c.args) };
}

test('Slack ships disabled and refuses credentials without quoting them', async (t) => {
  assert.equal(resolveBuiltins({ release: null }).find((b) => b.pkg === manifest.name)?.enabledByDefault, false);
  const check = readManifest(manifest);
  assert.ok(check.ok, JSON.stringify(check));
  const fake = await fakeSlack(t);
  const identify = (values = secrets) => fake.platform.own!.identify({ secrets: values, config: {}, fetch: fake.fetchSlack, signal: AbortSignal.timeout(6000) });
  await assert.rejects(identify({ ...secrets, appToken: 'xapp-invalid' }), /^DriverError: Check the Slack app token$/);
  await assert.rejects(identify({ ...secrets, botToken: 'xoxb-invalid' }), /^DriverError: Check the Slack bot token$/);
  fake.state.scopes = scopes.filter((s) => s !== 'chat:write');
  await assert.rejects(identify(), /Missing Slack permission: chat:write/);
  fake.state.scopes = scopes;
  fake.state.app = 'A2';
  await assert.rejects(identify(), /different apps/);
});

/** The plugin in a daemon, connected in the own mode, and U2 its owner. */
async function connected(t: TestContext) {
  const fake = await fakeSlack(t);
  const daemon = await startMessagingDaemon({ id: 'slack', apply: (ctx) => installMessaging({ ...ctx, fetch: fake.fetchSlack }, fake.platform, { paceMs: 0 }) });
  t.after(() => daemon.close());
  assert.equal((await daemon.plugin('POST', '/connections', options, null)).status, 401);
  const made = await daemon.plugin('POST', '/connections', options);
  assert.equal(made.status, 200, made.text);
  assert.doesNotMatch(made.text, /xapp-|xoxb-|ticket/);
  const { id } = made.body.connection as { id: string };
  await waitUntil(() => daemon.status(id).state === 'online', 'Slack');
  const { body } = await daemon.connection('POST', id, 'claim', {});
  fake.emit('claim', { ts: '1.0', text: body.code });
  await waitUntil(() => fake.acks.includes('claim'), 'owner');
  return { fake, daemon };
}

test('Socket Mode through the daemon: claim, refusal, thread, deduplication and refresh with overlapping sockets', async (t) => {
  const { fake, daemon } = await connected(t);
  const old = fake.peers.at(-1)!;
  fake.state.pause = true;
  old.send(JSON.stringify({ type: 'disconnect', reason: 'refresh_requested' }));
  await waitUntil(() => fake.peers.length === 3, 'replacement');
  fake.emit('unknown', { ts: '2.0', text: 'do not read', user: 'U3' }, old);
  fake.emit('edit', { ts: '3.0', text: 'ignore', subtype: 'message_changed' }, old);
  fake.emit('bot', { ts: '4.0', text: 'ignore', bot_id: 'B2' }, old);
  fake.emit('ambient', { ts: '5.0', text: 'ignore', channel: 'C1' }, old);
  const mention = { ts: '6.0', channel: 'C1', subtype: 'file_share', text: '<@U1> **hello**', files: [{ id: 'F1', name: 'a.txt', size: 3 }] };
  fake.emit('mention', mention, old);
  await waitUntil(() => fake.acks.length === 6, 'every envelope');
  fake.peers.at(-1)!.send(JSON.stringify({ type: 'hello', connection_info: { app_id: 'A1' } }));
  await waitUntil(() => old.readyState === old.CLOSED, 'retired socket');
  fake.emit('retry', mention);
  await daemon.until(() => fake.of('chat.postMessage').some((p) => p.text === 'the answer'), 'the answer');
  fake.emit('follow', { channel: 'C1', thread_ts: '6.0', ts: '7.0', text: 'again' });
  await daemon.until(() => fake.of('chat.postMessage').filter((p) => p.text === 'the answer').length === 2, 'thread');
  assert.equal(fake.acks.length, 8);
  assert.deepEqual(daemon.prompts.map((p) => p.text), ['**hello**', 'again']);
  assert.deepEqual(daemon.prompts[0]!.files, ['a.txt']);
  assert.equal(daemon.prompts[0]!.missionId, daemon.prompts[1]!.missionId);
  assert.ok(fake.of('chat.postMessage').filter((p) => p.text === 'the answer').every((p) => p.channel === 'C1' && p.thread_ts === '6.0'));
  assert.doesNotMatch(JSON.stringify(daemon.receipts()), /xapp-|xoxb-|ticket|do not read/);

  const [{ access } = assert.fail('no connection')] = (await daemon.connection('GET', '')).body.connections as { access: { owner: object; requests: { name: string }[] } }[];
  assert.deepEqual(access.owner, { id: 'U2', name: 'Ada' });
  assert.deepEqual(access.requests.map((one) => one.name), ['Eve'], 'a request names the person, not an id');

  fake.emit('direct', { ts: '8.0', text: 'in private' });
  await daemon.until(() => fake.of('chat.postMessage').some((p) => p.channel === 'D1' && p.text === 'the answer'), 'the direct chat');
  assert.ok(fake.of('chat.postMessage').filter((p) => p.channel === 'D1').every((p) => p.thread_ts === undefined), 'a direct chat goes on without a thread');
});

test('a file the agent shows goes back where it was asked: the thread of a mention, or the direct chat', async (t) => {
  const { fake, daemon } = await connected(t);
  const steps = ['chat.postMessage', 'files.getUploadURLExternal', 'upload', 'files.completeUploadExternal'];
  const ask = async (event: { ts: string; text: string; channel?: string }, marker: number) => {
    const bytes = [255, 216, 255, marker];
    daemon.agent.shows = [`data:image/jpeg;base64,${Buffer.from(bytes).toString('base64')}`];
    const from = fake.calls.length;
    fake.emit(event.ts, event);
    await daemon.until(() => fake.calls.slice(from).some(({ method }) => method === 'files.completeUploadExternal'), 'the file');
    const made = fake.calls.slice(from).filter(({ method }) => steps.includes(method));
    assert.deepEqual(made.map(({ method }) => method), steps, 'the words first, then the three steps');
    const [words, slot, upload, end] = made.map(({ args }) => args);
    assert.match(String(slot!.filename), /^[a-f0-9-]+\.jpg$/);
    assert.equal(slot!.length, '4');
    assert.deepEqual(upload, { bytes });
    assert.deepEqual(end!.files, [{ id: 'F1', title: slot!.filename }]);
    return [[words!.channel, words!.thread_ts], [end!.channel_id, end!.thread_ts]];
  };
  assert.deepEqual(await ask({ ts: '6.0', channel: 'C1', text: '<@U1> show me' }, 1), [['C1', '6.0'], ['C1', '6.0']]);
  assert.deepEqual(await ask({ ts: '8.0', text: 'and here' }, 2), [['D1', undefined], ['D1', undefined]]);
});

test('what is for the bot: threads from before a restart, plain links, order kept while Slack is asked', async (t) => {
  const fake = await fakeSlack(t);
  const received: InboundEvent[] = [];
  let online = false;
  const driver = await fake.platform.own!.open({
    fetch: fake.fetchSlack, config: {}, secrets, signal: AbortSignal.timeout(12_000), log: console,
    online: () => { online = true; }, connecting: () => {}, failed: assert.fail, receive: async (event) => { received.push(event); },
  });
  t.after(() => driver.close());
  await waitUntil(() => online, 'hello');
  fake.emit('other', { ts: '2.0', thread_ts: '1.0', channel: 'C1', text: 'between people' });
  await waitUntil(() => fake.acks.includes('other'), 'a thread of others');
  fake.emit('again', { ts: '2.1', thread_ts: '1.0', channel: 'C1', text: 'between people' });
  const now = `${Math.ceil(Date.now() / 1000) + 5}.000100`;
  fake.emit('new', { ts: now, thread_ts: now, channel: 'C1', text: 'a thread that just began' });
  await waitUntil(() => fake.acks.length === 3, 'ignored');
  assert.deepEqual(received, []);
  assert.equal(fake.of('conversations.replies').length, 1, 'asked once per thread, and never for a new one');
  fake.state.spoke = true;
  fake.emit('old', { ts: '4.0', thread_ts: '3.0', channel: 'C1', text: 'go on' });
  fake.emit('link', { ts: '5.0', text: 'See <https://a.test/?a=1&amp;b=2|the page> and <https://b.test> &lt;now&gt; <@U1>' });
  await waitUntil(() => received.length === 2, 'both');
  assert.deepEqual(received.map((one) => one.text), ['go on', 'See the page (https://a.test/?a=1&b=2) and https://b.test <now>']);
  assert.deepEqual(received[0]!.place, { id: 'C1', kind: 'group', name: 'work' });
  assert.equal(received[0]!.sender.name, 'Ada');
  assert.deepEqual(received[1]!.reply, { channel: 'D1', ts: '5.0' });
});

test('buttons, reactions, rate limits and the three steps of a file upload', async (t) => {
  const fake = await fakeSlack(t);
  const received: InboundEvent[] = [];
  let release!: () => void;
  const slow = new Promise<void>((resolve) => { release = resolve; });
  let online = false;
  const driver: Driver = await fake.platform.own!.open({
    fetch: fake.fetchSlack, config: {}, secrets, signal: AbortSignal.timeout(12_000), log: console,
    online: () => { online = true; }, connecting: () => {}, failed: assert.fail,
    receive: async (event) => { received.push(event); if (event.kind === 'message') await slow; },
  });
  t.after(() => driver.close());
  await waitUntil(() => online, 'hello');
  const reply = { channel: 'C1', thread: '1.2', ts: '2.2' };
  const message = { text: '*Choose*', key: 'key', buttons: [{ id: 'yes', value: 'p:yes', label: 'Yes' }] };
  fake.state.limited = true;
  const before = Date.now();
  const ts = await driver.send(reply, message);
  assert.ok(Date.now() - before >= 290);
  assert.equal(fake.of('chat.postMessage').length, 2);
  assert.match(JSON.stringify(fake.of('chat.postMessage')), /"action_id":"yes"/);
  fake.peers[0]!.send(JSON.stringify({ type: 'interactive', envelope_id: 'click', payload: {
    type: 'block_actions', api_app_id: 'A1', team: { id: 'T1' }, channel: { id: 'C1' }, message: { ts, thread_ts: '1.2' },
    user: { id: 'U2' }, actions: [{ type: 'button', action_id: 'yes', value: 'p:yes', action_ts: '3.1' }],
  } }));
  await waitUntil(() => fake.acks.length === 1, 'button');
  assert.deepEqual(received[0]?.action, { id: 'yes', value: 'p:yes' });
  await driver.edit!(reply, ts, { text: 'Done' });
  assert.doesNotMatch(JSON.stringify(fake.of('chat.update')), /"actions"/);
  await Promise.all([driver.react!(reply, 'seen'), driver.react!(reply, 'done')]);
  assert.deepEqual(fake.of('reactions.add').map((p) => p.name), ['eyes', 'white_check_mark']);
  assert.equal(fake.of('reactions.remove')[0]?.name, 'eyes');
  assert.equal((await driver.places!()).cursor, 'page');
  await driver.sendFile!(reply, { name: 'a.txt', mime: 'text/plain', data: new TextEncoder().encode('abc') });
  assert.deepEqual(fake.of('upload'), [{ bytes: [97, 98, 99] }]);
  assert.deepEqual(fake.of('files.completeUploadExternal'), [{ channel_id: 'C1', thread_ts: '1.2', files: [{ id: 'F1', title: 'a.txt' }] }]);
  fake.state.download = 'https://example.test/secret';
  await assert.rejects(driver.getFile!({ name: 'a', id: 'F1', size: 3, mime: 'text/plain' }, AbortSignal.timeout(1000)), /Unexpected response/);
  const start = Date.now();
  fake.emit('slow', { ts: '4.0', text: 'slow' });
  await waitUntil(() => fake.acks.includes('slow'), 'ack before the download ends', 2950);
  assert.ok(Date.now() - start < 3000);
  release();
});

test('official Slack: OAuth alone grants nobody access, owner ids stay inside their workspace', async (t) => {
  const relay = await FakeRelay.start();
  const daemon = await startMessagingDaemon({ id: 'slack', relay: relay.url, apply: (ctx) => installMessaging(ctx, slack(), { paceMs: 0 }) });
  t.after(async () => { await daemon.close(); await relay.close(); });
  const made = await daemon.plugin('POST', '/connections', { mode: 'official', agent: 'witness' });
  const { id } = made.body.connection as { id: string };
  await waitUntil(() => daemon.status(id).state === 'online', 'relay');
  const { body } = await daemon.connection('POST', id, 'claim', {});
  await daemon.plugin('POST', `/connections/${id}/link`, {});
  const route = relay.link('T1');
  const sender = { id: 'U2' };
  await relay.say(route.id, { sender, text: 'before' });
  assert.equal(daemon.prompts.length, 0);
  await relay.say(route.id, { sender, text: String(body.code) });
  await relay.say(route.id, { sender, text: 'after', reply: { channel: 'D1', thread: '1.0' } });
  await daemon.until(() => relay.of('send').some((c) => c.args.text === 'the answer'), 'reply');
  const second = relay.addRoute(relay.hellos.at(-1)!.host, 'slack', 'T2', 'Other');
  await relay.say(second.id, { sender, text: 'elsewhere' });
  assert.deepEqual(daemon.prompts.map((p) => p.text), ['after']);
});
