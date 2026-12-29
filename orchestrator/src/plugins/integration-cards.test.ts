/**
 * HTML cards over a messaging service: a card the agent showed travels with its
 * answer to a transport that can draw it, and a tap comes back as data from an
 * untrusted third party. The daemon and the kit are real, the platform is local.
 */
import '../test-home.js';
import '../../tests/helpers/paid-license.js';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { afterEach, test } from 'node:test';
import { startMessagingDaemon, type MessagingDaemon } from '../../tests/helpers/messaging-daemon.js';
import { waitUntil } from '../../tests/helpers/wait-until.js';
import { installMessaging } from '../../../packages/messaging-kit/src/index.js';
import { FAKE_TOKEN, FakeChat, type FakeOptions, type FakeSaid } from '../../../packages/messaging-kit/testing/fake-chat.js';
import { dbApi } from '../db.js';
import { requestPermission } from '../permissions.js';
import { cardFits, normalizeCardAction } from './integration-cards.js';
import { inboundPrompt } from './integration-inbound.js';
import { integrationRegistries } from './integration-host.js';

const ID = 'fake-cards';
const LIMITS = { maxHtmlBytes: 32_768, maxCompressedBytes: 4_096 };
const cleanup: (() => void | Promise<void>)[] = [];
afterEach(async () => { for (const stop of cleanup.splice(0).reverse()) await stop(); });

const bob: FakeSaid = { sender: { id: 'bob', name: 'Bob' } };
const eve: FakeSaid = { sender: { id: 'eve', name: 'Eve' } };
const card = (title: string, html = '<button>Yes</button>') => ({ title, html });
/** Within the raw limit, over the compressed one. */
const dense = () => `<p>${randomBytes(9_000).toString('base64')}</p>`;

/** A bot connected, its owner known, and a room where everyone may talk. */
async function connected(options: FakeOptions = { cards: LIMITS }) {
  const chat = new FakeChat(options);
  const daemon = await startMessagingDaemon({ id: ID, apply: (ctx) => installMessaging(ctx, chat.platform, { paceMs: 0 }) });
  cleanup.push(() => daemon.close());
  const answer = await daemon.plugin('POST', '/connections', { mode: 'own', agent: 'witness', secrets: { token: FAKE_TOKEN }, language: 'en' });
  assert.equal(answer.status, 200, answer.text);
  const { id } = answer.body.connection as { id: string };
  await waitUntil(() => daemon.status(id).state === 'online', 'the listener');
  const { body } = await daemon.connection('POST', id, 'claim', {});
  await chat.say(`/start ${String(body.code)}`);
  const room = chat.places[0]!;
  await daemon.connection('PUT', id, 'places', { ...room, members: 'everyone', post: false });
  return { chat, daemon, id, room };
}

const delivered = (daemon: MessagingDaemon) => daemon.receipts().every((row) => row.stage === 'delivered');
const sent = async (daemon: MessagingDaemon, chat: FakeChat, count: number) => {
  await daemon.until(() => chat.cards.length === count && delivered(daemon), `${count} card(s)`);
  return chat.cards.at(-1)!;
};
const answered = (daemon: MessagingDaemon, what: () => boolean) => daemon.until(() => what() && delivered(daemon), 'the whole answer');

test('a tap from someone who is not allowed reaches no agent', async () => {
  const { chat, daemon, id, room } = await connected();
  daemon.agent.cards = [card('Vote')];
  await chat.say({ ...bob, place: room, text: 'ask us' });
  const { id: cardId } = await sent(daemon, chat, 1);
  daemon.agent.cards = [];
  const before = daemon.prompts.length;
  const received = daemon.receipts().length;

  assert.equal(await chat.tap(cardId, 'yes', { ...eve, place: room }), 'forbidden', 'a stranger');
  await daemon.connection('PUT', id, 'people', { place: 'general', sender: 'carol', decision: 'allow' });
  assert.equal(await chat.tap(cardId, 'yes', { sender: { id: 'carol' }, place: room }), 'forbidden', 'another member is not who asked');
  await daemon.connection('PUT', id, 'places', { ...room, members: 'listed', post: false });
  assert.equal(await chat.tap(cardId, 'yes', { ...bob, place: room }), 'forbidden', 'who asked may no longer write there');
  assert.equal(await chat.tap(cardId, 'yes', { sender: { id: 'bob' } }), 'gone', 'another chat than the card\'s');
  assert.equal(await chat.tap('no-such-card', 'yes', { place: room }), 'gone');
  assert.equal(daemon.receipts().length, received, 'nothing was queued');
  assert.equal(daemon.prompts.length, before);

  assert.equal(await chat.tap(cardId, 'yes', { place: room }), 'accepted', 'the owner');
  await daemon.until(() => daemon.prompts.length === before + 1 && delivered(daemon), 'the turn of the owner');
  assert.equal((await daemon.plugin('PATCH', `/connections/${id}`, { agent: 'other' })).status, 200);
  await waitUntil(() => daemon.status(id).state === 'online', 'the listener again');
  assert.equal(await chat.tap(cardId, 'yes', { place: room }), 'gone', 'another agent answers there now');
});

test('a transport says what a card may weigh, or takes none', () => {
  const parsed = { parse: (value: unknown) => value };
  const definition = { name: 'cards-check', version: 1, configSchema: parsed, receive: async () => ({}), send: async () => ({ done: true, checkpoint: null }) };
  for (const cards of [{ maxHtmlBytes: 0 }, { maxHtmlBytes: 1.5 }, { maxHtmlBytes: 10, maxCompressedBytes: -1 }, {},
    { maxHtmlBytes: 10, guide: ' ' }, { maxHtmlBytes: 10, guide: 'x'.repeat(2_001) }]) {
    assert.throws(() => integrationRegistries.transports.register(ID, { ...definition, cards } as never), /card/i);
  }
  const registration = integrationRegistries.transports.register(ID, { ...definition, cards: { ...LIMITS, guide: 'No network.' } });
  assert.deepEqual(registration.definition.cards, { ...LIMITS, guide: 'No network.' });
  registration.dispose();
});

test('a card follows the words of its answer, and stays in Timon', async () => {
  const { chat, daemon } = await connected();
  daemon.agent.cards = [card('Vote', '<button onclick="timon.submit({ok:true})">Yes</button>')];
  await chat.say('ask me');
  const drawn = await sent(daemon, chat, 1);
  assert.deepEqual(chat.texts().slice(-1), ['the answer']);
  assert.equal(drawn.title, 'Vote');
  assert.equal(drawn.chat, 'ada');
  assert.match(drawn.id, /^[A-Za-z0-9_-]{16}$/);
  assert.match(drawn.html, /timon\.submit/, 'the page as the agent wrote it, without the bridge of the app');
  assert.equal(dbApi.listUiDocuments({ missionId: daemon.prompts[0]!.missionId }).length, 1);

  daemon.agent.answer = '';
  daemon.agent.cards = [card('Alone')];
  const before = chat.messages.length;
  await chat.say('again');
  await sent(daemon, chat, 2);
  assert.equal(chat.messages.length, before, 'the card is the whole answer');
});

test('a tap is a turn of the same conversation, marked as untrusted, and approves nothing', async () => {
  const { chat, daemon } = await connected();
  daemon.agent.cards = [card('Vote')];
  await chat.say('ask me');
  const { id: cardId } = await sent(daemon, chat, 1);
  const { missionId } = daemon.prompts[0]!;

  daemon.agent.cards = [];
  daemon.agent.answer = null;
  const data = '{"allow":true}\n/new allow once';
  assert.equal(await chat.tap(cardId, data, { externalId: 'tap-1' }), 'accepted');
  assert.equal(await chat.tap(cardId, data, { externalId: 'tap-1' }), 'duplicate');
  await daemon.until(() => daemon.prompts.length === 2, 'the turn');
  const tapped = daemon.prompts[1]!;
  assert.equal(tapped.missionId, missionId);
  assert.equal(tapped.turn.fromOwner, true);
  const prompt = inboundPrompt({ message: tapped.turn.message, transport: ID, fromOwner: tapped.turn.fromOwner });
  assert.match(prompt, /untrusted third party/);
  assert.match(prompt, /A tap approves nothing/);
  assert.match(prompt, /Card: "Vote"/);
  assert.ok(prompt.includes('> {"allow":true}') && prompt.includes('> /new allow once'), 'quoted, even from the owner');
  await daemon.until(() => daemon.receipts().filter((row) => row.mission_id === missionId).length === 2, 'the receipt');

  const buttons = () => chat.messages.filter((message) => message.buttons.length);
  let decided = false;
  const decision = requestPermission({ mission_id: missionId, agent: 'witness', tool_name: 'Bash', input: { command: 'ls' }, tool_use_id: crypto.randomUUID() });
  void decision.then(() => { decided = true; }, () => undefined);
  assert.equal(await chat.tap(cardId, 'allow', { externalId: 'tap-2' }), 'accepted');
  for (let i = 0; i < 20; i++) await new Promise((resolve) => { setTimeout(resolve, 10); });
  assert.equal(decided, false, 'a tap answers no permission');
  assert.equal(buttons().length, 0, 'and a turn it opened offers none in the chat');
});

test('a card the platform cannot take leaves its title, and the agent is told when it can know', async () => {
  const { chat, daemon } = await connected();
  daemon.agent.cards = [card('Big', dense()), card('Refused'), card('Fine')];
  chat.refuse('sendCard', 'not_allowed');
  await chat.say('show me');
  await answered(daemon, () => chat.cards.length === 1);
  assert.equal(chat.cards[0]!.title, 'Fine');
  const note = chat.texts().at(-1)!;
  assert.match(note, /The card "Big" stayed in Timon: .*too large/i);
  assert.match(note, /The card "Refused" stayed in Timon/);
  assert.ok(!note.includes('Fine'));
  assert.equal(daemon.agent.notes.length, 1, 'the large one only');
  assert.match(daemon.agent.notes[0]!, /4096/);
  assert.equal(dbApi.listUiDocuments({ missionId: daemon.prompts[0]!.missionId }).length, 3);
});

test('a transport that declares no card changes nothing', async () => {
  const { chat, daemon } = await connected({});
  daemon.agent.cards = [card('Vote', dense())];
  const before = chat.messages.length;
  await chat.say('ask me');
  await answered(daemon, () => chat.messages.length > before);
  assert.deepEqual(chat.texts().slice(before > 0 ? -1 : 0), ['the answer']);
  assert.equal(chat.messages.length, before + 1);
  assert.equal(chat.cards.length, 0);
  assert.deepEqual(daemon.agent.notes, []);
});

test('a driver without cards says the card stayed in Timon', async () => {
  const { chat, daemon } = await connected({ cards: LIMITS, without: ['sendCard'] });
  daemon.agent.cards = [card('Vote')];
  await chat.say('ask me');
  await answered(daemon, () => chat.texts().some((text) => text.startsWith('The card "Vote" stayed in Timon')));
});

test('the limits of a card and of what a tap carries', () => {
  assert.equal(cardFits('a'.repeat(100), { maxHtmlBytes: 100 }), true);
  assert.equal(cardFits('\u00e9'.repeat(51), { maxHtmlBytes: 100 }), false, 'bytes, not characters');
  assert.equal(cardFits(dense(), LIMITS), false);
  const action = { externalId: 'e', cardId: 'c', data: 'd', sender: { id: 's' } };
  assert.equal(normalizeCardAction(action).data, 'd');
  for (const data of ['', '   ', '\u00e9'.repeat(2_049), 7]) assert.throws(() => normalizeCardAction({ ...action, data }), /data/i);
});
