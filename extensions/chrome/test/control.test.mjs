import { test } from 'node:test';
import assert from 'node:assert/strict';
import { badgeText, newCards, formatElapsed, groupTasks, questionAnswered, formComplete, buildAnswers, notificationOf } from '../src/control.js';
import { getControl, getPending, answerCard, streamControl, ApiError } from '../src/api.js';

const conn = { baseUrl: 'http://127.0.0.1:3000', token: 't'.repeat(20) };
const withFetch = async (impl, fn) => {
  const real = globalThis.fetch;
  globalThis.fetch = impl;
  try { return await fn(); } finally { globalThis.fetch = real; }
};

test('the badge shows the count, nothing at zero, 99+ past two digits', () => {
  assert.equal(badgeText(0), '');
  assert.equal(badgeText(-1), '');
  assert.equal(badgeText(Number.NaN), '');
  assert.equal(badgeText(3), '3');
  assert.equal(badgeText(100), '99+');
});

test('only a card the panel has not seen is new', () => {
  assert.deepEqual(newCards(['a', 'b'], [{ id: 'a' }, { id: 'c' }]).map((c) => c.id), ['c']);
  assert.deepEqual(newCards([], []), []);
});

test('durations read as minutes, then hours', () => {
  const now = 10_000_000;
  assert.equal(formatElapsed(now - 20_000, now), '<1 min');
  assert.equal(formatElapsed(now - 4 * 60_000, now), '4 min');
  assert.equal(formatElapsed(now - 65 * 60_000, now), '1 h 05');
  assert.equal(formatElapsed(undefined, now), '');
  assert.equal(formatElapsed(now + 5_000, now), '<1 min');
});

test('tasks gather by project, the ones of no project last, blocked first', () => {
  const groups = groupTasks([
    { id: '1', project: 'zeta', status: 'IN_PROGRESS', updated_at: 5 },
    { id: '2', project: null, status: 'BLOCKED', updated_at: 1 },
    { id: '3', project: 'alpha', status: 'IN_PROGRESS', updated_at: 1 },
    { id: '4', project: 'alpha', status: 'BLOCKED', updated_at: 0 },
  ]);
  assert.deepEqual(groups.map((g) => g.project), ['alpha', 'zeta', null]);
  assert.deepEqual(groups[0].tasks.map((t) => t.id), ['4', '3']);
});

const questions = [
  { question: 'Branch?', multi: false, options: [{ label: 'main' }, { label: 'dev' }] },
  { question: 'Checks?', multi: true, options: [{ label: 'lint' }, { label: 'unit' }] },
  { question: 'Why?', multi: false, options: [] },
];

test('a form is complete when each question has a pick or text', () => {
  assert.equal(formComplete(questions, {}, {}), false);
  assert.equal(formComplete(questions, { 'Branch?': ['dev'], 'Checks?': ['lint'] }, { 'Why?': 'x' }), true);
  assert.equal(formComplete(questions, { 'Branch?': ['dev'], 'Checks?': [] }, { 'Why?': 'x', 'Checks?': 'none' }), true);
  assert.equal(questionAnswered(questions[2], {}, { 'Why?': '   ' }), false, 'an open question needs text');
});

test('answers are built as the daemon expects them, text beside the pick when both', () => {
  assert.deepEqual(buildAnswers(questions, { 'Branch?': ['dev'], 'Checks?': ['lint', 'unit'] }, { 'Why?': ' because ' }),
    { 'Branch?': 'dev', 'Checks?': ['lint', 'unit'], 'Why?': 'because' });
  assert.deepEqual(buildAnswers(questions, { 'Branch?': ['main'], 'Checks?': [] }, { 'Branch?': 'careful', 'Checks?': 'none' }),
    { 'Branch?': { choice: 'main', text: 'careful' }, 'Checks?': { text: 'none' }, 'Why?': '' });
  // A label the card never offered is dropped, not sent.
  assert.deepEqual(buildAnswers([questions[0]], { 'Branch?': ['prod'] }, {}), { 'Branch?': '' });
});

test('a notification says who asks and what', () => {
  const tr = (key, ...subs) => `${key}:${subs.join(',')}`;
  assert.deepEqual(notificationOf({ kind: 'question', agent: 'ada', questions: [{ question: 'Which branch?' }] }, tr), { title: 'notifyQuestion:ada', message: 'Which branch?' });
  assert.deepEqual(notificationOf({ kind: 'permission', agent: 'ada', tool_name: 'Bash', detail: 'ls' }, tr), { title: 'notifyPermission:ada', message: 'ls' });
  assert.equal(notificationOf({ kind: 'command', agent: 'ada', detail: 'x'.repeat(500) }, tr).message.length, 200);
});

test('the control reads and the answer post use the bearer token on the extension routes', async () => {
  const seen = [];
  const reply = (url) => new Response(url.endsWith('/control') ? '{"missions":[{"id":"m"}],"tasks":"junk"}' : url.endsWith('/pending') ? '{"cards":[{"id":"c"}]}' : '{"ok":true}');
  await withFetch(async (url, init) => { seen.push({ url, init }); return reply(url); }, async () => {
    assert.deepEqual(await getControl(conn), { missions: [{ id: 'm' }], tasks: [], notifications: [] });
    assert.deepEqual(await getPending(conn), [{ id: 'c' }]);
    await answerCard(conn, 'a/b', { decision: 'allow', answers: { q: 'x' } });
  });
  assert.deepEqual(seen.map((s) => s.url), [
    'http://127.0.0.1:3000/api/chrome-extension/control',
    'http://127.0.0.1:3000/api/chrome-extension/pending',
    'http://127.0.0.1:3000/api/chrome-extension/pending/a%2Fb/answer',
  ]);
  for (const s of seen) assert.equal(s.init.headers.authorization, `Bearer ${conn.token}`);
  assert.equal(seen[2].init.method, 'POST');
  assert.deepEqual(JSON.parse(seen[2].init.body), { decision: 'allow', answers: { q: 'x' } });
});

test('an answer to a card that is gone keeps the daemon code', async () => {
  const gone = async () => new Response(JSON.stringify({ error: 'card_gone' }), { status: 404 });
  await withFetch(gone, async () => {
    await assert.rejects(answerCard(conn, 'x', { decision: 'deny' }), (err) => err instanceof ApiError && err.code === 'card_gone');
  });
});

test('the hint stream calls back on "changed" only', async () => {
  let n = 0;
  const body = 'event: ready\ndata: {}\n\n: ping\n\nevent: changed\ndata: {}\n\nevent: changed\ndata: {}\n\n';
  await withFetch(async () => new Response(body), () => streamControl(conn, { onChanged: () => { n += 1; }, signal: new AbortController().signal }));
  assert.equal(n, 2);
});
