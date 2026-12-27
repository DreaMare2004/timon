/**
 * The registry of voice calls: one per person, an answer said once whoever
 * brings it, and what the agent wrote on its own told to the voice as a note.
 * The engine is a plugin's, through the same facade as a real one.
 */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import type { EventRow } from '../db.js';

process.env.TIMON_HOME = mkdtempSync(join(tmpdir(), 'timon-call-registry-'));

const { createCalls } = await import('../../../plugins/call/src/calls.js');
const { CallError } = await import('../../../plugins/call/src/errors.js');
const { useTimon } = await import('../../../plugins/call/src/timon.js');
const { callControl, voiceFor } = await import('./voice-facade.js');
const { systemApi } = await import('../../tests/helpers/system-api.js');
useTimon(await systemApi('call'));

type Limits = NonNullable<Parameters<typeof createCalls>[0]['limits']>;
const ENGINE = { pluginId: 'acme', engineId: 'one' };
const as = (id: string) => ({ auth: { kind: 'session', user: { id } } });

/** `say`: what the daemon half of the engine does with an utterance. */
function rig(t: TestContext, say: (text: string) => boolean | Promise<boolean> = () => true, limits: Partial<Limits> = {}) {
  t.mock.method(console, 'info', () => {});
  const said: string[] = [];
  const over: string[] = [];
  const changed: string[] = [];
  const live: string[] = [];
  const unload: Array<() => void> = [];
  const engine = voiceFor('acme', [{ id: 'one' }], (dispose) => unload.push(dispose));
  engine.onAnswer('one', async (_, utterance) => {
    said.push(`${utterance.kind}: ${utterance.text}`);
    return say(utterance.text);
  });
  engine.onCallEnded((callId) => { over.push(callId); });
  const calls = createCalls({ voice: callControl(), changed: (user, callId) => { changed.push(`${user} ${callId}`); }, live: (user, on) => { live.push(`${user} ${on}`); }, limits: { sweepMs: 10, ...limits } });
  t.after(() => { calls.dispose(); for (const dispose of unload) dispose(); });
  return { calls, said, over, changed, live, start: (user: string, more = {}) => calls.start(as(user), user, { engine: ENGINE, ...more }) };
}

let row = 0;
/** A mission whose history the test writes. */
function mission(missionId = 'm1') {
  const events: EventRow[] = [];
  const add = (type: string, payload: Record<string, unknown>): void => {
    row += 1;
    events.push({ id: row, mission_id: missionId, type, timestamp: Date.now(), payload: JSON.stringify({ type, ...payload }) });
  };
  const state = { readable: true };
  return {
    state,
    conversation: { missionId, ownerId: 'ada', events: () => (state.readable ? events : null) },
    asked: (text: string) => add('user', { message: { content: text } }),
    turn(...texts: string[]) {
      for (const text of texts) add('assistant', { message: { content: [{ type: 'text', text }] } });
      add('result', {});
    },
  };
}
type Mission = ReturnType<typeof mission>;
const request = (m: Mission, text: string) => ({ conversation: m.conversation, text, fallback: 'Nothing written.', askedAt: Date.now() });
/** What the voice was given, among the events of a poll. */
const utterances = ({ events }: Awaited<ReturnType<ReturnType<typeof createCalls>['poll']>>) =>
  events.flatMap((event) => (event.type === 'utterance' ? [event] : []));
const settle = () => new Promise((resolve) => setTimeout(resolve, 15));
/** What the page of a call reads, once an answer on its way to the voice is through. */
async function read(calls: ReturnType<typeof createCalls>, ...asked: Parameters<ReturnType<typeof createCalls>['poll']>) {
  await settle();
  return calls.poll(...asked);
}
const refused = (code: string) => (error: unknown) => error instanceof CallError && error.body.code === code;

test('a thread that becomes a mission during the call has its first answer told, already over or not', (t) => {
  const { calls, said, start } = rig(t);
  const id = start('ada');
  const quick = mission();
  quick.asked('typed first');
  quick.turn('Done already.');
  calls.join('ada', id, quick.conversation);
  calls.join('ada', id, quick.conversation);
  assert.deepEqual(said, ['note: Done already.']);

  const slow = mission('m2');
  slow.asked('typed too');
  calls.join('ada', id, slow.conversation);
  assert.equal(said.length, 1);
  slow.turn('Done later.');
  calls.turnEnded('m2');
  assert.deepEqual(said, ['note: Done already.', 'note: Done later.']);
  assert.throws(() => calls.join('bob', id, slow.conversation), refused('call_not_found'));
});

test('the answer goes to the engine at the end of the turn, and the page is told it was said', async (t) => {
  const { calls, said, start } = rig(t);
  const m = mission();
  const id = start('ada');
  calls.expect('ada', id, 'r1', request(m, 'run the tests'));
  calls.turnEnded('m1');
  m.asked('run the tests');
  m.turn('All green.');
  calls.turnEnded('another');
  calls.turnEnded('m1');
  calls.turnEnded('m1');
  calls.expect('ada', id, 'r1', request(m, 'run the tests'));
  const { events, ended } = await read(calls, 'ada', id, 0);
  assert.deepEqual(events, [{ seq: 1, type: 'utterance', utterance: { id: 'r1', kind: 'answer', text: 'All green.' }, said: true }]);
  assert.equal(ended, null);
  assert.deepEqual(said, ['answer: All green.']);
  assert.deepEqual((await read(calls, 'ada', id, 1)).events, []);

  // A turn already over when the page names it, and one where nothing was written.
  m.asked('and now?');
  m.turn();
  calls.expect('ada', id, 'r2', request(m, 'and now?'));
  assert.deepEqual(said, ['answer: All green.', 'answer: Nothing written.']);
});

test('retrying a pending registration keeps the original request and the current conversation', async (t) => {
  const { calls, said, start } = rig(t);
  const first = mission();
  const next = mission('m2');
  const id = start('ada');
  first.asked('first');
  calls.expect('ada', id, 'r1', request(first, 'first'));
  calls.expect('ada', id, 'r2', request(next, 'second'));
  calls.expect('ada', id, 'r1', { ...request(first, 'first'), askedAt: Date.now() + 60_000 });
  first.turn('One.');
  calls.turnEnded('m1');
  next.asked('second');
  next.turn('Two.');
  calls.turnEnded('m2');
  next.turn('Still here.');
  calls.turnEnded('m2');
  await settle();
  assert.deepEqual(said, ['answer: One.', 'answer: Two.', 'note: Still here.']);
  assert.deepEqual(utterances(await read(calls, 'ada', id, 0)).map(({ utterance }) => utterance.id), ['r1', 'r2', 'note-1']);
});

test('the page is told of an answer once the engine is done with it, not before', async (t) => {
  let release!: (value: boolean) => void;
  const { calls, said, start } = rig(t, () => new Promise<boolean>((resolve) => { release = resolve; }));
  const m = mission();
  const id = start('ada');
  calls.expect('ada', id, 'r1', request(m, 'first'));
  m.asked('first');
  m.turn('One.');
  calls.turnEnded('m1');
  // Named again while the engine still speaks: not said twice.
  calls.expect('ada', id, 'r1', request(m, 'first'));
  assert.deepEqual((await read(calls, 'ada', id, 0)).events, []);
  release(true);
  await settle();
  assert.deepEqual(utterances(await read(calls, 'ada', id, 0)).map((event) => event.said), [true]);
  assert.deepEqual(said, ['answer: One.']);
});

test('an answer the engine did not say is left to the page, once', async (t) => {
  const { calls, said, start } = rig(t, () => false);
  const m = mission();
  const id = start('ada');
  m.asked('first');
  m.turn('One.');
  calls.expect('ada', id, 'r1', request(m, 'first'));
  const events = utterances(await read(calls, 'ada', id, 0));
  assert.deepEqual(events.map((event) => [event.utterance.text, event.said]), [['One.', false]]);
  calls.expect('ada', id, 'r1', request(m, 'first'));
  calls.turnEnded('m1');
  assert.deepEqual(said, ['answer: One.']);
  assert.deepEqual((await read(calls, 'ada', id, 1)).events, []);
});

test('the page is told to come and read, and no request of it ever waits', async (t) => {
  const { calls, changed, start } = rig(t);
  const m = mission();
  const id = start('ada', { conversation: m.conversation });
  start('bob');
  assert.deepEqual(calls.poll('ada', id, 0), { events: [], ended: null }, 'nothing happened: answered at once');
  assert.deepEqual(changed, []);
  m.turn('Typed answer.');
  calls.turnEnded('m1');
  assert.equal((await read(calls, 'ada', id, 0)).events.length, 1);
  assert.deepEqual(changed, [`ada ${id}`], 'the owner alone, once what is new can be read');
  calls.stop('ada', id);
  assert.deepEqual(changed, [`ada ${id}`, `ada ${id}`]);
});

test('a turn nobody asked for by voice is a note; what was there before the call is not', async (t) => {
  const { calls, said, start } = rig(t);
  const m = mission();
  m.asked('typed long ago');
  m.turn('Old.');
  const id = start('ada', { conversation: m.conversation });
  calls.turnEnded('m1');
  m.asked('typed');
  m.turn('Typed answer.');
  calls.turnEnded('m1');
  calls.turnEnded('m1');
  assert.deepEqual(said, ['note: Typed answer.']);

  // Asked by voice, then typed again: each told once, in its own way.
  calls.expect('ada', id, 'r1', request(m, 'spoken'));
  m.asked('spoken');
  m.turn('Spoken answer.');
  calls.turnEnded('m1');
  m.turn('Woken up.');
  calls.turnEnded('m1');
  await settle();
  assert.deepEqual(said.slice(1), ['answer: Spoken answer.', 'note: Woken up.']);
  const events = utterances(await read(calls, 'ada', id, 0));
  assert.equal(new Set(events.map((event) => event.utterance.id)).size, 3);
});

test('access withdrawn during a call silences the mission', async (t) => {
  const { calls, said, start } = rig(t);
  const m = mission();
  const id = start('ada', { conversation: m.conversation });
  calls.expect('ada', id, 'r1', request(m, 'secret'));
  m.asked('secret');
  m.turn('Private.');
  m.state.readable = false;
  calls.turnEnded('m1');
  await settle();
  assert.deepEqual(said, []);
});

test('two requests that joined the same turn have one answer, said once, and neither stays waiting', async (t) => {
  const { calls, said, start } = rig(t);
  const m = mission();
  const id = start('ada');
  m.asked('run the tests');
  calls.expect('ada', id, 'r1', request(m, 'run the tests'));
  m.asked('and the lint');
  calls.expect('ada', id, 'r2', request(m, 'and the lint'));
  m.turn('Both are green.');
  calls.turnEnded('m1');
  await settle();
  assert.deepEqual(said, ['answer: Both are green.']);
  const { events } = await calls.poll('ada', id, 0);
  assert.deepEqual(events.map((event) => event.type === 'utterance' && [event.utterance.id, event.said]).sort(), [['r1', true], ['r2', true]]);
  // Nothing left waiting: what the agent writes next is said.
  m.turn('One more thing.');
  calls.turnEnded('m1');
  assert.deepEqual(said, ['answer: Both are green.', 'note: One more thing.']);
});

test('what the agent waits on is told to the call of its mission alone, and to nobody who may not read it', async (t) => {
  const { calls, changed, said, start } = rig(t);
  const m = mission();
  const ada = start('ada', { conversation: m.conversation });
  const bob = start('bob', { conversation: mission('m2').conversation });
  calls.cardsChanged('m1', false);
  calls.cardsChanged('m1', true);
  assert.deepEqual(changed, [`ada ${ada}`, `ada ${ada}`], 'told at once, not at its next beat');
  assert.deepEqual(calls.poll('ada', ada, 0).events, [{ seq: 1, type: 'cards', screen: false }, { seq: 2, type: 'cards', screen: true }]);
  assert.deepEqual(calls.poll('bob', bob, 0).events, []);
  m.state.readable = false;
  calls.cardsChanged('m1', true);
  assert.deepEqual(calls.poll('ada', ada, 2).events, []);
  assert.deepEqual(said, [], 'the page reads the card, with the rights of the person');
});

test('one call per person: refused, or ended when the person agreed', async (t) => {
  const { calls, over, start } = rig(t);
  const first = start('ada');
  const bob = start('bob');
  assert.throws(() => start('ada'), refused('call_in_progress'));
  assert.deepEqual(over, []);
  const second = start('ada', { replace: true });
  assert.deepEqual(over, [first]);
  assert.equal((await read(calls, 'ada', first, 0)).ended, 'replaced');
  assert.equal((await read(calls, 'ada', second, 0)).ended, null);
  assert.equal((await read(calls, 'bob', bob, 0)).ended, null);
});

test('a call answers to its owner alone, and to nobody once over', async (t) => {
  const { calls, over, start } = rig(t);
  const id = start('ada');
  const m = mission();
  assert.throws(() => calls.poll('bob', id, 0), refused('call_not_found'));
  assert.throws(() => calls.expect('bob', id, 'r1', request(m, 'x')), refused('call_not_found'));
  assert.throws(() => calls.setHidden('bob', id, true), refused('call_not_found'));
  assert.throws(() => calls.stop('bob', id), refused('call_not_found'));
  assert.deepEqual(over, []);
  calls.stop('ada', id);
  assert.deepEqual(over, [id]);
  assert.equal((await read(calls, 'ada', id, 0)).ended, 'hung-up');
  assert.throws(() => calls.expect('ada', id, 'r1', request(m, 'x')), refused('call_not_found'));
  assert.ok(start('ada'));
});

test('a page that stopped asking loses its call, later when it said it went to the background', async (t) => {
  const { calls, over, start } = rig(t, () => true, { idleMs: 60, hiddenIdleMs: 400 });
  const ada = start('ada');
  const bob = start('bob');
  calls.setHidden('bob', bob, true);
  await new Promise((resolve) => setTimeout(resolve, 200));
  assert.deepEqual(over, [ada]);
  assert.equal((await read(calls, 'ada', ada, 0)).ended, 'expired');
  await new Promise((resolve) => setTimeout(resolve, 400));
  assert.deepEqual(over, [ada, bob]);
});

test('the other pages of the person hear that a call is on until it is over, whoever ends it', async (t) => {
  const { calls, live, start } = rig(t, () => true, { idleMs: 300 });
  const ada = start('ada');
  assert.deepEqual(live, ['ada true']);
  await new Promise((resolve) => setTimeout(resolve, 35));
  assert.ok(live.length > 1 && live.every((said) => said === 'ada true'), 'repeated while the call is on');
  calls.stop('ada', ada);
  assert.equal(live.at(-1), 'ada false');

  live.length = 0;
  start('bob');
  await new Promise((resolve) => setTimeout(resolve, 700));
  assert.equal(live.at(-1), 'bob false', 'a page that died does not leave the others silent');
  assert.equal(live.filter((said) => said === 'bob false').length, 1);
});

test('a page opens at once for a spoken request, and is asked for otherwise; never without a call of that person with that mission', async (t) => {
  const { calls, start } = rig(t);
  const m = mission();
  const page = { id: 'card-1', path: '/kanban', params: {} };
  const pages = async (id: string) => (await read(calls, 'ada', id, 0)).events.filter((event) => event.type === 'page');
  assert.equal(calls.page('ada', 'm1', page, false), null, 'no call');
  const id = start('ada', { conversation: m.conversation });
  assert.equal(calls.page('bob', 'm1', page, false), null, 'another account');
  assert.equal(calls.page('ada', 'm2', page, false), null, 'another mission');
  assert.deepEqual(await pages(id), []);

  calls.expect('ada', id, 'r1', request(m, 'go to the kanban'));
  m.asked('go to the kanban');
  assert.equal(calls.page('ada', 'm1', page, false), 'opened');
  assert.deepEqual((await pages(id)).map((event) => ({ ...event, seq: 0 })), [{ seq: 0, type: 'page', ask: null, path: '/kanban', params: {} }]);

  // Its own idea, or nobody asked: said after what the agent wrote.
  assert.equal(calls.page('ada', 'm1', page, true), 'asked');
  assert.equal((await pages(id)).length, 1, 'the turn is not over');
  m.turn('Two tasks wait for you.');
  calls.turnEnded('m1');
  const { events } = await read(calls, 'ada', id, 0);
  assert.deepEqual(events.slice(-2).map((event) => event.type), ['utterance', 'page']);
  assert.deepEqual((await pages(id)).map((event) => event.ask), [null, 'card-1']);
  assert.equal(calls.page('ada', 'm1', { ...page, id: 'card-2' }, false), 'asked', 'no spoken request waits any more');

  calls.stop('ada', id);
  assert.equal(calls.page('ada', 'm1', page, false), null, 'the call is over');
  await settle();
});
