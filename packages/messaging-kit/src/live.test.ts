/** Questions, delivery and ids, against a scripted Timon. A whole daemon runs the kit in `orchestrator/src/plugins/messaging-kit.test.ts`. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import type { PluginConnectionAccess, PluginPromptChoice, PluginPromptOutcome, PluginTransportPrompt, PluginTransportSink } from '../../sdk/src/index.js';
import { FAKE_TOKEN, FakeChat, type FakeOptions } from '../testing/fake-chat.js';
import { chatTexts, knownLanguage } from './chat-texts.js';
import type { Driver, DriverSession, InboundEvent, OutgoingMessage } from './driver.js';
import { DriverError } from './driver.js';
import { scrubber } from './keep.js';
import { Live, mayTalk } from './live.js';
import { eventOfRoute } from './official.js';
import { Prompts } from './prompts.js';
import { Voice } from './voice.js';

const log = { info: () => undefined, warn: () => undefined, error: () => undefined };
const ACCESS = { owner: { id: 'ada', name: 'Ada' }, places: [], people: [{ id: 'bob', name: 'Bob', place: { id: 'room', kind: 'group' } }], requests: [], refused: [] } as unknown as PluginConnectionAccess;

function memory() {
  const rows = new Map<string, unknown>();
  return {
    rows,
    get: async <T,>(key: string) => rows.get(key) as T | undefined,
    set: async (key: string, value: unknown) => { rows.set(key, value); },
    del: async (key: string) => { rows.delete(key); },
    list: async (prefix = '') => [...rows].filter(([key]) => key.startsWith(prefix)).map(([key, value]) => ({ key, value })),
  };
}

async function setUp(options: FakeOptions = {}) {
  const chat = new FakeChat({ limit: 1_000, ...options });
  const answers: { id: string; choice: PluginPromptChoice; sender: string }[] = [];
  const heard: string[] = [];
  const timon: { outcome: PluginPromptOutcome; refused?: string } = { outcome: 'accepted' };
  const sink = {
    message: async ({ text }: { text: string }) => { if (text === timon.refused) throw new Error('Timon is busy'); heard.push(text); return { status: 'accepted', receiptId: 'r', duplicate: false }; },
    answer: async (id: string, choice: PluginPromptChoice, sender: string) => { answers.push({ id, choice, sender }); return timon.outcome; },
    stop: async () => false, status: () => undefined, claimOwner: async () => ({ status: 'claimed' }),
  } as unknown as PluginTransportSink;
  const kv = memory();
  const prompts = new Prompts(kv, 'c1');
  const live = new Live({ sink, prompts, text: chatTexts('en'), log, signal: new AbortController().signal, access: async () => ACCESS, paceMs: 0 });
  const session = { signal: new AbortController().signal, config: {}, secrets: { token: FAKE_TOKEN }, fetch, log, online: () => undefined, connecting: () => undefined, failed: () => undefined, receive: (event: InboundEvent) => live.receive(event) } satisfies DriverSession;
  await live.attach(await chat.platform.own!.open(session));
  return { chat, live, answers, heard, timon, kv };
}

const question = (choices: { label: string; description?: string }[], more: Partial<PluginTransportPrompt> = {}): PluginTransportPrompt => ({
  id: 'p1', kind: 'question', text: 'Which one?', choices: choices.map((choice, index) => ({ id: `o${index + 1}`, ...choice })), multiple: false, freeText: false,
  conversationKey: 'ada', replyContext: { reply: { chat: 'ada' }, place: 'ada', sender: 'ada', event: 'm0' }, ...more,
} as PluginTransportPrompt);

test('a question with several choices is ticked one by one, by who may answer, then confirmed', async () => {
  const { chat, live, answers, kv } = await setUp();
  await live.ask(question([{ label: 'Red' }, { label: 'Blue', description: 'like the sky' }], { multiple: true }));
  assert.deepEqual(chat.last!.buttons.map(({ label }) => label), ['Red', 'Blue', 'Confirm']);
  assert.match(chat.last!.text, /2\. \*\*Blue\*\*: like the sky/);
  assert.ok(!JSON.stringify([...kv.rows]).includes('Which one'), 'the question itself is not written down');
  await chat.press('Confirm');
  assert.equal(answers.length, 0, 'nothing ticked yet');
  await chat.press('Red', { sender: { id: 'bob' }, place: { id: 'room', kind: 'group' } });
  assert.equal(chat.last!.text, 'This choice is not yours to make.');
  await chat.press('Red'); await chat.press('Blue'); await chat.press('✓ Red');
  assert.deepEqual(chat.messages[0]!.buttons.map(({ label }) => label), ['Red', '✓ Blue', 'Confirm']);
  await chat.press('Confirm');
  assert.deepEqual(answers, [{ id: 'p1', choice: ['o2'], sender: 'ada' }]);
  assert.deepEqual(chat.messages[0]!.buttons, []);
  assert.match(chat.messages[0]!.text, /✓ Blue/);
  assert.equal(kv.rows.size, 0);
});

test('without buttons to show, the choices are numbered and a number answers', async () => {
  const { chat, live, answers, heard } = await setUp({ maxButtons: 2 });
  await live.ask(question([{ label: 'Red' }, { label: 'Blue' }, { label: 'Green' }]));
  assert.deepEqual(chat.last!.buttons, []);
  assert.match(chat.last!.text, /3\. \*\*Green\*\*[\s\S]*Reply with the number of your choice\./);
  await chat.say('7'); await chat.say('1, 2');
  assert.deepEqual(heard, ['7', '1, 2'], 'not an answer: an ordinary message');
});

test('a number answers, and an answer in words closes the question', async () => {
  const { chat, live, answers } = await setUp({ maxButtons: 2 });
  await live.ask(question([{ label: 'Red' }, { label: 'Blue' }, { label: 'Green' }]));
  await chat.say(' 3 ');
  assert.deepEqual(answers.map(({ choice }) => choice), ['o3']);

  const words = await setUp();
  await words.live.ask(question([{ label: 'Red' }, { label: 'Blue' }], { freeText: true }));
  assert.match(words.chat.last!.text, /You can also reply in your own words\./);
  await words.chat.say({ text: 'neither', sender: { id: 'eve' } });
  assert.equal(words.chat.messages[0]!.buttons.length, 2);
  await words.chat.say('something else');
  assert.deepEqual(words.chat.messages[0]!.buttons, []);
});

test('a stranger who presses gets no word; their number is a message, for Timon to refuse', async () => {
  const eve = { sender: { id: 'eve' } };
  const ticked = await setUp();
  await ticked.live.ask(question([{ label: 'Red' }, { label: 'Blue' }], { multiple: true }));
  for (let times = 0; times < 3; times++) await ticked.chat.press('Red', eve);
  assert.deepEqual([ticked.chat.messages.length, ticked.chat.last!.edits, ticked.answers.length], [1, 0, 0]);

  const pressed = await setUp();
  await pressed.live.ask(question([{ label: 'Red' }, { label: 'Blue' }]));
  pressed.timon.outcome = 'forbidden';
  for (let times = 0; times < 3; times++) await pressed.chat.press('Red', eve);
  assert.deepEqual([pressed.chat.messages.length, pressed.chat.last!.buttons.length], [1, 2]);
  await pressed.chat.press('Red', { sender: { id: 'bob' }, place: { id: 'room', kind: 'group' } });
  assert.equal(pressed.chat.last!.text, 'This choice is not yours to make.');

  const typed = await setUp({ maxButtons: 0 });
  await typed.live.ask(question([{ label: 'Red' }, { label: 'Blue' }]));
  await typed.chat.say({ ...eve, text: '1' });
  assert.deepEqual([typed.heard, typed.answers, typed.chat.messages.length], [['1'], [], 1]);
});

test('a button of a question long gone says nothing to a stranger, and once to who may talk', async () => {
  const { chat, live, timon } = await setUp();
  timon.outcome = 'gone';
  const old = { kind: 'action' as const, action: { id: 'o1', value: 'before:o1' } };
  await chat.say({ ...old, sender: { id: 'eve' } });
  assert.deepEqual(chat.texts(), []);
  await chat.say(old); await chat.say(old);
  assert.deepEqual(chat.texts(), ['This question is closed.']);
});

test('an answer that comes too late says so on the question itself, and its buttons leave', async () => {
  const { chat, live, timon } = await setUp();
  await live.ask(question([{ label: 'Red' }, { label: 'Blue' }]));
  timon.outcome = 'gone';
  await chat.press('Red');
  assert.deepEqual(chat.last!.buttons, []);
  assert.match(chat.last!.text, /Already settled in Timon\./);
  assert.equal(chat.messages.length, 1);
});

test('a platform that cannot change a message is told in a new one', async () => {
  const { chat, live, timon } = await setUp({ without: ['edit'] });
  await live.ask(question([{ label: 'Red' }, { label: 'Blue' }]));
  timon.outcome = 'gone';
  await chat.press('Red');
  assert.equal(chat.last!.text, 'Already settled in Timon.');
  await chat.press('Blue');
  assert.equal(chat.messages.length, 2, 'said once');
});

test('the agent that waits for something only Timon shows is said once', async () => {
  const { chat, live } = await setUp({ without: ['react'] });
  const replyContext = { reply: { chat: 'ada' }, place: 'ada', sender: 'ada', event: 'm1' };
  for (let times = 0; times < 4; times++) await live.progress({ replyContext, conversationKey: 'ada', state: 'waiting', text: null });
  assert.deepEqual(chat.texts(), ['The agent is waiting for an answer in Timon.']);
  await live.finished(replyContext, 'failed');
  assert.equal(chat.last!.text, 'The agent could not answer. The details are in Timon.');
});

test('an event offered again while its files download is treated once', async () => {
  const { chat, heard } = await setUp();
  const said = { externalId: 'same', text: 'look', files: [{ name: 'a.txt', data: new Uint8Array(3) }] };
  await Promise.all([chat.say(said), chat.say(said)]);
  assert.deepEqual([heard.length, chat.downloads.length], [1, 1]);
});

const file = { name: 'a.txt', data: new Uint8Array(3) };

test('a message waits for the file of the one before; another conversation, a button and `/stop` do not', async () => {
  const { chat, live, heard, answers } = await setUp();
  let arrive!: () => void;
  chat.filesReady = new Promise((resolve) => { arrive = resolve; });
  await live.ask(question([{ label: 'Red' }, { label: 'Blue' }]));
  const first = chat.say({ text: 'first', files: [file] });
  const second = chat.say('second');
  await chat.say({ text: 'elsewhere', conversation: 'thread' });
  await chat.press('Red');
  await chat.say({ text: '/stop', conversation: 'quiet' });
  assert.deepEqual([heard, answers.length, chat.last!.text], [['elsewhere'], 1, 'Nothing is running here.']);
  arrive();
  await Promise.all([first, second]);
  assert.deepEqual(heard, ['elsewhere', 'first', 'second']);
});

test('`/stop` takes back the messages that still wait, those behind a download included', async () => {
  const { chat, heard } = await setUp();
  chat.filesReady = new Promise(() => undefined);
  const first = chat.say({ text: 'first', files: [file] });
  const second = chat.say('second');
  await setImmediate();
  await chat.say('/stop');
  await Promise.all([first, second]);
  assert.deepEqual([heard, chat.texts(), chat.reactions.map(({ state }) => state)], [[], [], ['stopped', 'stopped']]);
  await chat.say('third');
  assert.deepEqual(heard, ['third']);
});

test('somebody else takes back their own messages only; the owner takes back everybody’s', async () => {
  const room = { id: 'room', kind: 'group' as const };
  const bob = { place: room, sender: { id: 'bob' } };
  const ada = { place: room, sender: { id: 'ada' } };
  const { chat, heard } = await setUp();
  let arrive!: () => void;
  chat.filesReady = new Promise((resolve) => { arrive = resolve; });
  const hers = chat.say({ ...ada, text: 'hers', files: [file] });
  const his = chat.say({ ...bob, text: 'his' });
  await setImmediate();
  await chat.say({ ...bob, text: '/stop' });
  await chat.say({ place: room, sender: { id: 'eve' }, text: 'aside', conversation: 'elsewhere' });
  arrive();
  await Promise.all([hers, his]);
  assert.deepEqual(heard, ['aside', 'hers']);

  chat.filesReady = new Promise(() => undefined);
  const again = chat.say({ ...bob, text: 'again', files: [file] });
  await setImmediate();
  await chat.say({ ...ada, text: '/stop' });
  await again;
  assert.deepEqual(heard, ['aside', 'hers']);
});

test('a number from somebody the question is not for goes to the agent', async () => {
  const bob = { place: { id: 'room', kind: 'group' as const }, sender: { id: 'bob' }, conversation: 'ada' };
  for (const outcome of ['forbidden', 'gone'] as const) {
    const { chat, live, answers, heard, timon } = await setUp({ maxButtons: 0 });
    await live.ask(question([{ label: 'Red' }, { label: 'Blue' }]));
    timon.outcome = outcome;
    await chat.say({ ...bob, text: '2' });
    assert.deepEqual([heard, answers.length], [['2'], 1], outcome);
    assert.ok(!chat.texts().includes('This choice is not yours to make.'), outcome);
  }
});

test('a message Timon could not take is offered again, and does not hold the next one', async () => {
  const { chat, heard, timon } = await setUp();
  timon.refused = 'first';
  const first = chat.say({ text: 'first', files: [file] });
  const second = chat.say('second');
  await assert.rejects(first, /Timon is busy/);
  await second;
  assert.deepEqual(heard, ['second']);
});

test('a driver that never gives a file up does not hold the conversation once the time is over', async (t) => {
  // `AbortSignal.timeout` is not under the clock of the test.
  t.mock.method(AbortSignal, 'timeout', () => AbortSignal.abort());
  const { chat, heard } = await setUp();
  chat.filesReady = new Promise(() => undefined);
  await Promise.all([chat.say({ text: 'first', files: [file] }), chat.say('second')]);
  assert.deepEqual(heard, ['first', 'second']);
  assert.match(chat.last!.text, /^Not read: a\.txt\./);
});

test('a delivery resumes at the piece that failed, and waits for a platform that asks for it', async () => {
  const { chat, live } = await setUp({ limit: 40 });
  const reply = { text: `${'a'.repeat(30)}\n\n${'b'.repeat(30)}`, idempotencyKey: 'k', replyContext: { reply: { chat: 'ada' }, place: 'ada', sender: 'ada', event: 'm1' } };
  const send = (checkpoint: unknown) => live.send({ ...reply, checkpoint } as Parameters<Live['send']>[0], new AbortController().signal);
  const first = await send(null);
  assert.equal(first.done, false);
  chat.refuse('send', 'platform_error');
  await assert.rejects(send(first.checkpoint));
  chat.refuse('send', 'rate_limited', 'Slow down', 300);
  assert.equal((await send(first.checkpoint)).done, true);
  // The end of the first step was not recorded: nothing goes out twice.
  await send(null);
  assert.deepEqual(chat.texts().map((text) => text[0]), ['a', 'b']);
});

test('a file leaves in its turn, once, after a pause the platform asks for; one nobody waits for stays', async () => {
  const { chat, live } = await setUp();
  const data = Uint8Array.of(1, 2, 3);
  const reply = { text: '', idempotencyKey: 'f', checkpoint: null, attachments: [{ name: 'a.png', mime: 'image/png', size: 3, data }], replyContext: { reply: { chat: 'ada' }, place: 'ada', sender: 'ada', event: 'm1' } };
  const waiting = new AbortController();
  chat.refuse('sendFile', 'rate_limited', 'Slow down', 250);
  assert.deepEqual(await live.send(reply, waiting.signal), { done: true, checkpoint: null });
  assert.deepEqual(chat.uploads, [{ chat: 'ada', name: 'a.png', mime: 'image/png', data, after: 0 }]);
  chat.refuse('sendFile', 'too_large');
  await assert.rejects(live.send(reply, waiting.signal), /refused sendFile/);
  waiting.abort();
  await assert.rejects(live.send(reply, waiting.signal), /took too long/);
  assert.equal(chat.uploads.length, 1);
  const { live: plain } = await setUp({ without: ['sendFile'] });
  await assert.rejects(plain.send(reply, new AbortController().signal), /takes no file/);
});

test('dense Markdown the relay finds too large goes in smaller pieces', async () => {
  const sent: OutgoingMessage[] = [];
  const driver: Driver = {
    text: 'markdown', close: () => undefined,
    send: async (_reply, message) => { if (message.text.length > 3_000) throw new DriverError('too_large', 'Too large'); sent.push(message); return String(sent.length); },
  };
  const voice = new Voice(driver, new AbortController().signal, 0);
  const [piece] = voice.pieces(Array.from({ length: 200 }, (_, line) => `Line ${line} of the text.`).join('\n\n'));
  await voice.send({ reply: {}, place: 'p' }, piece!, 'key');
  await voice.send({ reply: {}, place: 'p' }, piece!, 'key');
  assert.ok(sent.length > 1 && sent.every(({ text }) => text.length <= 2_000));
  assert.equal(new Set(sent.map(({ key }) => key)).size, sent.length);
});

test('ids stay unique over the routes of a connection, and within what Timon takes', () => {
  const event = (chat: string): InboundEvent => ({ externalId: 'm1', kind: 'message', conversation: chat, place: { id: chat, kind: 'group' }, sender: { id: 'u1', isBot: false }, addressed: true, text: 'x', at: 0, reply: { chat } });
  const route = (id: string, external: string) => ({ id, external, platform: 'slack' as const, label: 'L', createdAt: 0 });
  const official = { platform: 'slack' as const, ownerOf: () => null };
  const one = eventOfRoute(route('r1', 'T1'), event('general'), { ...official, senderIds: 'route' });
  const two = eventOfRoute(route('r2', 'T2'), event('general'), official);
  assert.notEqual(one.externalId, two.externalId);
  assert.deepEqual([one.place.id, two.place.id, one.sender.id, two.sender.id, one.place.name], ['T1/general', 'T2/general', 'T1/u1', 'u1', 'L']);
  assert.ok(eventOfRoute(route('r1', 'T1'), event('x'.repeat(400)), official).conversation.length <= 256);
  assert.equal(eventOfRoute(route('r1', '42'), event('42'), official).place.id, '42');
});

test('who may talk, languages, and a credential quoted by an error', () => {
  const room = { id: 'room', kind: 'group' as const };
  assert.ok(mayTalk(ACCESS, { sender: { id: 'ada', isBot: false }, place: room }));
  assert.ok(mayTalk(ACCESS, { sender: { id: 'bob', isBot: false }, place: room }));
  assert.ok(!mayTalk(ACCESS, { sender: { id: 'bob', isBot: false }, place: { id: 'other', kind: 'group' } }));
  assert.deepEqual([knownLanguage('pt-BR'), knownLanguage('xx'), knownLanguage('constructor')], ['pt-BR', 'en', 'en']);
  assert.equal(chatTexts('fr')('allow'), 'Autoriser une fois');
  assert.equal(scrubber(['12:ab/cd'])('at /bot12%3Aab%2Fcd/x and 12:ab/cd'), 'at /bot***/x and ***');
});
