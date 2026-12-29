/**
 * A call of the `call` package carried by the real GPT-Live engine: fake WebRTC,
 * fake daemon, no sound. What the service sends must end in the thread as one
 * message, one bubble per turn, and the same thing after a reload.
 */
// french-ok-file: sequences seen in French voice calls, replayed as recorded
import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { packageSources } from '../package-client-test-dom';
import { fakeRealtime, type FakeRealtime } from './call-media.fixture';
import { callRig, WHO } from './call-session.fixture';
import type { VoiceEngine } from './contract';
import { OPENING, READING, REQUEST, REQUESTED, WAITING } from './gpt-live-events.fixture';
import { FakeLink, handOver, heard, spoke } from './gpt-live-link.fixture';
import { callIsLive, hangUpCall } from './lease';

const READY = { state: 'ready', version: '0.179.0', required: '0.179.0', enabled: true, pace: 'normal' };
const ROUTES = '/api/ui/plugins/gpt-live/';
const STARTED = { type: 'session.started' };

async function mount(t: TestContext, opts: { status?: unknown; history?: unknown[]; accounts?: unknown[]; open?: (body: Record<string, unknown>) => Response | undefined } = {}) {
  const polls: Array<(response: Response) => void> = [];
  const realtime = fakeRealtime();
  const page = await callRig(t, async () => {
    Object.defineProperty(globalThis, 'RTCPeerConnection', { value: FakeLink, configurable: true, writable: true });
    const { createEngine } = (await packageSources('gpt-live', ['client/engine', 'client/events', 'client/daemon']))['client/engine'] as unknown as {
      createEngine(api: (path: string, init?: RequestInit) => Promise<Response>, realtime: FakeRealtime): VoiceEngine;
    };
    return createEngine((path, init) => fetch(`${ROUTES}${path}`, init), realtime);
  }, {
    history: opts.history,
    answer: ({ url, method, body }) => {
      if (!url.startsWith(ROUTES)) return undefined;
      const path = url.slice(ROUTES.length);
      if (path === 'accounts') return Response.json({ accounts: opts.accounts ?? [] });
      const refused = method === 'POST' && /^calls\/[^/]+$/.test(path) ? opts.open?.(body) : undefined;
      if (refused) return refused;
      if (path === 'status') return Response.json(opts.status ?? READY);
      if (path.includes('/events?')) return new Promise((resolve) => { polls.push(resolve); });
      return method === 'POST' && /^calls\/[^/]+$/.test(path) ? Response.json({ sdp: 'answer' }, { status: 201 }) : new Response(null, { status: 204 });
    },
  });
  type Event = Record<string, unknown>;
  const receive = (event: Event) => () => FakeLink.last!.receive(event);
  return {
    ...page,
    /** Each event on screen before the next one. */
    say: (...events: Event[]) => page.step(...events.map(receive)),
    /** Events received one by one while the display draws nothing. */
    burst: (...events: Event[]) => { for (const event of events) receive(event)(); },
    /** The reads of the call and of its engine the daemon has not answered. */
    held: () => page.reading() + polls.length,
    /** What the engine's half of the daemon has to say: the engine is told, and comes for it. */
    codex: async (body: unknown) => {
      if (polls.length === 0) realtime.ring('call-1');
      await page.until(() => polls.length > 0, 'a poll of the engine');
      polls.shift()!(Response.json(body));
      await page.wait(5);
    },
    answered: (id: string, text: string, said: boolean) =>
      page.poll({ events: [{ seq: 1, type: 'utterance', utterance: { id, kind: 'answer', text }, said }], ended: null }),
    asked: () => page.posted('/send').map((body) => String(body.input).trim()),
    written: () => page.posted('/voice-transcript').map((body) => [body.role, body.text, body.relay === true]),
  };
}

test('a silent call holds no connection of the browser, which has six for all the pages of Timon', async (t) => {
  t.mock.method(console, 'info', () => {});
  const voice = await mount(t);
  await voice.live();
  const nothing = { events: [], ended: null };
  await voice.poll(nothing);
  await voice.codex(nothing);
  await voice.wait(50);
  assert.equal(voice.held(), 0);

  // Told of something new, it comes at once.
  voice.realtime.ring('another-call');
  await voice.wait(5);
  assert.equal(voice.held(), 0, 'the word of another call is not its own');
  voice.realtime.ring('call-1');
  await voice.wait(5);
  assert.equal(voice.held(), 1);
  hangUpCall();
  await voice.wait(5);
  assert.equal(voice.realtime.heard(), 0);
});

test('a recorded exchange: one request, its answer said by the daemon and never twice', async (t) => {
  const info = t.mock.method(console, 'info', () => {});
  const voice = await mount(t, { history: [{ id: 1, type: 'user', timestamp: 1, payload: { message: { content: 'Rename the project' } } }] });
  await voice.live();
  const [opened] = voice.posted('/calls/call-1') as Array<{ instructions: string; history: Array<{ role: string }> }>;
  // The voice is not left believing it owes the last message an answer.
  assert.match(opened!.instructions, /stay silent until the user speaks/);
  assert.match(opened!.instructions, /- Agent: Tim\n- Backend: Claude\n/);
  assert.deepEqual(opened!.history.map((message) => message.role), ['user', 'assistant']);

  voice.say(...OPENING, ...REQUESTED.slice(0, -1));
  assert.deepEqual(voice.screen(), ['voice: Salut ! Comment puis-je t\'aider ?'], 'nothing of a sentence being said is on screen');
  voice.say(REQUESTED.at(-1)!);
  // The daemon's word for the same delegation, past the time it is held.
  await voice.codex({ events: [{ seq: 1, type: 'delegation', id: 'item_z', request: REQUEST }], ended: null });
  await voice.wait(1_700);
  voice.say(...WAITING);
  await voice.answered('item_z', 'Il y a deux fichiers.', true);
  voice.say(...READING);
  voice.control.stop();
  await voice.until(() => voice.written().length === 3, 'the journal');

  assert.deepEqual(voice.asked(), [REQUEST]);
  assert.deepEqual(voice.posted('/say'), [], 'the daemon said it');
  // The waiting phrase announces the answer, what follows reads it: neither has a bubble.
  assert.deepEqual(voice.written(), [
    ['voice', 'Salut ! Comment puis-je t\'aider ?', false],
    ['voice', 'D\'accord, je regarde…', true],
    ['voice', 'Il y a deux fichiers.', true],
  ]);
  assert.equal(info.mock.callCount(), 0);
  assert.deepEqual(voice.sent.filter((one) => one.method === 'DELETE').map((one) => one.url).sort(), ['/api/ui/call/call-1', `${ROUTES}calls/call-1`]);
  // The daemon holds the session: nothing of this goes on the data channel.
  assert.deepEqual(FakeLink.last!.sent, []);
});

test('a delegation only the daemon announces still reaches the agent, once', async (t) => {
  const voice = await mount(t);
  await voice.live();
  voice.say(...REQUESTED.slice(0, -1));
  await voice.codex({ events: [{ seq: 1, type: 'delegation', id: 'item_z', request: REQUEST }], ended: null });
  await voice.until(() => voice.asked().length === 1, 'the request');
  voice.say(REQUESTED.at(-1)!);
  await voice.wait(20);
  assert.deepEqual(voice.asked(), [REQUEST]);
});

test('an answer the daemon could not say is said by the page, once', async (t) => {
  const voice = await mount(t);
  await voice.live();
  voice.say(STARTED, heard(0, 500, 'Lance les tests'), handOver(600, 'Lance les tests'));
  await voice.until(() => voice.posted('/requests').length === 1, 'the request');
  await voice.answered('item_d', 'Tout passe.', false);
  await voice.until(() => voice.posted('/say').length === 1, 'the page speaking');
  assert.equal(voice.posted('/say')[0]!.text, 'Tout passe.');
});

test('a sentence with long pauses stays one bubble, and survives a hang-up', async (t) => {
  const voice = await mount(t);
  await voice.live();
  voice.say(STARTED, heard(79_000, 82_400, 'one'));
  // Past the silence that ends a turn elsewhere, clock ticks included.
  await voice.wait(1_600);
  voice.say(heard(83_800, 86_200, ' two'), heard(88_600, 91_000, ' three'));
  assert.deepEqual(voice.screen(), []);
  assert.deepEqual(voice.written(), []);
  voice.control.stop();
  assert.deepEqual(voice.written(), [['user', 'one two three', false]]);
});

test('without a Codex that can open it, a call says what is missing and opens no microphone', async (t) => {
  const voice = await mount(t, { status: { ...READY, state: 'cli_missing' } });
  voice.control.start(WHO);
  await voice.until(() => voice.toasts.length === 1, 'the reason');
  assert.match(voice.toasts[0]!, /Codex CLI is not installed/);
  assert.equal(voice.media.streams.length, 0);
  assert.deepEqual(voice.posted('/api/ui/call'), []);
});

test('the usual account at its limit: the same call goes on with the second one, and nothing closes it', async (t) => {
  t.mock.method(console, 'warn', () => {});
  const voice = await mount(t, {
    accounts: [{ id: 'codex', label: null, usable: true, reopensAt: null }, { id: 'codex@b', label: 'Second', usable: true, reopensAt: null }],
    open: ({ account }) => (account === 'codex' ? Response.json({ error: 'x', code: 'gpt_live_codex_usage_limit' }, { status: 429 }) : undefined),
  });
  await voice.live();
  assert.deepEqual(voice.posted('/calls/call-1').map((body) => body.account), ['codex', 'codex@b']);
  assert.equal(voice.view()!.engine.account, 'Second');
  assert.equal(voice.view()!.problem, null);
  assert.match(voice.infos[0]!, /This call runs on Second\.$/);
  await voice.wait(20);
  assert.equal(voice.sent.filter((one) => one.method === 'DELETE').length, 0);
  assert.equal(callIsLive(), true);
});

test('a session Codex ends says why, frees the microphone, and the next call starts at once', async (t) => {
  t.mock.method(console, 'warn', () => {});
  const voice = await mount(t);
  for (const [code, reason] of [['gpt_live_codex_usage_limit', /limit/i], ['gpt_live_codex_max_duration', /maximum length/], ['gpt_live_codex_closed', /interrupted by the voice service/], [null, /interrupted/]] as const) {
    await voice.live();
    const track = voice.track();
    await voice.codex({ events: [], ended: { error: code && { error: 'x', code } } });
    await voice.until(() => voice.view()?.phase === 'ended', 'the end of the call');
    assert.match(voice.view()!.problem!.message, reason);
    assert.equal(track.readyState, 'ended');
    assert.equal(callIsLive(), false);
    assert.equal(voice.sent.filter((one) => one.url.startsWith('/api/ui/call/')).at(-1)!.method, 'DELETE');
  }
});

/** A call seen on screen: the voice talking over the end of the sentence, and a
 *  delegation that only carries that end. */
const OVERLAPPED = [
  heard(47_200, 48_000, 'Pour le mobile'),
  heard(49_200, 54_400, ', envoie un coder sous Opus 5.6 avec Claude Il y a eu'),
  heard(54_400, 55_600, ' des grosses améliorations de'),
  spoke(56_400, 57_200, ' J’ai déjà un indice'),
  heard(57_200, 57_400, ' Donc,'),
  spoke(57_200, 57_400, ' : sur'),
  heard(57_400, 57_800, ' je pense qu\'il'),
  spoke(57_600, 58_000, ' écran tactile'),
];
const WHOLE = 'Pour le mobile, envoie un coder sous Opus 5.6 avec Claude Il y a eu des grosses améliorations de Donc, je pense qu\'il peut';

for (const [variant, late] of [['the last word only in the delegation', []], ['the last word heard too', [heard(57_800, 58_000, ' peut')]]] as const) {
  test(`talked over, ${variant}: one message, then the agent`, async (t) => {
    const voice = await mount(t);
    await voice.live();
    voice.say(STARTED, ...OVERLAPPED, ...late);
    assert.deepEqual(voice.screen(), []);
    voice.say(handOver(58_100, 'je pense qu\'il peut'));
    // Its waiting bubble is on screen before it goes: the journal is read first.
    await voice.until(() => voice.asked().length === 1, 'the request');
    assert.deepEqual(voice.asked(), [WHOLE]);
    assert.deepEqual(voice.screen(), [`message: ${WHOLE}`]);
    voice.agentWrites('Je lance le coder.');
    voice.say(spoke(58_200, 73_400, ', le halo et le lissage sont désactivés.'));
    voice.control.stop();
    await voice.wait(20);

    const expected = [
      `message: ${WHOLE}`,
      'agent: Je lance le coder.',
    ];
    assert.deepEqual(voice.screen(), expected);
    assert.deepEqual(voice.reloaded(), expected);
  });
}

test('a question the voice answered is not glued onto the next request', async (t) => {
  const voice = await mount(t);
  await voice.live();
  voice.say(
    STARTED,
    heard(1_000, 2_000, 'Quelle heure est-il ?'),
    spoke(2_300, 5_000, ' Il est quinze heures trente passées.'),
    heard(8_000, 9_000, ' Lance les tests'),
    handOver(9_100, 'Lance les tests'),
  );
  await voice.until(() => voice.screen().includes('message: Lance les tests'), 'the request');
  assert.match(String(voice.posted('/send')[0]!.voiceContext), /Quelle heure est-il/);
  voice.control.stop();
  await voice.wait(20);
  const expected = [
    'user: Quelle heure est-il ?',
    'voice: Il est quinze heures trente passées.',
    'message: Lance les tests',
  ];
  assert.deepEqual(voice.screen(), expected);
  assert.deepEqual(voice.reloaded(), expected);
});

test('a sentence being said changes nothing in the thread', async (t) => {
  const voice = await mount(t);
  await voice.live();
  voice.say(STARTED, heard(100, 190, ' word1'));
  assert.equal(await voice.paintsOf(() => voice.say(...[2, 3, 4, 5].map((i) => heard(i * 100, i * 100 + 90, ` word${i}`)))), 0);
  voice.control.stop();
  assert.deepEqual(voice.written(), [['user', 'word1 word2 word3 word4 word5', false]]);
});

test('an answer read aloud changes nothing in the thread', async (t) => {
  const voice = await mount(t);
  await voice.live();
  voice.say(STARTED);
  await voice.answered('d1', 'Two files.', true);
  voice.say(spoke(0, 100, 'Two'));
  assert.equal(await voice.paintsOf(() => voice.say(spoke(100, 200, ' files'), spoke(200, 300, '.'))), 0);
});

test('words of the voice show once a frame, however many fragments bring them', async (t) => {
  const voice = await mount(t);
  await voice.live();
  voice.say(STARTED);
  assert.equal(await voice.paintsOf(() => voice.burst(spoke(0, 100, 'One'))), 1, 'a new bubble does not wait');
  assert.deepEqual(voice.screen(), ['voice: One']);
  assert.equal(await voice.paintsOf(() => voice.burst(spoke(100, 200, ' two'), spoke(200, 300, ' three'), spoke(300, 400, ' four'))), 0);
  assert.equal(await voice.paintsOf(voice.paint), 1);
  assert.deepEqual(voice.screen(), ['voice: One two three four']);
  assert.equal(await voice.paintsOf(voice.paint), 0);
});

for (const [name, end] of [
  ['the user takes the floor', (voice) => { voice.burst(heard(2_000, 2_100, 'Wait')); }],
  ['a delegation', (voice) => { voice.burst(handOver(300, 'Run the tests')); }],
  ['an answer handed to the voice', (voice) => voice.answered('d1', 'Done.', true)],
  ['a hang-up', (voice) => { voice.control.stop(); }],
  ['a call closed from outside', async (voice) => { voice.burst({ type: 'session.closed' }); await voice.wait(1_600); }],
] as Array<[string, (voice: Awaited<ReturnType<typeof mount>>) => unknown]>) {
  test(`words waiting for their frame show at once: ${name}`, async (t) => {
    const voice = await mount(t);
    await voice.live();
    voice.say(STARTED);
    voice.burst(spoke(0, 100, 'One'), spoke(100, 200, ' two'));
    assert.deepEqual(voice.screen(), ['voice: One']);
    await end(voice);
    assert.equal(voice.screen()[0], 'voice: One two');
  });
}

test('the journal is the same whether the display follows or not', async (t) => {
  const events = [
    STARTED, ...OVERLAPPED, heard(57_800, 58_000, ' peut'), handOver(58_100, 'je pense qu\'il peut'),
    spoke(58_200, 60_000, ', le halo'), spoke(60_000, 61_000, ' est coupé.'), heard(64_000, 65_000, ' Merci'), spoke(67_000, 70_000, ' Avec plaisir, à tout à l’heure alors.'),
  ];
  const written: unknown[] = [];
  for (const mode of ['say', 'burst'] as const) {
    await t.test(mode, async (tt) => {
      const voice = await mount(tt);
      await voice.live();
      // Each event leaves the message time to come back to the thread.
      for (const event of events) { voice[mode](event); await voice.wait(5); }
      voice.control.stop();
      assert.equal(voice.asked().length, 1);
      await voice.wait(50);
      assert.deepEqual(voice.screen(), voice.reloaded());
      written.push([voice.written(), voice.posted('/send'), voice.screen()]);
    });
  }
  assert.deepEqual(written[1], written[0]);
});
