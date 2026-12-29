/** One form, one state: whatever hand fills it, the answers leave once. */
import { afterEach, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  changeQuestionForm, closeQuestionForm, onQuestionForm, openQuestionForm, questionForm, reopenQuestionForm,
  resetQuestionFormsForTest, settleQuestionForm,
} from './question-forms';

const QUESTIONS = [
  { question: 'Which road?', options: [{ label: 'Left' }, { label: 'Right' }] },
  { question: 'Which name?' },
];
const open = (id = 'f1') => openQuestionForm({ id, missionId: 'm1', questions: QUESTIONS });
const fill = (id = 'f1') => changeQuestionForm(id, () => ({ picks: { 'Which road?': 'Left' }, custom: { 'Which name?': 'Indigo' } }));

const realFetch = globalThis.fetch;
let posts: Array<{ url: string; body: unknown }>;
let answer: () => Promise<Response>;
beforeEach(() => {
  posts = [];
  answer = async () => Response.json({ ok: true });
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    posts.push({ url, body: JSON.parse(String(init?.body)) });
    return answer();
  }) as typeof fetch;
});
afterEach(() => { globalThis.fetch = realFetch; resetQuestionFormsForTest(); });

test('nothing is ticked by default, and an unfinished form is not sent', async () => {
  assert.deepEqual(open().picks, { 'Which road?': '', 'Which name?': '' });
  assert.deepEqual(await settleQuestionForm('f1', 'submit'), { status: 'incomplete' });
  assert.equal(posts.length, 0);
  assert.equal(questionForm('f1')!.status, 'open');
});

test('two hands at the same moment send it once, and nothing changes it after', async () => {
  open();
  fill();
  const [first, second] = await Promise.all([settleQuestionForm('f1', 'submit'), settleQuestionForm('f1', 'submit')]);
  assert.equal(first.status, 'done');
  assert.equal(second.status, 'busy');
  assert.deepEqual(posts.map((post) => post.body), [{
    behavior: 'allow', origin: 'ui_form_submit', updatedInput: { answers: { 'Which road?': 'Left', 'Which name?': 'Indigo' } },
  }]);
  assert.equal(fill(), false);
  assert.equal((await settleQuestionForm('f1', 'cancel')).status, 'busy');
});

test('an answer that did not leave can be sent again; one the daemon no longer waits for cannot', async () => {
  open();
  fill();
  answer = async () => { throw new Error('offline'); };
  assert.deepEqual(await settleQuestionForm('f1', 'submit'), { status: 'failed', error: 'offline' });
  assert.equal(questionForm('f1')!.status, 'open');
  answer = async () => Response.json({ error: 'not_found' }, { status: 404 });
  assert.equal((await settleQuestionForm('f1', 'submit')).status, 'gone');
  assert.equal(questionForm('f1')!.status, 'closed');
});

test('a form set aside while its answer is on the way stays closed', async () => {
  open();
  fill();
  let release = () => {};
  answer = () => new Promise((resolve) => { release = () => resolve(Response.json({ error: 'busy' }, { status: 500 })); });
  const settling = settleQuestionForm('f1', 'submit');
  closeQuestionForm('f1');
  release();
  assert.equal((await settling).status, 'failed');
  assert.equal(questionForm('f1')!.status, 'closed');
});

test('an expired form takes a late answer, addressed through its mission', async () => {
  open();
  closeQuestionForm('f1');
  reopenQuestionForm('f1');
  fill();
  await settleQuestionForm('f1', 'submit');
  assert.equal((posts[0]!.body as { mission_id?: string }).mission_id, 'm1');
});

test('each change is told once, and the shown question stays within the form', () => {
  const told: string[] = [];
  const stop = onQuestionForm((id) => told.push(id));
  open();
  assert.deepEqual(told, []);
  changeQuestionForm('f1', () => ({ tab: 9 }));
  assert.equal(questionForm('f1')!.tab, 1);
  closeQuestionForm('f1');
  closeQuestionForm('f1');
  assert.deepEqual(told, ['f1', 'f1']);
  stop();
  assert.equal(changeQuestionForm('unknown', () => ({ tab: 0 })), false);
});
