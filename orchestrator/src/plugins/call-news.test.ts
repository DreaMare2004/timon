// french-ok-file: sentences an agent may say, in every language of the app
/**
 * The jobs that settle during a call: told once, never twice between the voice
 * and the agent, to the person they belong to, and at no cost for the agent.
 *
 * `npm test -- src/plugins/call-news.test.ts`
 */
import '../test-home.js';
import '../../tests/helpers/paid-license.js';
import '../../tests/helpers/no-load-gate.js';
import { randomUUID } from 'node:crypto';
import { after, test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import type { BusEvent } from '../bus.js';
import type { EventRow } from '../db.js';
import type { JobSettled } from '../../../plugins/call/src/news.js';

process.env.TIMON_RESOURCE_GUARD_ENABLED = '0';
const { getHost } = await import('../host/index.js');
await import('../../tests/helpers/claude-provider.js');
const { createCalls } = await import('../../../plugins/call/src/calls.js');
const { CallError } = await import('../../../plugins/call/src/errors.js');
const { spokenSummary, spokenTitle } = await import('../../../plugins/call/src/news.js');
const { names, readReport } = await import('../../../plugins/call/src/report.js');
const { useTimon } = await import('../../../plugins/call/src/timon.js');
const { callControl, voiceFor } = await import('./voice-facade.js');
const { systemApi } = await import('../../tests/helpers/system-api.js');
const { upsertAgent } = await import('../agent.js');
const { bus } = await import('../bus.js');
const { dbApi } = await import('../db.js');
const { startJobEvents } = await import('../job-events.js');
const { startTaskChain } = await import('../task-chain.js');
useTimon(await systemApi('call'));

// Whatever would start an agent is caught here.
const host = getHost();
const originalSpawn = host.spawn;
let spawned = 0;
host.spawn = (() => { spawned += 1; throw new Error('no process in this test'); }) as typeof host.spawn;
after(() => { host.spawn = originalSpawn; });

const AGAIN = 'About that:';
const as = (id: string) => ({ auth: { kind: 'session', user: { id } } });

function rig(t: TestContext) {
  t.mock.method(console, 'info', () => {});
  const said: string[] = [];
  const unload: Array<() => void> = [];
  const engine = voiceFor('acme', [{ id: 'one' }], (dispose) => unload.push(dispose));
  engine.onAnswer('one', async (_, utterance) => { said.push(`${utterance.kind}: ${utterance.text}`); return true; });
  const changed: string[] = [];
  const calls = createCalls({ voice: callControl(), changed: (user, callId) => { changed.push(`${user} ${callId}`); }, live: () => {} });
  const close = () => { calls.dispose(); for (const dispose of unload.splice(0)) dispose(); };
  t.after(close);
  return {
    calls, said, changed, close,
    start: (user: string, conversation?: Mission['conversation']) =>
      calls.start(as(user), user, { engine: { pluginId: 'acme', engineId: 'one' }, ...(conversation ? { conversation } : {}) }),
    titles: (user: string, id: string) => calls.takeNews(user, id, AGAIN).map(({ title }) => title),
  };
}

let row = 0;
function mission(missionId = 'm1', ownerId: string | null = 'ada') {
  const events: EventRow[] = [];
  const add = (type: string, payload: Record<string, unknown>): void => {
    row += 1;
    events.push({ id: row, mission_id: missionId, type, timestamp: Date.now(), payload: JSON.stringify({ type, ...payload }) });
  };
  const state = { readable: true };
  return {
    state,
    conversation: { missionId, ownerId, events: () => (state.readable ? events : null) },
    asked: (text: string) => add('user', { message: { content: text } }),
    read: (content: string) => add('user', { message: { content: [{ type: 'tool_result', content }] } }),
    turn(text: string) {
      add('assistant', { message: { content: [{ type: 'text', text }] } });
      add('result', {});
    },
  };
}
type Mission = ReturnType<typeof mission>;

const job = (title: string | null, over: Partial<JobSettled> = {}): JobSettled => ({
  missionId: 'm1', job: { kind: 'task', id: randomUUID() }, title, outcome: 'done', merged: false, summary: null, at: Date.now(), ...over,
});
const settle = (ms = 250) => new Promise((resolve) => { setTimeout(resolve, ms); });
/** As the wake writes it: the return of a task names it. */
const returnOf = (one: JobSettled) => `[Task finished] ${one.title} (${one.job.id})`;

test('the page learns that something settled, takes it once, and gets words fit to be said', async (t) => {
  const { calls, changed, start } = rig(t);
  const m = mission();
  const id = start('ada', m.conversation);
  calls.jobSettled(job('feat(call): Floating sphere (#412)', { merged: true, summary: 'See `app/src/lib/a.ts`. It follows you **everywhere**.' }));
  calls.jobSettled(job('Price list', { outcome: 'needs_person' }));
  assert.deepEqual((await calls.poll('ada', id, 0)).events, [{ seq: 1, type: 'news' }, { seq: 2, type: 'news' }]);
  assert.deepEqual(changed, [`ada ${id}`, `ada ${id}`], 'told to come and read at once');
  assert.deepEqual(calls.takeNews('ada', id, AGAIN), [
    { title: 'Floating sphere', outcome: 'done', merged: true, summary: 'It follows you everywhere.' },
    { title: 'Price list', outcome: 'needs_person', merged: false, summary: null },
  ]);
  assert.deepEqual(calls.takeNews('ada', id, AGAIN), []);
});

test('a job that settles twice before it is told has its last word said', (t) => {
  const { calls, start } = rig(t);
  const id = start('ada', mission().conversation);
  const blocked = job('Export the invoices', { outcome: 'blocked' });
  calls.jobSettled(blocked);
  calls.jobSettled({ ...blocked, outcome: 'done', merged: true });
  assert.deepEqual(calls.takeNews('ada', id, AGAIN).map((one) => [one.title, one.outcome]), [['Export the invoices', 'done']]);
});

test('another conversation, another person and an access withdrawn stay silent', async (t) => {
  const { calls, start } = rig(t);
  const m = mission();
  const ada = start('ada', m.conversation);
  // Bob may read the mission: it is still not his work.
  const bob = start('bob', m.conversation);
  const none = start('eve');
  calls.jobSettled(job('Elsewhere', { missionId: 'm2' }));
  assert.deepEqual((await calls.poll('ada', ada, 0)).events, []);
  calls.jobSettled(job('Here'));
  assert.equal((await calls.poll('ada', ada, 0)).events.length, 1);
  assert.deepEqual((await calls.poll('bob', bob, 0)).events, []);
  assert.deepEqual((await calls.poll('eve', none, 0)).events, []);
  const refused = (error: unknown) => error instanceof CallError && error.body.code === 'call_not_found';
  assert.throws(() => calls.takeNews('bob', ada, AGAIN), refused);
  assert.throws(() => calls.giveBackNews('bob', ada), refused);
  assert.throws(() => calls.muteNews('bob', ada), refused);

  m.state.readable = false;
  calls.jobSettled(job('Withdrawn'));
  assert.equal((await calls.poll('ada', ada, 1)).events.length, 0);
});

test('a job over before the call is not told, nor one of the conversation the call left', (t) => {
  const { calls, start, titles } = rig(t);
  const m = mission();
  calls.jobSettled(job('Before the call'));
  const id = start('ada', m.conversation);
  assert.deepEqual(titles('ada', id), []);
  calls.jobSettled(job('During the call'));
  calls.join('ada', id, mission('m2').conversation);
  assert.deepEqual(titles('ada', id), []);
});

test('the agent told it first: the voice does not', (t) => {
  const { calls, said, start, titles } = rig(t);
  const m = mission();
  const id = start('ada', m.conversation);
  const sphere = job('Floating sphere');
  const prices = job('New price list');
  calls.jobSettled(sphere);
  calls.jobSettled(prices);
  // Its return opened a turn before any silence.
  m.asked(returnOf(sphere));
  m.turn('The floating sphere is ready, you can try it now.');
  calls.turnEnded('m1');
  assert.deepEqual(said, ['note: The floating sphere is ready, you can try it now.']);
  assert.deepEqual(titles('ada', id), ['New price list'], 'what it did not mention is still news');
});

test('news the page could not say is told by the answer that comes, or waits again', (t) => {
  const { calls, start, titles } = rig(t);
  const m = mission();
  const id = start('ada', m.conversation);
  const [sphere, prices, search] = [job('Floating sphere'), job('New price list'), job('Search', { outcome: 'blocked' })];
  for (const one of [sphere, prices, search]) calls.jobSettled(one);
  assert.equal(titles('ada', id).length, 3);
  calls.jobSettled({ ...search, outcome: 'done' });
  calls.giveBackNews('ada', id);
  calls.expect('ada', id, 'r1', { conversation: m.conversation, text: 'What is finished?', fallback: 'Nothing.', askedAt: Date.now() });
  m.asked('What is finished?');
  m.read(sphere.job.id);
  m.turn('The floating sphere is finished.');
  calls.turnEnded('m1');
  assert.deepEqual(calls.takeNews('ada', id, AGAIN).map(({ title, outcome }) => [title, outcome]),
    [['New price list', 'done'], ['Search', 'done']], 'the last word of a job that settled again');

  // Said at last: a late request brings back only what was taken last, and nothing once muted.
  assert.deepEqual(titles('ada', id), []);
  calls.giveBackNews('ada', id);
  assert.deepEqual(titles('ada', id), []);
  calls.jobSettled(job('Themes'));
  titles('ada', id);
  calls.muteNews('ada', id);
  calls.giveBackNews('ada', id);
  assert.deepEqual(titles('ada', id), []);
});

test('"what is finished?" is answered by the agent, and its answer is not followed by the same news', (t) => {
  const { calls, said, start, titles } = rig(t);
  const m = mission();
  const id = start('ada', m.conversation);
  const sphere = job('Floating sphere');
  calls.jobSettled(sphere);
  calls.expect('ada', id, 'r1', { conversation: m.conversation, text: 'What is finished?', fallback: 'Nothing.', askedAt: Date.now() });
  m.asked('What is finished?');
  m.read(`[{"id":"${sphere.job.id}","status":"DONE"}]`);
  m.turn('The floating sphere is finished.');
  calls.turnEnded('m1');
  assert.deepEqual(said, ['answer: The floating sphere is finished.']);
  assert.deepEqual(titles('ada', id), []);
});

test('an answer about a job, written before it settled, does not hide its end', (t) => {
  const { calls, start, titles } = rig(t);
  const m = mission();
  const id = start('ada', m.conversation);
  const sphere = job('Floating sphere', { at: Date.now() + 60_000 });
  m.asked('Where is the sphere?');
  m.read(sphere.job.id);
  m.turn('The floating sphere is still in progress.');
  calls.turnEnded('m1');
  calls.jobSettled(sphere);
  assert.deepEqual(titles('ada', id), ['Floating sphere']);
});

test('the voice told it first: the return of the agent adds what is new, or nothing', (t) => {
  const { calls, said, start, titles } = rig(t);
  const m = mission();
  const id = start('ada', m.conversation);
  const sphere = job('Floating sphere');
  const prices = job('New price list');
  calls.jobSettled(sphere);
  calls.jobSettled(prices);
  assert.equal(titles('ada', id).length, 2);
  m.asked(`${returnOf(sphere)}\n${returnOf(prices)}`);
  m.turn('The floating sphere is finished. The new price list is ready.');
  calls.turnEnded('m1');
  assert.deepEqual(said, [], 'nothing the person has not heard');

  m.asked(returnOf(sphere));
  m.turn('The floating sphere is finished. Two settings are left for you to choose: its size and its colour.');
  calls.turnEnded('m1');
  assert.deepEqual(said, [`note: ${AGAIN} Two settings are left for you to choose: its size and its colour.`], 'only the new sentence');

  // A turn that no return opened is said as before.
  m.asked('typed in the chat');
  m.turn('The floating sphere is blue.');
  calls.turnEnded('m1');
  assert.equal(said.at(-1), 'note: The floating sphere is blue.');
});

/** A return of `jobs` opens a turn where the agent writes `text`: what the voice was given, then what it still tells itself. */
function afterReturn(t: TestContext, jobs: JobSettled[], text: string, told: 'before' | 'after') {
  const { calls, said, start, titles, close } = rig(t);
  const m = mission();
  const id = start('ada', m.conversation);
  for (const one of jobs) calls.jobSettled(one);
  if (told === 'before') calls.takeNews('ada', id, AGAIN);
  m.asked(jobs.map(returnOf).join('\n'));
  m.turn(text);
  calls.turnEnded('m1');
  const left = titles('ada', id);
  close();
  return { said, left };
}

test('a return of two jobs that confirms only one leaves the other to the voice', (t) => {
  const pair = () => [job('Floating sphere'), job('New price list')];
  for (const text of [
    'The floating sphere is finished, and you can drag it over every page of the app without losing the call.',
    'The floating sphere is finished. I am still reading what came back for the new price list, more in a moment.',
    'The floating sphere is finished, but the new price list is not finished yet.',
    'The floating sphere is finished. Is the new price list finished?',
    '- Floating sphere: finished\n- New price list: still being checked',
  ]) assert.deepEqual(afterReturn(t, pair(), text, 'after').left, ['New price list'], text);
  for (const text of [
    'The floating sphere and the new price list are finished.',
    'The floating sphere is finished and the new price list is ready.',
    '- **Floating sphere**: finished\n- **New price list**: finished',
  ]) assert.deepEqual(afterReturn(t, pair(), text, 'after').left, [], text);

  const long = 'I have read everything that came back and I will look at the details with you later.';
  assert.deepEqual(afterReturn(t, pair(), long, 'after').left, ['Floating sphere', 'New price list'], 'a long answer proves nothing');
  assert.deepEqual(afterReturn(t, [job('Floating sphere')], 'It is finished.', 'after').left, [], 'one return, no doubt');
  assert.deepEqual(afterReturn(t, pair(), 'It is finished.', 'after').left.length, 2, 'which one?');
  assert.deepEqual(afterReturn(t, [job('Phase 1'), job('Phase 2')], 'Phase 1 is finished.', 'after').left, ['Phase 2']);
  assert.deepEqual(afterReturn(t, [job('Export invoices to mobile'), job('Export invoices to desktop')],
    'The export of invoices to mobile is finished.', 'after').left, ['Export invoices to desktop']);
});

test('a job is only covered by its own outcome', (t) => {
  const blocked = () => [job('New price list', { outcome: 'blocked' })];
  assert.deepEqual(afterReturn(t, blocked(), 'The new price list is ready.', 'after').left, ['New price list']);
  assert.deepEqual(afterReturn(t, blocked(), 'The new price list is blocked: the supplier does not answer.', 'after').left, []);
  assert.deepEqual(afterReturn(t, [job('New price list', { outcome: 'needs_decision' })], 'The new price list needs your decision.', 'after').left, []);
});

test('a return that repeats an announced result says only what is new', (t) => {
  const sphere = () => [job('Floating sphere', { merged: true, summary: 'It follows you from page to page.' })];
  const heard = (text: string, jobs = sphere()) => afterReturn(t, jobs, text, 'before').said;
  assert.deepEqual(heard('The floating sphere is finished. It opens twice as fast.'), [`note: ${AGAIN} It opens twice as fast.`]);
  assert.deepEqual(heard('Good news: the floating sphere is now finished and merged. It follows you from page to page.'), []);
  assert.deepEqual(heard('Noted.\n\n- Floating sphere: finished\n- It opens twice as fast'), [`note: ${AGAIN} It opens twice as fast`]);
  assert.deepEqual(heard('It is finished.'), []);
  // What it adds in the same breath, or another outcome, is kept whole.
  for (const text of ['The floating sphere is finished with three known errors.', 'The floating sphere is blocked.']) {
    assert.deepEqual(heard(text), [`note: ${AGAIN} ${text}`]);
  }
  assert.deepEqual(heard('The floating sphere is finished and merged.', [job('Floating sphere')]),
    [`note: ${AGAIN} The floating sphere is finished and merged.`], 'that it is merged is new');
});

test('one sentence on a job announced and on another loses the first only', (t) => {
  const { calls, said, start, titles } = rig(t);
  const m = mission();
  const id = start('ada', m.conversation);
  const sphere = job('Floating sphere');
  const prices = job('New price list', { outcome: 'blocked' });
  calls.jobSettled(sphere);
  assert.deepEqual(titles('ada', id), ['Floating sphere']);
  calls.jobSettled(prices);
  m.asked(`${returnOf(sphere)}\n${returnOf(prices)}`);
  m.turn('The floating sphere is finished, but the new price list is blocked.');
  calls.turnEnded('m1');
  assert.deepEqual(said, ['note: The new price list is blocked.']);
  assert.deepEqual(titles('ada', id), []);
});

test('"finished and merged" is one outcome, whatever the other jobs of the turn', (t) => {
  /** `first` is announced, then `second` settles: announced too, or still waiting. */
  const said = (first: JobSettled, second: JobSettled, both: boolean, text: string) => {
    const { calls, said: heard, start, titles, close } = rig(t);
    const m = mission();
    const id = start('ada', m.conversation);
    calls.jobSettled(first);
    titles('ada', id);
    calls.jobSettled(second);
    if (both) titles('ada', id);
    m.asked(`${returnOf(first)}\n${returnOf(second)}`);
    m.turn(text);
    calls.turnEnded('m1');
    assert.deepEqual(titles('ada', id), [], text);
    close();
    return heard;
  };
  for (const [sphere, prices, sphereMerged, pricesMerged, joint, pricesBlocked] of [
    ['Floating sphere', 'New price list', 'The floating sphere is finished and merged', 'The new price list is finished and merged.',
      ', but ', 'the new price list is blocked.'],
    ['Sphère flottante', 'Nouvelle liste de prix', 'La sphère flottante est terminée et fusionnée', 'La nouvelle liste de prix est terminée et fusionnée.',
      ', mais ', 'la nouvelle liste de prix est bloquée.'],
  ] as const) {
    const merged = (title: string) => job(title, { merged: true });
    const blocked = () => job(prices, { outcome: 'blocked' });
    const mixed = sphereMerged + joint + pricesBlocked;
    assert.deepEqual(said(merged(sphere), merged(prices), false, `${sphereMerged}. ${pricesMerged}`), [`note: ${pricesMerged}`]);
    assert.deepEqual(said(merged(sphere), blocked(), false, mixed), [`note: ${pricesBlocked.charAt(0).toUpperCase()}${pricesBlocked.slice(1)}`]);
    assert.deepEqual(said(merged(sphere), blocked(), true, mixed), []);
    // That it is merged is still news when the person only heard that it is finished.
    assert.deepEqual(said(job(sphere), blocked(), true, mixed), [`note: ${AGAIN} ${sphereMerged}.`]);
  }
});

test('a job the voice only counted is still news when the agent names it', (t) => {
  const jobs = ['Search', 'Export', 'Themes', 'Backups'].map((title) => job(title));
  assert.deepEqual(afterReturn(t, jobs, 'Search is finished. Backups is finished.', 'before').said, ['note: Backups is finished.']);
});

test('an outcome is read in every language of the app, and not when it is denied', (t) => {
  const samples: ReadonlyArray<readonly [title: string, done: string, not: string]> = [
    ['Floating sphere', 'The floating sphere is finished.', 'The floating sphere will be finished tomorrow.'],
    ['Sphère flottante', 'La sphère flottante est terminée.', 'La sphère flottante n’est pas terminée.'],
    ['Schwebende Kugel', 'Die schwebende Kugel ist fertig.', 'Die schwebende Kugel ist noch nicht fertig.'],
    ['Esfera flotante', 'La esfera flotante está terminada.', 'La esfera flotante todavía no está terminada.'],
    ['Sfera fluttuante', 'La sfera fluttuante è pronta.', 'La sfera fluttuante non è pronta.'],
    ['Esfera flutuante', 'A esfera flutuante está concluída.', 'A esfera flutuante ainda não está concluída.'],
    ['Zwevende bol', 'De zwevende bol is klaar.', 'De zwevende bol is nog niet klaar.'],
    ['Pływająca kula', 'Pływająca kula jest gotowa.', 'Pływająca kula nie jest gotowa.'],
    ['価格表の更新', '価格表の更新が完了しました。', '価格表の更新はまだ完了していません。'],
    ['가격표 만들기', '가격표 만들기가 완료되었습니다.', '가격표 만들기가 아직 완료되지 않았습니다.'],
    ['更新价格表', '更新价格表已经完成了。', '更新价格表还没有完成。'],
  ];
  for (const [title, done, not] of samples) {
    const told = (text: string) => readReport(text, new Map([['a', title]])).flatMap(({ statements }) => statements)
      .filter((one) => one.jobs.includes('a')).map((one) => one.told);
    assert.deepEqual(told(done), ['done'], done);
    assert.deepEqual(told(not), [null], not);
    assert.deepEqual(afterReturn(t, [job(title)], done, 'after').left, [], done);
    assert.deepEqual(afterReturn(t, [job(title)], not, 'after').left, [title], not);
    assert.deepEqual(afterReturn(t, [job(title)], done, 'before').said, [], `already announced: ${done}`);
    assert.deepEqual(afterReturn(t, [job(title)], not, 'before').said, [`note: ${AGAIN} ${not}`], not);
  }
});

test('asked to stop, neither the voice nor a return tells a job until the call ends', async (t) => {
  const { calls, said, start, titles } = rig(t);
  const m = mission();
  const id = start('ada', m.conversation);
  const waiting = job('Floating sphere');
  calls.jobSettled(waiting);
  calls.muteNews('ada', id);
  const late = job('New price list');
  calls.jobSettled(late);
  assert.deepEqual(titles('ada', id), []);
  assert.equal((await calls.poll('ada', id, 1)).events.length, 0);
  m.asked(returnOf(late));
  m.turn('The new price list is ready, and there is a lot to say about it.');
  calls.turnEnded('m1');
  assert.deepEqual(said, []);
  // What the person asks for or types is still told.
  m.asked('typed');
  m.turn('Typed answer.');
  calls.turnEnded('m1');
  assert.deepEqual(said, ['note: Typed answer.']);

  calls.stop('ada', id);
  const next = start('ada', m.conversation);
  calls.jobSettled(job('Next call'));
  assert.deepEqual(titles('ada', next), ['Next call']);
});

test('a title and a summary lose what nobody wants read aloud, and are bounded', () => {
  for (const [written, said] of [
    ['fix(app): Sidebar jumps on reload', 'Sidebar jumps on reload'],
    ['Rework app/src/lib/voice/call.ts for iOS', 'Rework for iOS'],
    ['Works on Win/Mac/Linux', 'Works on Win/Mac/Linux'],
    ['Port the API to Node.js', 'Port the API to Node.js'],
    ['Land 318c91730 on feat/voice-news', 'Land on'],
    ['Close TODO #41 — price list', 'Close — price list'],
    ['318c91730', null],
    ['Plan the work – #3', null],
    [null, null],
  ] as const) assert.equal(spokenTitle(written), said, String(written));
  assert.ok(spokenTitle('word '.repeat(100))!.length <= 121);
  assert.equal(spokenSummary('Merged as 318c91730. The sphere follows you. And more.'), 'The sphere follows you.');
  assert.equal(spokenSummary('Merged as 318c91730.'), null);
  assert.ok(spokenSummary('word '.repeat(200))!.length <= 241);
});

test('a job is recognised in the words of an agent, whatever the language', () => {
  for (const [text, title] of [
    ['The sphere now floats over every page.', 'Floating sphere'],
    ['Les factures sont exportées.', 'Export des factures'], // french-ok: a spoken sample
    ['結論から言うと、価格表の更新が終わりました。', '価格表の更新'],
    ['가격표를 새로 만들었습니다.', '가격표 만들기'],
  ] as const) assert.ok(names(text, title), text);
  for (const [text, title] of [
    ['The build is green.', 'Floating sphere'],
    ['날씨가 좋습니다.', '가격표 만들기'],
  ] as const) assert.ok(!names(text, title), text);
});

/** A call about a real mission, fed by the real chain. */
function fromTheChain(t: TestContext) {
  const { calls, start } = rig(t);
  const stops = [startTaskChain(), startJobEvents()];
  const listen = (ev: BusEvent) => { if (ev.kind === 'job_settled') calls.jobSettled(ev); };
  bus.on('event', listen);
  t.after(() => { bus.off('event', listen); for (const stop of stops) stop(); });
  upsertAgent({
    name: 'news.worker', system_prompt: 'Test agent.',
    config: { cwd: process.env.TIMON_HOME, backend: 'claude', skills: [], mcp_servers: [], memory_scope: 'NONE' },
  });
  const missionId = randomUUID();
  dbApi.createMission(missionId, 'news.worker', 'Plan the work.');
  return { calls, missionId, id: start('ada', { missionId, ownerId: 'ada', events: () => dbApi.listEvents(missionId) }) };
}

test('a job already told to wait for a person is not told again when their step opens', async (t) => {
  const { calls, missionId, id } = fromTheChain(t);
  const code = randomUUID();
  dbApi.createTask(code, 'New price list', 'news.worker', { type: 'code', creatorMissionId: missionId });
  bus.publish({ kind: 'approval_pending', approvalId: 'a1', taskId: code, rootId: code, stepId: 'ok', missionId: null });
  await settle();
  assert.deepEqual(calls.takeNews('ada', id, AGAIN), [{ title: 'New price list', outcome: 'needs_person', merged: false, summary: null }]);
  const step = randomUUID();
  dbApi.createTask(step, 'check: new price list', 'news.worker', { type: 'chore', deps: [code], parentTaskId: code });
  dbApi.createHumanStep({
    id: randomUUID(), root_task_id: code, task_id: step, step_id: 'check', iteration: 1, assignee_user_id: null,
    opened_at: Date.now(), deadline_at: null,
  });
  bus.publish({ kind: 'task_created', taskId: step });
  await settle();
  assert.deepEqual(calls.takeNews('ada', id, AGAIN), []);
  assert.equal(calls.poll('ada', id, 0).events.length, 1, 'the page was told once');
});

test('from the real chain to the voice: one news for the three steps of a job, and no turn opened', async (t) => {
  const { calls, missionId, id } = fromTheChain(t);
  const plan = (title: string, type: 'code' | 'review' | 'merge', deps: string[] = []) => {
    const task = randomUUID();
    dbApi.createTask(task, title, 'news.worker', { type, creatorMissionId: missionId, deps, ...(type === 'code' ? { pipeline: 'full' as const } : {}) });
    return task;
  };
  const close = async (task: string, comment: string, sha?: string) => {
    const work = randomUUID();
    dbApi.createMission(work, 'news.worker', 'work', { channel: 'dispatcher' });
    dbApi.assignTaskMission(task, work);
    if (sha) dbApi.setTaskMergedSha(task, sha);
    dbApi.updateTaskStatus(task, 'DONE', { doneComment: comment });
    await settle();
  };
  const code = plan('Floating sphere', 'code');
  const review = plan('review: floating sphere', 'review', [code]);
  const merge = plan('merge: floating sphere', 'merge', [review]);
  await close(code, 'done');
  await close(review, '{"verdict":"pass"}');
  assert.deepEqual(calls.takeNews('ada', id, AGAIN), []);
  await close(merge, 'merged', 'a'.repeat(40));
  assert.deepEqual(calls.takeNews('ada', id, AGAIN), [{ title: 'Floating sphere', outcome: 'done', merged: true, summary: null }]);
  assert.equal(dbApi.listEvents(missionId).length, 0, 'nothing was written to the agent');
  assert.equal(spawned, 0);
});
