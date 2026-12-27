/**
 * The call the `call` package holds (`plugins/call/src/client/`), whichever
 * engine carries it: what is asked reaches the mission once, the answer is said
 * once, and the end of anything frees the microphone.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { callRig, puppet, WHO } from './call-session.fixture';
import { callIsLive, hangUpCall } from './lease';

const quiet = (t: import('node:test').TestContext) => { t.mock.method(console, 'warn', () => {}); };

test('a call opens on its conversation, with what was said in it, and an engine the package never names', async (t) => {
  const voice = puppet();
  const page = await callRig(t, voice.engine, { history: [
    { id: 1, type: 'user', timestamp: 1, payload: { message: { content: 'Rename it\n\n<voice_conversation>User: an older subject</voice_conversation>' } } },
    { id: 2, type: 'user', timestamp: 2, payload: { origin: { agent: 'x' }, message: { content: 'from another agent' } } },
    { id: 3, type: 'assistant', timestamp: 3, payload: { message: { content: [{ type: 'text', text: 'Done.' }, { type: 'tool_use' }] } } },
    { id: 4, type: 'assistant', timestamp: 4, payload: { parent_tool_use_id: 'p', message: { content: [{ type: 'text', text: 'a sub-agent' }] } } },
    { id: 5, type: 'voice_transcript', timestamp: 5, payload: { role: 'user', text: 'and then?' } },
    { id: 6, type: 'voice_transcript', timestamp: 6, payload: { role: 'voice', text: 'Done.', relay: true } },
  ] });
  assert.equal(page.control.view().engine, 'Acme Voice');
  page.control.start(WHO);
  assert.deepEqual(page.control.view().call, { state: 'connecting', missionId: 'm1', draftKey: 'd1' });
  await page.until(() => page.control.view().call?.state === 'live', 'the call');
  assert.deepEqual(page.posted('/api/ui/call'), [{ engine: { pluginId: 'acme', engineId: 'puppet' }, replace: true, missionId: 'm1' }]);
  const { callId, context, brief } = voice.state.options!;
  assert.equal(callId, 'call-1');
  assert.deepEqual(context, {
    history: [{ role: 'user', text: 'Rename it' }, { role: 'assistant', text: 'Done.' }, { role: 'user', text: 'and then?' }],
    facts: { agent: 'Tim', backend: 'Claude' },
  });
  assert.match(brief, /never claim to have done something yourself/);
  assert.match(brief, /^You are Tim, /);
  assert.ok(!brief.includes('Acme'), 'the engine is nobody in the conversation');
  const { phase, interlocutor, engine } = page.view()!;
  assert.deepEqual([phase, interlocutor.label, engine.label], ['live', 'Tim', 'Acme Voice']);
  // The same button again changes nothing.
  page.control.start(WHO);
  assert.equal(page.posted('/api/ui/call').length, 1);
});

test('an engine that ends does not end the call by itself: the host does, and the next call starts at once', async (t) => {
  quiet(t);
  const voice = puppet();
  const page = await callRig(t, voice.engine);
  for (const [event, message] of [
    [{ type: 'ended', reason: 'limit' }, /maximum length/],
    [{ type: 'ended', reason: 'service' }, /interrupted/],
  ] as const) {
    await page.live();
    const track = page.track();
    const stopped = voice.state.stopped;
    voice.tell(event);
    assert.equal(track.readyState, 'ended', 'the microphone is free');
    assert.equal(callIsLive(), false);
    assert.equal(voice.state.stopped, stopped + 1, 'the engine is stopped by the host');
    assert.equal(page.control.view().call, null);
    const last = page.sent.at(-1)!;
    assert.deepEqual([last.method, last.keepalive], ['DELETE', true]);
    // What is left on screen says why, until the person closes it or calls again.
    assert.equal(page.view()?.phase, 'ended');
    assert.match(page.view()?.problem?.message ?? '', message);
  }
  page.frame()!.commands!.restart();
  await page.until(() => page.control.view().call?.state === 'live', 'the next call');
  assert.equal(page.posted('/api/ui/call').length, 3);
  assert.equal(page.sent.filter((one) => one.method === 'DELETE').length, 2);
});

test('an engine that never answers holds back neither the next request nor the hang-up', async (t) => {
  const voice = puppet();
  const page = await callRig(t, voice.engine);
  await page.live();
  for (const id of ['r1', 'r2']) {
    voice.heard(`do ${id}`);
    voice.tell({ type: 'request', requestId: id, text: null });
    await page.until(() => page.posted('/requests').some((body) => body.requestId === id), id);
    // The daemon's half did not say it: the page is asked to.
    await page.poll({ events: [{ seq: Number(id[1]), type: 'utterance', utterance: { id, kind: 'answer', text: `${id} done` }, said: false }], ended: null });
  }
  assert.deepEqual(voice.state.said.map((utterance) => utterance.text), ['r1 done', 'r2 done']);
  const track = page.track();
  page.control.stop();
  assert.equal(track.readyState, 'ended');
  assert.equal(page.frame(), null, 'hung up by the person: nothing to explain');
  assert.equal(voice.state.stopped, 1);
});

test('a request is sent once with what was said before it, and its answer is said once', async (t) => {
  const voice = puppet();
  const page = await callRig(t, voice.engine);
  await page.live();
  page.step(() => voice.heard('What time is it?'), () => voice.spoke('It is half past three in the afternoon.'));
  page.step(() => voice.heard('Run the tests'));
  assert.equal(page.view()?.activity, 'hearing');
  voice.tell({ type: 'request', requestId: 'r1', text: 'Run the tests' });
  voice.tell({ type: 'request', requestId: 'r1', text: 'Run the tests' });
  await page.until(() => page.posted('/requests').length === 1, 'the request');
  assert.deepEqual(page.posted('/send'), [{ input: 'Run the tests\n', voiceContext: 'User: What time is it?\nVoice assistant: It is half past three in the afternoon.' }]);
  const [expected] = page.posted('/requests');
  assert.deepEqual({ ...expected, askedMsAgo: 0 }, {
    requestId: 'r1', missionId: 'm1', text: 'Run the tests', fallback: 'I finished without writing an answer.', askedMsAgo: 0,
  });
  assert.deepEqual(page.told.at(-1), { type: 'sent', missionId: 'm1', draftKey: 'd1' });
  assert.equal(page.view()?.pendingRequests, 1);

  page.agentWrites('All green.');
  // Said by the engine's daemon half: not a second time by the page.
  await page.poll({ events: [{ seq: 1, type: 'utterance', utterance: { id: 'r1', kind: 'answer', text: 'All green.' }, said: true }], ended: null });
  assert.deepEqual(voice.state.said, []);
  assert.equal(page.view()?.pendingRequests, 0);
  page.step(() => voice.spoke('All green.'));
  assert.equal(page.view()?.turns.at(-1)?.text, 'All green.', 'the bubble shows what is read aloud');
  page.control.stop();
  await page.until(() => page.posted('/voice-transcript').some((body) => body.relay === true), 'the reading in the journal');
  const thread = ['user: What time is it?', 'voice: It is half past three in the afternoon.', 'message: Run the tests', 'agent: All green.'];
  assert.deepEqual(page.screen(), thread);
  assert.deepEqual(page.reloaded(), thread);
  assert.ok(page.posted('/voice-transcript').every((body) => body.engine === 'Acme Voice'));
});

test('what the agent wrote unasked is said too, and never shown a second time', async (t) => {
  const voice = puppet();
  const page = await callRig(t, voice.engine);
  await page.live();
  await page.poll({ events: [{ seq: 1, type: 'utterance', utterance: { id: 'note-1', kind: 'note', text: 'The build is done.' }, said: false }], ended: null });
  assert.deepEqual(voice.state.said, [{ id: 'note-1', kind: 'note', text: 'The build is done.' }]);
  assert.equal(await page.paintsOf(() => page.step(() => voice.spoke('The build'), () => voice.spoke(' is done.'))), 0);
  assert.deepEqual(page.screen(), []);
});

test('nothing heard, a request too many: the person is told aloud', async (t) => {
  const voice = puppet();
  const page = await callRig(t, voice.engine, { answer: ({ url }) => (url.endsWith('/send') ? new Promise(() => {}) : undefined) });
  await page.live();
  voice.tell({ type: 'request', requestId: 'r0', text: null });
  assert.match(voice.state.said.at(-1)!.text, /did not catch/);
  assert.equal(voice.state.said.at(-1)!.kind, 'notice');
  for (let i = 1; i <= 6; i += 1) voice.tell({ type: 'request', requestId: `r${i}`, text: `task number ${i}` });
  assert.match(voice.state.said.at(-1)!.text, /already waiting/);
  await page.wait(20);
  assert.equal(page.posted('/send').length, 1, 'one at a time');
});

test('a page that loads: the request waits on screen; one that could not: the person is told, the words stay', async (t) => {
  const other = puppet();
  const failed = await callRig(t, other.engine);
  await failed.live({ ...WHO, blocked: 'loading' });
  other.heard('Run the tests');
  other.tell({ type: 'request', requestId: 'r1', text: null });
  await failed.wait(150);
  assert.deepEqual(failed.posted('/send'), []);
  assert.deepEqual(failed.screen(), ['user: Run the tests'], 'still to be sent, still on screen');
  failed.control.update(WHO);
  await failed.until(() => failed.posted('/send').length === 1, 'the request, once the page has loaded');
  assert.deepEqual(failed.screen(), ['message: Run the tests']);
  failed.control.update({ ...WHO, blocked: 'failed' });
  other.heard('And the lint');
  other.tell({ type: 'request', requestId: 'r2', text: null });
  await failed.until(() => failed.toasts.length === 1, 'the refusal');
  assert.match(failed.toasts[0]!, /nothing was sent/);
  assert.equal(failed.posted('/send').length, 1);
  await failed.until(() => failed.screen().includes('user: And the lint'), 'the words, kept');
});

test('an agent in the middle of a turn: the request waits on screen, and is sent even after the hang-up', async (t) => {
  let busy = true;
  const voice = puppet();
  const page = await callRig(t, voice.engine, {
    answer: ({ url }) => (url.endsWith('/send') && busy ? Response.json({ error: 'busy', code: 'turn_in_progress' }, { status: 409 }) : undefined),
  });
  await page.live();
  voice.heard('Run the tests');
  voice.tell({ type: 'request', requestId: 'r1', text: null });
  await page.until(() => page.posted('/send').length === 1, 'the first try');
  await page.until(() => page.screen().length === 1, 'the words back on screen');
  assert.deepEqual(page.screen(), ['user: Run the tests']);
  page.control.stop();
  busy = false;
  await page.until(() => page.posted('/send').length === 2, 'the second try');
  await page.until(() => page.told.at(-1)?.type === 'sent', 'the word of it');
  assert.deepEqual(page.screen(), ['message: Run the tests']);
  assert.deepEqual(page.posted('/requests'), [], 'nobody left to answer aloud');
});

test('a mission that is gone gets no replacement behind the person',async (t) => {
  const voice = puppet();
  const page = await callRig(t, voice.engine, {
    answer: ({ url }) => (url.endsWith('/send') ? Response.json({ error: 'x', code: 'mission_not_found' }, { status: 404 }) : undefined),
  });
  await page.live();
  voice.heard('Run the tests');
  voice.tell({ type: 'request', requestId: 'r1', text: null });
  await page.until(() => page.toasts.length === 1, 'the refusal');
  assert.deepEqual(page.posted('/api/ui/missions'), []);
  assert.equal(page.view()?.pendingRequests, 0);
  await page.until(() => page.screen().length === 1, 'the words, kept');
});

test('a missing working directory is a refusal, even though its status is also 409', async (t) => {
  const voice = puppet();
  const page = await callRig(t, voice.engine, {
    answer: ({ url }) => url.endsWith('/send') ? Response.json({ code: 'cwd_unusable', error: 'missing' }, { status: 409 }) : undefined,
  });
  await page.live();
  voice.heard('Run the tests');
  voice.tell({ type: 'request', requestId: 'r1', text: null });
  await page.until(() => page.toasts.length === 1, 'the refusal');
  assert.equal(page.posted('/send').length, 1);
  assert.equal(page.view()?.pendingRequests, 0);
});

for (const outcome of ['new message', 'read failed', 'empty', 'old message', 'missing baseline'] as const) {
  test(`a lost send is never repeated when checking the mission: ${outcome}`, async (t) => {
    const voice = puppet();
    const text = 'Run the tests';
    const old = { id: 9, type: 'user', timestamp: Date.now() + 60_000, payload: { message: { content: text } } };
    const fresh = { ...old, id: 10, timestamp: Date.now() - 10_000, payload: { message: { content: text + '\n\n<voice_conversation>context' } } };
    let sent = false;
    const page = await callRig(t, voice.engine, {
      answer: ({ url, method }) => {
        if (url.endsWith('/send')) {
          sent = true;
          return Promise.reject(new TypeError('network'));
        }
        if (method !== 'GET' || !url.startsWith('/api/ui/missions/')) return;
        if (url.endsWith('?tail=300')) return Response.json({ events: [] });
        if (!sent && outcome === 'missing baseline') return new Response(null, { status: 503 });
        if (sent && outcome === 'read failed') return Promise.reject(new TypeError('offline'));
        if (outcome === 'empty') return Response.json({ events: [] });
        return Response.json({ events: sent && outcome !== 'old message' ? [old, fresh] : [old] });
      },
    });
    await page.live();
    voice.heard(text);
    voice.tell({ type: 'request', requestId: 'r1', text: null });
    if (outcome === 'new message') {
      await page.until(() => page.posted('/requests').length === 1, 'the new event despite a slow daemon clock');
      assert.equal(page.view()?.pendingRequests, 1);
      assert.deepEqual(page.toasts, []);
      assert.deepEqual(page.posted('/voice-transcript'), []);
    } else {
      await page.until(() => page.toasts.length === 1, 'the warning');
      assert.match(page.toasts[0]!, /not confirmed.*Check the conversation before repeating/);
      assert.equal(voice.state.said.at(-1)?.text, page.toasts[0]);
      assert.equal(page.view()?.pendingRequests, 0);
      assert.deepEqual(page.posted('/requests'), []);
      assert.deepEqual(page.screen(), ['user: Run the tests']);
    }
    assert.equal(page.posted('/send').length, 1);
    assert.deepEqual(page.posted('/api/ui/missions'), []);
  });
}

test('a lost first send never creates another mission and keeps words supplied only by the engine', async (t) => {
  const voice = puppet();
  const page = await callRig(t, voice.engine, {
    answer: ({ url }) => url === '/api/ui/missions' ? new Response(null, { status: 504 }) : undefined,
  });
  await page.live({ ...WHO, missionId: null });
  voice.tell({ type: 'request', requestId: 'r1', text: 'Run the tests' });
  await page.until(() => page.toasts.length === 1, 'the warning');
  assert.match(page.toasts[0]!, /not confirmed/);
  assert.deepEqual(page.screen(), ['user: Run the tests']);
  assert.equal(page.posted('/api/ui/missions').length, 1);
  assert.deepEqual(page.posted('/requests'), []);
});

for (const succeeds of [true, false]) {
  test(`only answer registration is retried on a new conversation, retry succeeds: ${succeeds}`, async (t) => {
    const voice = puppet();
    let attempts = 0;
    const page = await callRig(t, voice.engine, {
      answer: ({ url }) => {
        if (!url.endsWith('/requests')) return;
        if (++attempts === 1) return Promise.reject(new TypeError('offline'));
        return succeeds ? undefined : new Response(null, { status: 503 });
      },
    });
    await page.live({ ...WHO, missionId: null });
    voice.heard('Run the tests');
    voice.tell({ type: 'request', requestId: 'r1', text: null });
    await page.until(() => attempts === 2, 'the second registration');
    const [first, retry] = page.posted('/requests');
    assert.deepEqual(retry, { ...first, askedMsAgo: retry!.askedMsAgo });
    assert.ok(Number(retry!.askedMsAgo) > Number(first!.askedMsAgo));
    assert.equal(page.posted('/api/ui/missions').length, 1);
    assert.deepEqual(page.posted('/send'), []);
    if (succeeds) {
      assert.equal(page.view()?.pendingRequests, 1);
      await page.poll({ events: [{ seq: 1, utterance: { id: 'r1', kind: 'answer', text: 'Done' }, said: false }] });
      assert.deepEqual(voice.state.said.map(({ text }) => text), ['Done']);
      assert.deepEqual(page.toasts, []);
    } else {
      await page.until(() => page.view()?.problem != null, 'the bubble warning');
      assert.match(page.view()!.problem!.message, /Request sent.*Check the conversation/);
      assert.deepEqual(page.toasts, [page.view()!.problem!.message]);
      assert.notEqual(page.view()?.activity, 'working');
      assert.deepEqual(page.posted('/voice-transcript'), []);
    }
    assert.equal(page.view()?.pendingRequests, 0);
  });
}

test('when the daemon already sent the answer as a note the page stops waiting without saying it again', async (t) => {
  const voice = puppet();
  const page = await callRig(t, voice.engine, {
    answer: ({ url }) => url.endsWith('/requests') ? Response.json({ noted: true }) : undefined,
  });
  await page.live();
  voice.tell({ type: 'request', requestId: 'r1', text: 'Run the tests' });
  await page.until(() => page.posted('/requests').length === 1 && page.view()?.pendingRequests === 0, 'the note acknowledgement');
  await page.poll({ events: [{ seq: 1, utterance: { id: 'note-1', kind: 'note', text: 'Done' }, said: false }] });
  assert.deepEqual(voice.state.said.map(({ text }) => text), ['Done']);
  assert.deepEqual(page.toasts, []);
});

test('an answer received despite a lost acknowledgement stops the registration retry', async (t) => {
  const voice = puppet();
  const page = await callRig(t, voice.engine, {
    answer: ({ url }) => url.endsWith('/requests') ? Promise.reject(new TypeError('offline')) : undefined,
  });
  await page.live();
  voice.tell({ type: 'request', requestId: 'r1', text: 'Run the tests' });
  await page.until(() => page.posted('/requests').length === 1, 'the registration');
  await page.poll({ events: [{ seq: 1, utterance: { id: 'r1', kind: 'answer', text: 'Done' }, said: true }] });
  await page.wait(1_100);
  assert.equal(page.posted('/requests').length, 1);
  assert.equal(page.view()?.pendingRequests, 0);
  assert.equal(page.view()?.problem, null);
  assert.deepEqual(page.toasts, []);
  assert.equal(page.posted('/send').length, 1);
});

test('a thread without a mission: the first request starts it, with the choices of the page, and what was said before follows', async (t) => {
  const voice = puppet();
  const page = await callRig(t, voice.engine);
  await page.live({ ...WHO, missionId: null, prefix: 'About the build:', launch: { model_override: 'opus', resume_session_id: null } });
  page.step(() => voice.heard('Hello there'), () => voice.spoke('Hello! What can I do for you today?'), () => voice.heard('Never mind.'));
  page.step(() => voice.heard(' Run the tests'));
  assert.deepEqual(page.posted('/voice-transcript'), [], 'no mission to write in yet');
  voice.tell({ type: 'request', requestId: 'r1', text: null });
  await page.until(() => page.posted('/requests').length === 1, 'the request');
  assert.deepEqual(page.posted('/api/ui/missions'), [{
    model_override: 'opus', resume_session_id: null, agent: 'tim', input: 'About the build:\n\nNever mind. Run the tests',
    voiceContext: 'User: Hello there\nVoice assistant: Hello! What can I do for you today?',
  }]);
  assert.deepEqual(page.control.view().call, { state: 'live', missionId: 'new-1', draftKey: 'd1' });
  assert.equal(page.frame()?.missionId, 'new-1');
  assert.deepEqual(page.told.at(-1), { type: 'sent', missionId: 'new-1', draftKey: 'd1' });
  await page.until(() => page.posted('/new-1/voice-transcript').length === 2, 'what was said before');
  assert.deepEqual(page.posted('/conversation'), [], 'the request already named it');
  voice.heard('And the lint');
  voice.tell({ type: 'request', requestId: 'r2', text: null });
  await page.until(() => page.posted('/new-1/send').length === 1, 'the second one');
  assert.equal(page.posted('/new-1/send')[0]!.input, 'And the lint\n', 'what goes first goes once');
});

test('a message typed in the thread of the call gives it its mission, during the call or after it', async (t) => {
  const voice = puppet();
  const page = await callRig(t, voice.engine);
  const draft = { ...WHO, missionId: null };
  await page.live(draft);
  page.control.update({ ...draft, draftKey: 'another', missionId: 'elsewhere' });
  assert.equal(page.control.view().call?.missionId, null, 'another conversation of the page is not this one');
  page.control.update({ ...draft, missionId: 'typed' });
  assert.equal(page.control.view().call?.missionId, 'typed');
  assert.deepEqual(page.posted('/call-1/conversation'), [{ missionId: 'typed' }]);
  page.control.update({ ...draft, draftKey: 'reopened', missionId: 'typed' });
  page.control.update({ ...draft, missionId: null });
  assert.equal(page.control.view().call?.missionId, 'typed', 'what is known is not forgotten');
  page.control.stop();

  await page.live(draft);
  voice.heard('Are you there');
  page.control.stop();
  assert.equal(page.posted('/voice-transcript').length, 0);
  page.control.update({ ...draft, missionId: 'late' });
  await page.until(() => page.posted('/late/voice-transcript').length === 1, 'the words, written once there is a place');
});

test('another conversation takes the call over only when the person agrees', async (t) => {
  const voice = puppet();
  const page = await callRig(t, voice.engine);
  await page.live();
  page.agree(false);
  page.control.start({ ...WHO, missionId: 'm2', draftKey: 'd2' });
  await page.wait(30);
  assert.equal(page.control.view().call?.missionId, 'm1');
  page.agree(true);
  page.control.start({ ...WHO, missionId: 'm2', draftKey: 'd2' });
  await page.until(() => page.control.view().call?.missionId === 'm2' && page.control.view().call?.state === 'live', 'the other call');
  assert.equal(voice.state.stopped, 1);
  assert.deepEqual(page.sent.filter((one) => one.method === 'DELETE').map((one) => one.url), ['/api/ui/call/call-1']);
});

test('a refusal is remembered and the click says where to undo it; undone, it is asked again', async (t) => {
  const voice = puppet();
  const page = await callRig(t, voice.engine);
  page.consent().decide(null);
  page.control.start(WHO);
  page.ask()!.answer('refused');
  await page.until(() => page.control.view().call === null, 'the end of it');
  assert.equal(page.media.streams.length, 0);
  page.control.start(WHO);
  assert.equal(page.ask(), null);
  assert.match(page.toasts.at(-1)!, /did not allow Acme Voice/);
  page.consent().decide(null);
  page.control.start(WHO);
  assert.ok(page.ask());
  // Given up while the card is open: nothing starts once it is answered.
  page.control.stop();
  assert.equal(page.control.view().call, null);
  page.ask()!.answer('granted');
  await page.wait(30);
  assert.equal(callIsLive(), false);
  assert.deepEqual(page.posted('/api/ui/call'), []);
});

test('what the voice said over a request already on screen goes with it: the answer will be written', async (t) => {
  const voice = puppet();
  const page = await callRig(t, voice.engine);
  await page.live();
  page.step(() => voice.heard('Run the tests'), () => voice.spoke('Sure, I am passing this on to your agent now.'));
  const said = 'voice: Sure, I am passing this on to your agent now.';
  assert.deepEqual(page.screen(), ['user: Run the tests', said]);
  voice.tell({ type: 'request', requestId: 'r1', text: 'Run the tests' });
  await page.until(() => page.posted('/voice-transcript').length === 1, 'the words of the voice');
  await page.wait(20);
  assert.deepEqual(page.screen(), ['message: Run the tests']);
  page.control.stop();
  await page.wait(20);
  assert.deepEqual(page.screen(), ['message: Run the tests']);
  assert.deepEqual(page.reloaded(), page.screen());
  assert.ok(page.posted('/voice-transcript').every((body) => body.relay === true), 'kept for the record');
});

test('until the answer is written, only what the voice says of something else shows', async (t) => {
  const voice = puppet();
  const page = await callRig(t, voice.engine);
  await page.live();
  voice.heard('Run the tests');
  voice.tell({ type: 'request', requestId: 'r1', text: 'Run the tests' });
  await page.until(() => page.posted('/requests').length === 1, 'the request');
  page.step(() => voice.spoke('I am looking into it, it should not take long.'));
  page.step(() => voice.heard('What is the capital of Peru?'), () => voice.spoke('Lima, on the coast, with ten million people.'));
  await page.poll({ events: [{ seq: 1, type: 'utterance', utterance: { id: 'r1', kind: 'answer', text: 'I finished without writing an answer.' }, said: true }], ended: null });
  page.step(() => voice.spoke('I finished without writing an answer.'));
  page.control.stop();
  await page.wait(20);
  assert.deepEqual(page.screen(), [
    'message: Run the tests', 'user: What is the capital of Peru?', 'voice: Lima, on the coast, with ten million people.', 'voice: I finished without writing an answer.',
  ]);
  assert.deepEqual(page.reloaded(), page.screen());
});

test('an engine not set up: its own words say what is missing', async (t) => {
  const missing = puppet({ availability: async () => ({ state: 'needs-setup', reason: 'Sign in to Acme first.' }) });
  const page = await callRig(t, missing.engine);
  page.control.start(WHO);
  await page.until(() => page.toasts.length === 1, 'the reason');
  assert.equal(page.toasts[0], 'Sign in to Acme first.');
  assert.equal(page.control.view().call, null);
});

test('a microphone the browser refuses is said', async (t) => {
  const deaf = await callRig(t, puppet().engine);
  deaf.media.ask = () => Promise.reject(Object.assign(new Error('no'), { name: 'NotAllowedError' }));
  deaf.control.start(WHO);
  await deaf.until(() => deaf.toasts.length === 1, 'the reason');
  assert.match(deaf.toasts[0]!, /Microphone access was denied/);
});

test('a session that does not start says why in the person’s words, and frees the microphone', async (t) => {
  quiet(t);
  const broken = puppet({ start: async (options) => {
    options.onEvent({ type: 'error', code: 'quota', message: 'raw detail', fatal: true });
    throw new Error('raw detail');
  } });
  const quota = await callRig(t, broken.engine);
  quota.control.start(WHO);
  await quota.until(() => quota.view()?.phase === 'ended', 'the end');
  assert.match(quota.view()!.problem!.message, /usage limit/);
  assert.equal(quota.track().readyState, 'ended');
  assert.equal(quota.sent.at(-1)!.method, 'DELETE');
});

test('a call the daemon does not open says so', async (t) => {
  const refused = await callRig(t, puppet().engine, { answer: ({ url }) => (url === '/api/ui/call' ? Response.json({}, { status: 500 }) : undefined) });
  refused.control.start(WHO);
  await refused.until(() => refused.view()?.phase === 'ended', 'the end');
  assert.match(refused.view()!.problem!.message, /could not start/);
});

test('the daemon ends a call taken over elsewhere or gone while the page slept, and hears when the page hides', async (t) => {
  const voice = puppet();
  const page = await callRig(t, voice.engine);
  await page.live();
  page.hide(true);
  page.hide(false);
  assert.deepEqual(page.posted('/visibility'), [{ hidden: true }, { hidden: false }]);
  assert.deepEqual(voice.state.hidden, [true, false]);
  await page.poll({ events: [], ended: 'replaced' });
  await page.until(() => page.view()?.phase === 'ended', 'the end');
  assert.match(page.view()!.problem!.message, /another window or device/);
  await page.live();
  await page.poll({ error: 'x', code: 'call_not_found' }, 404);
  await page.until(() => page.view()?.phase === 'ended', 'the end');
  assert.match(page.view()!.problem!.message, /interrupted/);
});

test('an engine without a clock that corrects itself: one bubble with the last words, and turns that do not touch', async (t) => {
  const voice = puppet();
  const page = await callRig(t, voice.engine);
  await page.live();
  const hears = (turnId: string, text: string, final = false) => () => voice.tell({ type: 'heard', turnId, text, final });
  page.step(hears('a', 'Wreck a nice'), hears('a', 'Recognise speech'), hears('a', 'Recognise speech', true), hears('b', 'please'), hears('b', 'please, now', true));
  assert.deepEqual(page.view()?.turns.map(({ speaker, text, open }) => [speaker, text, open]), [['person', 'Recognise speech please, now', true]]);
  assert.deepEqual(page.screen(), [], 'a sentence being said is not in the thread yet');
  voice.tell({ type: 'request', requestId: 'r1', text: null });
  await page.until(() => page.posted('/send').length === 1, 'the request');
  assert.equal(page.posted('/send')[0]!.input, 'Recognise speech please, now\n');
  // The last word of a turn already sent changes nothing.
  page.step(hears('b', 'please, now!', true), hears('b', 'pleas now', true));
  page.control.stop();
  await page.wait(20);
  assert.ok(!page.screen().some((line) => line.startsWith('user: ')), page.screen().join(' | '));
});

test('interrupting and muting go to the engine and the microphone, not through the page', async (t) => {
  const voice = puppet();
  const page = await callRig(t, voice.engine);
  await page.live();
  const { commands } = page.frame()!;
  commands!.interrupt();
  assert.equal(voice.state.interrupted, 1);
  commands!.setMuted(true);
  assert.equal(page.track().audible, false);
  voice.tell({ type: 'reconnecting' });
  assert.equal(page.control.view().call?.state, 'reconnecting');
  voice.tell({ type: 'connected' });
  assert.equal(page.control.view().call?.state, 'live');
  hangUpCall();
  assert.equal(page.control.view().call, null);
});

test('without an engine, no button; one whose plugin is gone keeps it, and the click says so', async (t) => {
  const voice = puppet();
  const page = await callRig(t, voice.engine);
  const { recordCallDeclarations } = await import('./destination');
  page.kit.chooseEngine('rom', 'voice', { pluginId: 'acme', engineId: 'puppet', label: 'Acme Voice' });
  page.choiceChanged();
  recordCallDeclarations([]);
  assert.equal(page.control.view().engine, 'Acme Voice');
  page.control.start(WHO);
  await page.until(() => page.toasts.length === 1, 'the reason');
  assert.match(page.toasts[0]!, /not available/);
  page.kit.chooseEngine('rom', 'voice', null);
  page.choiceChanged();
  assert.equal(page.control.view().engine, null);
  page.control.start(WHO);
  assert.match(page.toasts[1]!, /No voice engine/);
  page.dispose();
  assert.equal(page.control.view().call, null);
});
