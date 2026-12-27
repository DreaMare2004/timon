// french-ok-file: sentences a person may say aloud, in every language of the app
/**
 * The jobs that settle during a call, as the page of the `call` package has them
 * said: in one sentence, at a silence, until the person asks for no more.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { asksForQuiet } from '../../../../plugins/call/src/client/quiet';
import { callRig, callSources, puppet, type Sent } from './call-session.fixture';

type News = { title: string | null; outcome: 'done' | 'blocked' | 'failed' | 'needs_decision' | 'needs_person'; merged: boolean; summary: string | null };
type Host = {
  busy(): boolean; answering(): boolean; take(): Promise<readonly News[]>; giveBack(): Promise<boolean>; mute(): void; say(text: string): void; muted(): void;
};
type Source = {
  newsSentence(news: readonly News[]): string;
  createCallNews(host: Host, now: () => number): {
    arrived(): void; heard(turnId: string, text: string): void; speaking(): void; settles(request: string): boolean; tick(): void;
  };
};
const source = async () => (await callSources())['client/news'] as unknown as Source;

const job = (title: string | null, over: Partial<News> = {}): News => ({ title, outcome: 'done', merged: false, summary: null, ...over });

/** The news of a call on a clock the test moves, ten ticks a second. */
async function rig() {
  const { createCallNews } = await source();
  let at = 0;
  const state = { busy: false, answering: false, waiting: [] as News[], takes: 0, mutes: 0, notices: 0, said: [] as string[] };
  const news = createCallNews({
    busy: () => state.busy,
    answering: () => state.answering,
    take: async () => { state.takes += 1; return state.waiting.splice(0); },
    giveBack: async () => false,
    mute: () => { state.mutes += 1; },
    say: (text) => { state.said.push(text); },
    muted: () => { state.notices += 1; },
  }, () => at);
  return {
    ...news, state,
    settles: (request: string) => news.settles(request),
    settled(...jobs: News[]) { state.waiting.push(...jobs); news.arrived(); },
    async pass(ms: number) {
      for (const end = at + ms; at < end;) { at += 100; news.tick(); await Promise.resolve(); await Promise.resolve(); }
    },
  };
}

test('one sentence for all of them, by outcome', async () => {
  const { newsSentence } = await source();
  for (const [news, said] of [
    [[job('The floating sphere', { merged: true })], 'The floating sphere is finished and merged.'],
    [[job('the price list', { summary: 'It has forty lines.' })], 'The price list is finished. It has forty lines.'],
    [[job('Search', { merged: true }), job('Export', { merged: true }), job('Themes', { merged: true })], 'Search, Export, and Themes are finished and merged.'],
    [[job('Search', { summary: 'Ten times faster.' }), job('Export', { outcome: 'blocked' })], 'Search is finished and Export is blocked.'],
    [['A', 'B', 'C', 'D', 'E'].map((title) => job(title)), 'A, B, C, and 2 other jobs are finished.'],
    [[job(null, { outcome: 'needs_person' })], 'A job from this conversation is waiting for you.'],
    [[job('Prices', { outcome: 'needs_decision' })], 'Prices needs a decision.'],
    [[job('Prices', { outcome: 'failed' })], 'Prices has failed.'],
  ] as const) assert.equal(newsSentence(news), said);
});

test('ends close together are gathered, once, at a silence', async () => {
  const call = await rig();
  await call.pass(5_000);
  call.settled(job('Search'));
  await call.pass(1_000);
  call.settled(job('Export'));
  await call.pass(1_500);
  call.settled(job('Themes'));
  assert.deepEqual(call.state.said, []);
  await call.pass(3_000);
  assert.deepEqual(call.state.said, ['Search, Export, and Themes are finished.']);
  assert.equal(call.state.takes, 1);
  await call.pass(30_000);
  assert.equal(call.state.said.length, 1);
});

test('jobs that keep settling are not waited for without end', async () => {
  const call = await rig();
  for (let i = 0; i < 10; i += 1) { call.settled(job(`Job ${i}`)); await call.pass(1_500); }
  assert.ok(call.state.said.length >= 1);
});

test('it speaks over nobody, and a breath is no silence', async () => {
  const call = await rig();
  call.settled(job('Search'));
  call.state.busy = true;
  await call.pass(60_000);
  call.state.busy = false;
  await call.pass(1_000);
  call.state.busy = true;
  await call.pass(5_000);
  assert.equal(call.state.takes, 0);
  call.state.busy = false;
  await call.pass(1_000);
  assert.deepEqual(call.state.said, []);
  await call.pass(1_000);
  assert.deepEqual(call.state.said, ['Search is finished.']);
});

test('words just given to the voice are left the time to start', async () => {
  const call = await rig();
  call.settled(job('Search'));
  await call.pass(1_900);
  call.speaking();
  await call.pass(4_000);
  assert.deepEqual(call.state.said, []);
  await call.pass(1_000);
  assert.equal(call.state.said.length, 1);
});

/** Someone starts to speak while the page takes the only news there is. */
async function interrupted(reached: boolean) {
  const { createCallNews } = await source();
  let at = 0;
  const state = { busy: false, answering: false, waiting: [job('Search')], takes: 0, said: [] as string[] };
  const news = createCallNews({
    busy: () => state.busy, answering: () => state.answering, mute() {}, muted() {}, say: (text) => { state.said.push(text); },
    take: async () => { state.takes += 1; state.busy = state.takes === 1; return state.waiting.splice(0); },
    giveBack: async () => { if (reached) state.waiting.push(job('Search')); return reached; },
  }, () => at);
  const pass = async (ms: number) => {
    for (const end = at + ms; at < end;) { at += 100; news.tick(); for (let i = 0; i < 4; i += 1) await Promise.resolve(); }
  };
  news.arrived();
  await pass(10_000);
  assert.deepEqual([state.takes, state.said], [1, []]);
  return { state, pass };
}

test('taken as someone starts to speak, it goes back to the daemon and is said at the next silence', async () => {
  const { state, pass } = await interrupted(true);
  assert.equal(state.waiting.length, 1);
  state.busy = false;
  await pass(5_000);
  assert.deepEqual(state.said, ['Search is finished.']);
});

test('given back, it is not said after an answer that told it', async () => {
  const { state, pass } = await interrupted(true);
  state.busy = false;
  state.answering = true;
  await pass(5_000);
  // The answer tells it: the daemon has nothing left.
  state.waiting = [];
  state.answering = false;
  await pass(10_000);
  assert.deepEqual(state.said, []);
});

test('a daemon that does not hear of it leaves it to the page: it is not lost', async () => {
  const { state, pass } = await interrupted(false);
  state.busy = false;
  await pass(3_000);
  assert.deepEqual(state.said, ['Search is finished.']);
});

test('an answer on its way may tell the news, but does not hold them for ever', async () => {
  const call = await rig();
  call.state.answering = true;
  call.settled(job('Search'));
  await call.pass(10_000);
  assert.equal(call.state.takes, 0);
  // It told it: the daemon has nothing left.
  call.state.waiting = [];
  call.state.answering = false;
  await call.pass(5_000);
  assert.deepEqual(call.state.said, []);

  call.state.answering = true;
  call.settled(job('Export'));
  await call.pass(25_000);
  assert.deepEqual(call.state.said, ['Export is finished.']);
});

test('"stop telling me" holds for the rest of the call, said in one turn or two', async () => {
  const call = await rig();
  call.settled(job('Search'));
  call.heard('t1', 'Stop telling');
  call.heard('t2', 'me when a job is finished.');
  await call.pass(2_000);
  assert.deepEqual([call.state.mutes, call.state.notices], [1, 1]);
  call.settled(job('Export'));
  await call.pass(20_000);
  assert.deepEqual(call.state.said, []);
  assert.equal(call.state.takes, 0);
  assert.equal(call.settles('Stop telling me.'), true);
  assert.equal(call.state.mutes, 1);
});

test('a request that is only that costs the agent nothing; any other is its own', async () => {
  const call = await rig();
  for (const text of ['What is finished?', 'Stop telling me to use tabs.', 'Run the tests.']) assert.equal(call.settles(text), false, text);
  assert.equal(call.state.mutes, 0);
  assert.equal(call.settles('Stop the announcements. And run the tests.'), false, 'the rest is for the agent');
  assert.deepEqual([call.state.mutes, call.state.notices], [1, 1]);
});

test('the request is understood in every language of the app', () => {
  const asking = [
    'Stop telling me.', 'Please stop telling me when jobs are done.', 'No more notifications, thanks.', 'Don’t tell me when it is finished.',
    'Arrête de me le dire.', 'Arrête de me prévenir.', 'Ne me préviens plus.', 'Plus de notifications.',
    'Hör auf, mir Bescheid zu geben.', 'Sag mir nicht mehr, was fertig ist.', 'Keine Meldungen mehr.',
    'Deja de avisarme.', 'No me avises más.', 'Smettila di avvisarmi.', 'Non avvisarmi più.',
    'Pare de me avisar.', 'Não me avise mais.', 'Stop met melden.', 'Vertel het me niet meer.', 'Geen meldingen meer.',
    'Przestań mnie informować.', 'Nie mów mi już.', 'もう知らせなくていいです。', '通知はもういらない。',
    '이제 알려주지 마.', '알림은 그만해.', '别再告诉我了。', '不用通知我。',
  ];
  assert.deepEqual(asking.filter((text) => !asksForQuiet(text).only), []);
  const other = [
    'What is finished?', 'Tell me when it is done.', 'Stop the build.', 'Stop telling me to use tabs.', 'Add notifications to the app.', 'Any news?',
    'Stop the updates on the server.', 'There are no more notifications in the app, fix it.', 'Stop announcing tasks in the sidebar.',
    'Je veux plus de notifications dans l’app.', 'Arrête de notifier les tâches terminées dans l’app.', 'エラーを報告しないでログに書いて。',
    'Qu’est-ce qui est terminé ?', 'Arrête le serveur.', 'Préviens-moi quand c’est fini.', 'Ajoute des notifications.',
    'Was ist fertig?', '¿Qué ha terminado?', 'Che cosa è finito?', 'O que terminou?', 'Wat is er klaar?', 'Co jest gotowe?',
    '何が終わりましたか？', '終わったら知らせて。', '무엇이 끝났어?', '끝나면 알려줘.', '什么完成了?', '完成后告诉我。',
  ];
  assert.deepEqual(other.filter((text) => asksForQuiet(text).asked), []);
});

/** A daemon that holds one job until it is taken. */
function daemon(...waiting: News[]) {
  return ({ method, url }: Sent) => (method === 'POST' && url.endsWith('/news') ? Response.json({ news: waiting.splice(0) }) : undefined);
}

test('in a call, the news reaches any engine as a note, and shows as words of the voice', async (t) => {
  const voice = puppet();
  const page = await callRig(t, voice.engine, { answer: daemon(job('The floating sphere', { merged: true })) });
  await page.live();
  await page.poll({ events: [{ seq: 1, type: 'news' }], ended: null });
  await page.until(() => voice.state.said.length > 0, 'the news');
  const [said] = voice.state.said;
  assert.deepEqual([said!.kind, said!.text], ['note', 'The floating sphere is finished and merged.']);
  assert.deepEqual(page.posted('/news'), [{ again: 'About what I already told you:' }]);
  page.step(() => voice.spoke('The floating sphere is finished and merged.'));
  assert.deepEqual(page.screen(), ['voice: The floating sphere is finished and merged.']);
  assert.equal(page.posted('/requests').length + page.posted('/send').length, 0, 'the agent was asked nothing');
});

test('in a call, "stop telling me" is agreed to without the agent; "what is finished?" goes to it', async (t) => {
  const voice = puppet();
  const page = await callRig(t, voice.engine, { answer: daemon(job('Search')) });
  await page.live();
  voice.heard('Stop telling me when jobs are finished.');
  voice.tell({ type: 'request', requestId: 'r1', text: null });
  await page.until(() => page.sent.some((one) => one.method === 'DELETE' && one.url.endsWith('/news')), 'the daemon is told');
  assert.deepEqual(voice.state.said.map(({ kind, text }) => [kind, text]), [['notice', 'OK, no more job news until the end of the call.']]);
  assert.equal(page.view()?.pendingRequests, 0);
  assert.equal(page.posted('/requests').length + page.posted('/send').length, 0);
  await page.poll({ events: [{ seq: 1, type: 'news' }], ended: null });

  voice.heard('What is finished?');
  voice.tell({ type: 'request', requestId: 'r2', text: null });
  await page.until(() => page.posted('/requests').length === 1, 'the request');
  assert.equal(page.posted('/requests')[0]!.text, 'What is finished?');
  assert.deepEqual(page.posted('/news'), []);
});
