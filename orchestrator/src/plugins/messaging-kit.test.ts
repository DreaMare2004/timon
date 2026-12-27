/**
 * `packages/messaging-kit` in a daemon: a person connects a platform, becomes
 * its owner, talks, answers questions, and leaves, in both modes. The platform
 * and the relay are local; who may talk is decided by the daemon alone.
 */
import '../test-home.js';
import '../../tests/helpers/paid-license.js';
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DAEMON_TOKEN, startMessagingDaemon, type MessagingDaemon } from '../../tests/helpers/messaging-daemon.js';
import { waitUntil } from '../../tests/helpers/wait-until.js';
import { installMessaging, type MessagingPlatform } from '../../../packages/messaging-kit/src/index.js';
import { DriverError } from '../../../packages/messaging-kit/src/driver.js';
import { FAKE_TOKEN, FakeChat, type FakeOptions } from '../../../packages/messaging-kit/testing/fake-chat.js';
import { FakeRelay } from '../../../packages/messaging-kit/testing/fake-relay.js';
import { dbApi } from '../db.js';
import { requestPermission } from '../permissions.js';

const ID = 'fake-chat';
const cleanup: (() => void | Promise<void>)[] = [];
afterEach(async () => { for (const stop of cleanup.splice(0).reverse()) await stop(); });

async function daemonFor(platform: MessagingPlatform, relay?: string): Promise<MessagingDaemon> {
  const daemon = await startMessagingDaemon({
    id: ID, apply: (ctx) => installMessaging(ctx, platform, { paceMs: 0, relayTiming: { firstDelayMs: 20, maxDelayMs: 200, patienceMs: 300 } }), ...(relay ? { relay } : {}),
  });
  cleanup.push(() => daemon.close());
  return daemon;
}

type View = { id: string; mode: string; bot: { name: string; url: string } | null; relay: { online: boolean; routes: { id: string; label: string }[] } | null };
const created = ({ body }: { body: Record<string, unknown> }): View => body.connection as View;

/** A bot connected in the own mode, and its owner known. */
async function connected(options: FakeOptions = {}) {
  const chat = new FakeChat(options);
  const daemon = await daemonFor(chat.platform);
  const answer = await daemon.plugin('POST', '/connections', { mode: 'own', agent: 'witness', secrets: { token: FAKE_TOKEN }, language: 'en' });
  assert.equal(answer.status, 200, answer.text);
  const { id } = created(answer);
  await waitUntil(() => daemon.status(id).state === 'online', 'the listener');
  const { body } = await daemon.connection('POST', id, 'claim', {});
  await chat.say(`/start ${String(body.code)}`);
  assert.equal(chat.last?.text, 'You are now the owner of this connection. Write to me whenever you like.');
  return { chat, daemon, id };
}
const sees = (daemon: MessagingDaemon, chat: FakeChat, text: string) => daemon.until(() => chat.texts().some((one) => one.includes(text)), text);

test('only a signed-in person sets up a connection, and each one sees their own', async () => {
  const { daemon, chat, id } = await connected();
  await chat.say('hello');
  await sees(daemon, chat, 'the answer');
  const calls: [string, string, unknown?][] = [
    ['GET', '/connections'], ['GET', '/official'], ['POST', '/connections', { mode: 'own', agent: 'witness', secrets: { token: FAKE_TOKEN } }],
    ['PATCH', `/connections/${id}`, { agent: 'other' }], ['DELETE', `/connections/${id}`], ['POST', `/connections/${id}/link`, {}], ['DELETE', `/connections/${id}/routes/r_1`],
  ];
  const mission = daemon.missionToken(daemon.prompts[0]!.missionId);
  const stranger = daemon.signIn();
  for (const [method, path, body] of calls) {
    assert.equal((await daemon.plugin(method, path, body, null)).status, 401, `${method} ${path} anonymous`);
    // Timon does not even tell a mission that the plugin exists; whoever it lets through without being a person, the kit refuses.
    assert.equal((await daemon.plugin(method, path, body, mission)).status, 404, `${method} ${path} by a mission`);
    const refused = await daemon.plugin(method, path, body, { authorization: `Bearer ${DAEMON_TOKEN}` });
    assert.deepEqual([refused.status, refused.body.reason], [403, 'person_required'], `${method} ${path} with the daemon token`);
    if (path.includes(id)) assert.equal((await daemon.plugin(method, path, body, stranger)).status, 404, `${method} ${path} of someone else`);
  }
  assert.deepEqual((await daemon.plugin('GET', '/connections', undefined, stranger)).body.connections, []);
  assert.equal(((await daemon.plugin('GET', '/connections')).body.connections as View[]).length, 1);
});

test('a credential goes to the vault and comes back nowhere', async () => {
  const { daemon, chat, id } = await connected();
  const seen = [await daemon.plugin('GET', '/connections'), await daemon.connection('GET', '')];
  // Refused by the platform with an error that quotes the token.
  const wrong = await daemon.plugin('POST', '/connections', { mode: 'own', agent: 'witness', secrets: { token: 'wrong-token-55' } });
  assert.deepEqual([wrong.status, wrong.body.reason], [422, 'bot_refused']);
  assert.ok(!wrong.text.includes('wrong-token-55') && wrong.text.includes('***'), wrong.text);
  assert.equal((await daemon.plugin('POST', '/connections', { mode: 'own', agent: 'witness', secrets: {} })).body.reason, 'invalid');
  // One bot, one reader.
  assert.equal((await daemon.plugin('POST', '/connections', { mode: 'own', agent: 'witness', secrets: { token: FAKE_TOKEN } })).body.reason, 'bot_taken');
  assert.equal(chat.mostReaders, 1);
  await chat.say('hello'); await sees(daemon, chat, 'the answer');
  const stored = JSON.stringify([dbApi.pluginKvList(ID, ''), daemon.receipts()]);
  for (const text of [stored, ...seen.map((answer) => answer.text)]) assert.ok(!text.includes(FAKE_TOKEN));
  await daemon.plugin('DELETE', `/connections/${id}`);
  assert.ok(!JSON.stringify(dbApi.pluginKvList(ID, '')).includes('@secrets/'), 'nothing is left of it');
  await waitUntil(() => chat.readers === 0, 'the end of the listener');
});

test('a platform Timon does not let the plugin reach yet is not said to be down', async () => {
  const chat = new FakeChat();
  const { platform } = chat;
  const daemon = await daemonFor({ ...platform, own: { ...platform.own!, identify: async ({ fetch }) => {
    // What a driver does: the address of the call may hold the credential.
    try { await fetch('https://chat.example.test/me'); } catch { throw new DriverError('unavailable', 'No answer'); }
    return { id: 'bot1', name: 'Tim' };
  } } });
  const refused = await daemon.plugin('POST', '/connections', { mode: 'own', agent: 'witness', secrets: { token: FAKE_TOKEN } });
  assert.deepEqual([refused.status, refused.body.reason], [409, 'host_closed']);
  assert.deepEqual((await daemon.plugin('GET', '/connections')).body.connections, []);
});

test('new credentials of the same bot replace the old ones; those of another bot do not', async () => {
  const { daemon, chat, id } = await connected({ bots: { [FAKE_TOKEN]: { id: 'bot1', name: 'Tim' }, renewed: { id: 'bot1', name: 'Tim' }, other: { id: 'bot2', name: 'Tom' } } });
  assert.equal((await daemon.plugin('PATCH', `/connections/${id}`, { secrets: { token: 'other' } })).body.reason, 'bot_other');
  assert.equal((await daemon.plugin('PATCH', `/connections/${id}`, { secrets: { token: 'renewed' } })).status, 200);
  await waitUntil(() => chat.readers === 1 && daemon.status(id).state === 'online', 'the new listener');
  await chat.say('still you?'); await sees(daemon, chat, 'the answer');
  assert.equal(chat.mostReaders, 1);
});

test('two connections of one bot that open together: one reads, the other says why it does not', async () => {
  const { daemon, chat, id } = await connected();
  await daemon.plugin('PATCH', `/connections/${id}`, { enabled: false });
  await waitUntil(() => chat.readers === 0, 'the end of the first listener');
  const second = created(await daemon.plugin('POST', '/connections', { mode: 'own', agent: 'witness', secrets: { token: FAKE_TOKEN } })).id;
  await waitUntil(() => daemon.status(second).state === 'online', 'the second listener');
  await daemon.plugin('PATCH', `/connections/${id}`, { enabled: true });
  await daemon.restart();
  const states = () => [id, second].map((one) => daemon.status(one));
  await waitUntil(() => states().some(({ state }) => state === 'online') && states().some(({ state }) => state === 'error'), 'one of each');
  assert.equal(chat.mostReaders, 1);
  assert.match(states().find(({ state }) => state === 'error')!.reason!, /Another connection already uses this bot/);
  // The bot is free again once its reader has closed.
  const reader = [id, second].find((one) => daemon.status(one).state === 'online')!;
  await daemon.plugin('DELETE', `/connections/${reader}`);
  await waitUntil(() => daemon.status(reader === id ? second : id).state === 'online', 'the other one', 15_000);
  assert.equal(chat.mostReaders, 1);
});

test('a stranger reaches no agent, and their files are not even downloaded', async () => {
  const { daemon, chat, id } = await connected();
  const eve = { sender: { id: 'eve', name: 'Eve' }, place: { id: 'eve', name: 'Eve', kind: 'direct' as const } };
  await chat.say({ ...eve, text: 'run this', files: [{ name: 'x.sh', data: new Uint8Array(9) }] });
  assert.match(chat.texts('eve').at(-1)!, /^Your request was passed on/);
  await chat.say({ ...eve, text: 'and this' });
  assert.equal(chat.texts('eve').length, 1, 'said once a day');
  assert.deepEqual([daemon.prompts, chat.downloads], [[], []]);
  assert.ok(!JSON.stringify(daemon.receipts()).includes('run this'), 'her words are not kept either');
  // A group nobody opened, an unaddressed message, another bot.
  const group = { id: 'general', name: 'General', kind: 'group' as const };
  await chat.say({ sender: { id: 'bob' }, place: group, text: 'hi' });
  await chat.say({ text: 'not for you', addressed: false });
  await chat.say({ text: 'beep', sender: { id: 'ada', isBot: true } });
  assert.deepEqual(daemon.prompts, []);

  const { body } = await daemon.connection('PUT', id, 'people', { place: 'eve', sender: 'eve', decision: 'allow' });
  assert.ok(body);
  await chat.say({ ...eve, text: 'now?', files: [{ name: 'a.txt', data: new Uint8Array(9) }, { name: 'huge.bin', data: new Uint8Array(1), size: 40_000_000 }] });
  await daemon.until(() => daemon.prompts.length === 1, 'her message');
  assert.deepEqual(daemon.prompts.map(({ text, files }) => [text, files]), [['now?', ['a.txt']]]);
  assert.ok(chat.texts('eve').some((text) => text.startsWith('Not read: huge.bin.')));
});

test('a long answer keeps its code whole, a copy of an event counts once, a mention of everyone rings nobody', async () => {
  const { daemon, chat } = await connected({ limit: 120 });
  daemon.agent.answer = `Look @everyone:\n\n\`\`\`js\n${Array.from({ length: 12 }, (_, line) => `const value${line} = ${line};`).join('\n')}\n\`\`\`\n\nDone.`;
  const before = chat.messages.length;
  await chat.say({ text: 'show me', externalId: 'same' });
  await chat.say({ text: 'show me', externalId: 'same' });
  await sees(daemon, chat, 'Done.');
  const pieces = chat.messages.slice(before).map(({ text }) => text);
  assert.ok(pieces.length > 2 && pieces.every((text) => text.length <= 120));
  for (const text of pieces) assert.equal((text.match(/```/g) ?? []).length % 2, 0, `an open block: ${text}`);
  assert.ok(!pieces.join('').includes('@everyone'));
  assert.equal(daemon.prompts.length, 1);
  await waitUntil(() => chat.reactions.length === 2, 'the end of the turn');
  assert.deepEqual(chat.reactions.map(({ state }) => state), ['seen', 'done']);
  assert.ok(chat.typed >= 1);
});

const NOTICE = 'At least one file stayed in Timon because delivery could not be confirmed.';
const picture = (marker: number) => `data:image/jpeg;base64,${Buffer.from([255, 216, 255, marker]).toString('base64')}`;

test('what the agent shows follows its words to who asked; a path it only writes, or may not read, never does', async () => {
  const { daemon, chat, id } = await connected();
  const secret = join(mkdtempSync(join(tmpdir(), 'elsewhere-')), 'private.jpg');
  writeFileSync(secret, Buffer.from([255, 216, 255, 9]));
  await daemon.connection('PUT', id, 'places', { ...chat.places[0], members: 'everyone', post: false });
  daemon.agent.shows = [picture(1), secret, picture(2)];
  daemon.agent.answer = `Here, and see ${secret}`;
  await chat.say({ text: 'show me', sender: { id: 'bob', name: 'Bob' }, place: chat.places[0]! });
  await daemon.until(() => chat.uploads.length === 2, 'the files');
  assert.deepEqual(chat.uploads.map(({ chat: to, mime, data }) => [to, mime, data[3]]), [['general', 'image/jpeg', 1], ['general', 'image/jpeg', 2]]);
  assert.ok(chat.uploads.every(({ name, after }) => /^[a-f0-9-]+\.jpg$/.test(name) && after === chat.messages.length), 'after the words, under a name of the host');

  daemon.agent.shows = [];
  await chat.say('and here?');
  await daemon.until(() => chat.texts('ada').some((text) => text.startsWith('Here')), 'the other answer');
  daemon.agent.shows = [picture(3), picture(4)];
  daemon.agent.answer = 'again';
  chat.refuse('sendFile', 'too_large');
  await chat.say('again');
  await daemon.until(() => chat.texts('ada').includes(NOTICE), 'the notice');
  assert.deepEqual(chat.texts('ada').slice(-2), ['again', NOTICE]);
  assert.deepEqual(chat.uploads.map(({ chat: to, data }) => [to, data[3]]).slice(2), [['ada', 4]]);
});

test('a platform without files keeps the words and says one stayed in Timon', async () => {
  const { daemon, chat } = await connected({ without: ['sendFile'] });
  daemon.agent.shows = [picture(1)];
  await chat.say('show me');
  await daemon.until(() => chat.texts().includes(NOTICE), 'the notice');
  assert.deepEqual(chat.texts().slice(-2), ['the answer', NOTICE]);
});

/** The mission of the last turn, once the daemon follows it. */
async function askPermission(daemon: MessagingDaemon, chat: FakeChat) {
  daemon.agent.answer = null;
  const count = daemon.prompts.length;
  await chat.say('list the files');
  await daemon.until(() => daemon.prompts.length === count + 1, 'the turn');
  const { missionId } = daemon.prompts.at(-1)!;
  await daemon.until(() => daemon.receipts().some((row) => row.mission_id === missionId), 'the receipt');
  return { missionId, decision: requestPermission({ mission_id: missionId, agent: 'witness', tool_name: 'Bash', input: { command: 'ls' }, tool_use_id: crypto.randomUUID() }) };
}

test('a permission is the owner\'s alone, and its buttons leave with the answer', async () => {
  const { daemon, chat, id } = await connected();
  const { decision } = await askPermission(daemon, chat);
  await daemon.until(() => !!chat.last?.buttons.length, 'the buttons');
  const asked = chat.last!;
  assert.deepEqual(asked.buttons.map(({ label }) => label), ['Allow once', 'Deny']);
  for (const { id, value } of asked.buttons) assert.ok(/^[\x21-\x7e]{1,20}$/.test(id) && /^[\x21-\x7e]{1,40}$/.test(value), 'fits every platform');
  await chat.press('Allow once', { sender: { id: 'eve' } });
  assert.equal(chat.last, asked, 'a stranger gets no word');
  const { status } = await daemon.connection('PUT', id, 'places', { ...chat.places[0], members: 'everyone', post: false });
  assert.equal(status, 200);
  await chat.press('Allow once', { sender: { id: 'bob' }, place: chat.places[0]! });
  assert.equal(chat.last!.text, 'This choice is not yours to make.');
  assert.equal(asked.buttons.length, 2);
  await chat.press('Allow once');
  assert.equal((await decision).behavior, 'allow');
  await waitUntil(() => asked.buttons.length === 0, 'the buttons gone');
  assert.match(asked.text, /✓ Allow once/);
});

test('a question settled in Timon loses its buttons and says so; after a restart, it is closed', async () => {
  const { daemon, chat, id } = await connected();
  const first = await askPermission(daemon, chat);
  await daemon.until(() => !!chat.last?.buttons.length, 'the buttons');
  const asked = chat.last!;
  dbApi.insertEvent(first.missionId, 'result', { result: 'settled elsewhere' });
  await daemon.until(() => asked.buttons.length === 0, 'the buttons gone');
  assert.match(asked.text, /Already settled in Timon\./);

  void (await askPermission(daemon, chat)).decision.catch(() => undefined);
  await daemon.until(() => !!chat.last?.buttons.length, 'the second buttons');
  const left = chat.last!;
  await daemon.restart();
  await waitUntil(() => daemon.status(id).state === 'online' && left.buttons.length === 0, 'the old buttons gone', 15_000);
  assert.equal(left.text, 'This question is closed.');
});

test('stops a turn, starts over, and writes on its own only where it may', async () => {
  const { daemon, chat, id } = await connected();
  await chat.say('/stop');
  assert.equal(chat.last!.text, 'Nothing is running here.');
  await chat.say('one'); await daemon.until(() => daemon.prompts.length === 1 && chat.reactions.length === 2, 'the first turn');
  await chat.say('!new two'); await daemon.until(() => daemon.prompts.length === 2, 'the second turn');
  assert.notEqual(daemon.prompts[0]!.missionId, daemon.prompts[1]!.missionId, 'a new conversation');

  const agent = daemon.missionToken(daemon.prompts[1]!.missionId);
  const post = () => daemon.connection('POST', id, 'post', { place: 'general', text: 'the report' }, agent);
  assert.ok((await post()).status >= 400);
  const { body } = await daemon.connection('GET', id, 'places');
  assert.deepEqual(body.places, chat.places);
  await daemon.connection('PUT', id, 'places', { ...chat.places[0], members: 'listed', post: true });
  assert.equal((await post()).status, 201);
  assert.deepEqual(chat.texts('general'), ['the report']);
});

// --- Official mode ------------------------------------------------------------

async function relayed() {
  const relay = await FakeRelay.start();
  cleanup.push(() => relay.close());
  const chat = new FakeChat({ official: { platform: 'telegram', ownerOf: ({ external, label }) => (external.startsWith('-') ? null : { id: external, name: label }) } });
  const daemon = await daemonFor(chat.platform, relay.url);
  return { relay, daemon };
}
async function linked() {
  const { relay, daemon } = await relayed();
  const made = await daemon.plugin('POST', '/connections', { mode: 'official', agent: 'witness', language: 'fr' });
  assert.equal(made.status, 200, made.text);
  const { id } = created(made);
  await waitUntil(() => daemon.status(id).state === 'online', 'the relay');
  await daemon.connection('POST', id, 'claim', {});
  const link = await daemon.plugin('POST', `/connections/${id}/link`, {});
  assert.equal(link.body.check, relay.check);
  assert.ok(String(link.body.groupUrl).includes('group='));
  const route = relay.link('42', 'Ada');
  await daemon.until(() => relay.connected.length === 1, 'the route');
  const owner = async () => ((await daemon.connection('GET', '')).body.connections as { access: { owner: { id: string } | null } }[])[0]!.access.owner;
  for (let tries = 0; !(await owner()) && tries < 100; tries++) await new Promise((resolve) => { setTimeout(resolve, 10); });
  assert.equal((await owner())?.id, '42', 'who opened the link owns it, without a code');
  return { relay, daemon, id, route };
}

test('the official mode: link, talk, answer a permission, unlink, leave', async () => {
  const { relay, daemon, id, route } = await linked();
  daemon.agent.answer = '**Bonjour**';
  await relay.say(route.id, { text: 'salut', files: [{ name: 'a.txt', data: new TextEncoder().encode('abc') }] });
  await daemon.until(() => relay.of('send').some(({ args }) => args.text === '**Bonjour**'), 'the answer');
  assert.deepEqual(daemon.prompts.map(({ text, files }) => [text, files]), [['salut', ['a.txt']]]);
  assert.deepEqual(relay.of('react').map(({ args }) => args.state)[0], 'seen');

  // Somebody else in a group where the bot is: Timon refuses, whoever the relay carries.
  const group = relay.addRoute(relay.hellos.at(-1)!.host, 'telegram', '-9', 'Family');
  await waitUntil(() => relay.routes.length === 2, 'the group');
  await relay.say(group.id, { text: 'me too', sender: { id: '77', name: 'Eve' }, place: { id: '-9', name: 'Family', kind: 'group' } });
  assert.equal(daemon.prompts.length, 1);

  daemon.agent.shows = [picture(7)];
  daemon.agent.answer = 'voici';
  await relay.say(route.id, { text: 'une image' });
  await daemon.until(() => relay.of('file.send').length === 1, 'the file');
  const [file] = relay.of('file.send');
  assert.deepEqual([file!.route, file!.args.mime, ...(file!.args.data as Buffer)], [route.id, 'image/jpeg', 255, 216, 255, 7]);
  assert.ok(relay.calls.findIndex(({ args }) => args.text === 'voici') < relay.calls.indexOf(file!), 'the words first');
  daemon.agent.shows = [];

  const { missionId } = daemon.prompts[0]!;
  daemon.agent.answer = null;
  await relay.say(route.id, { text: 'encore' });
  await daemon.until(() => daemon.prompts.length === 3, 'the turn');
  await daemon.until(() => daemon.receipts().filter((row) => row.mission_id === missionId).length === 3, 'the receipt');
  const decision = requestPermission({ mission_id: missionId, agent: 'witness', tool_name: 'Bash', input: { command: 'ls' }, tool_use_id: crypto.randomUUID() });
  const asked = () => relay.of('send').findLast(({ args }) => Array.isArray(args.buttons));
  await daemon.until(() => asked() !== undefined, 'the buttons');
  await relay.press(asked()!, 'deny');
  assert.equal((await decision).behavior, 'deny');
  await waitUntil(() => relay.of('edit').some(({ args }) => Array.isArray(args.buttons) && args.buttons.length === 0), 'the buttons gone');

  const [view] = (await daemon.plugin('GET', '/connections')).body.connections as View[];
  assert.deepEqual(view!.relay!.routes.map(({ label }) => label), ['Ada', 'Family']);
  // `/unlink` in the chat: the relay treats it and only tells the outcome.
  relay.removeRoute(group.id);
  await daemon.plugin('DELETE', `/connections/${id}/routes/${route.id}`);
  await waitUntil(() => relay.routes.length === 0, 'the routes gone');
  await daemon.plugin('DELETE', `/connections/${id}`);
  await waitUntil(() => relay.forgotten.length === 1 && dbApi.pluginKvList(ID, 'farewell/').length === 0, 'the farewell');
  assert.ok(!JSON.stringify(dbApi.pluginKvList(ID, '@secrets/')).includes('relay'), 'its key is gone');
});

test('the relay does not carry the platform, or does not answer: said, and nothing is saved', async () => {
  const { relay, daemon } = await relayed();
  const kept = dbApi.pluginKvList(ID, '@secrets/').length;
  relay.platforms.telegram = false;
  assert.deepEqual((await daemon.plugin('GET', '/official')).body, { availability: 'off' });
  assert.equal((await daemon.plugin('POST', '/connections', { mode: 'official', agent: 'witness' })).body.reason, 'official_off');
  await relay.close(); cleanup.pop();
  cleanup.push(() => daemon.close());
  assert.equal((await daemon.plugin('POST', '/connections', { mode: 'official', agent: 'witness' })).body.reason, 'relay_unreachable');
  assert.deepEqual((await daemon.plugin('GET', '/connections')).body.connections, []);
  // The identity the availability is asked with, and no other.
  assert.ok(dbApi.pluginKvList(ID, '@secrets/').length <= kept + 1);
});

test('a connection removed while the relay is away is forgotten there once it is back', async () => {
  const { relay, daemon, id } = await linked();
  relay.mute = true;
  relay.cut();
  await waitUntil(() => daemon.status(id).state !== 'online', 'the cut');
  assert.equal((await daemon.plugin('DELETE', `/connections/${id}`)).status, 200);
  assert.equal(relay.forgotten.length, 0);
  relay.mute = false;
  await daemon.restart();
  await waitUntil(() => relay.forgotten.length === 1, 'the farewell', 15_000);
  await waitUntil(() => dbApi.pluginKvList(ID, 'farewell/').length === 0, 'the end of it');
});
