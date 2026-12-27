/**
 * A form of the agent answered during a call: read one question at a time,
 * ticked in the very form the chat shows, sent once after a spoken yes. A card
 * that asks for a go-ahead is announced and nothing said ever answers it.
 */
import assert from 'node:assert/strict';
import { afterEach, test, type TestContext } from 'node:test';
import { changeQuestionForm, openQuestionForm, questionForm, resetQuestionFormsForTest, settleQuestionForm } from '../question-forms';
import { callRig, puppet, WHO } from './call-session.fixture';

afterEach(() => resetQuestionFormsForTest());

const ROAD = { question: 'Which road?', header: 'Road', options: [{ label: 'Left (Recommended)' }, { label: 'Right' }] };
const SYSTEMS = { question: 'Which systems?', header: 'Systems', multiSelect: true, options: [{ label: 'Linux' }, { label: 'macOS' }, { label: 'Windows' }] };
const NAME = { question: 'Which name?', header: 'Name' };
const DAY = { question: 'Which day?', header: 'Day', options: [{ label: 'Monday' }, { label: 'Friday' }] };

type Card = { id: string; mission_id: string; tool_name: string; created_at: number; input: unknown; form_message?: string };
let clock = 0;
const form = (id: string, questions: unknown[], message?: string): Card => ({
  id, mission_id: 'm1', tool_name: 'ask_user', created_at: clock += 1, input: { questions }, ...(message ? { form_message: message } : {}),
});

/** A call whose daemon lists the cards of the test, and forgets one once it is answered. */
async function call(t: TestContext, cards: Card[] = [], verbatim = true) {
  const voice = puppet({ capabilities: { bargeIn: true, verbatim } });
  const state = { cards, resolve: () => Response.json({ ok: true }) };
  const page = await callRig(t, voice.engine, {
    answer: ({ url, method }) => {
      if (url.startsWith('/api/ui/permissions?')) return Response.json({ pending: state.cards });
      const id = /permissions\/([^/]+)\/resolve$/.exec(url)?.[1];
      if (!id || method !== 'POST') return undefined;
      const response = state.resolve();
      if (response.ok) state.cards = state.cards.filter((card) => card.id !== id);
      return response;
    },
  });
  let seq = 0;
  let asked = 0;
  const said = () => voice.state.said.map((one) => one.text);
  return {
    voice, page, state, said,
    last: () => said().at(-1) ?? '',
    live: () => page.live(),
    /** The daemon says what the agent waits on changed. */
    changed: async (screen = false) => {
      const before = page.sent.length;
      await page.poll({ events: [{ seq: seq += 1, type: 'cards', screen }], ended: null });
      await page.until(() => page.sent.slice(before).some((one) => one.url.startsWith('/api/ui/permissions?')), 'the cards read');
      await page.wait(5);
    },
    /** The person speaks and the engine passes it on. Returns what the voice answers. */
    answers: async (text: string) => {
      const before = said().length;
      voice.heard(text);
      voice.tell({ type: 'request', requestId: `r${asked += 1}`, text });
      await page.wait(15);
      return said().slice(before).join(' | ');
    },
    resolved: () => page.sent.filter((one) => one.url.endsWith('/resolve')).map((one) => one.body),
    messages: () => page.posted('/send').map((body) => body.input),
  };
}

test('one choice: the form is read, ticked, read back, and sent after a yes', async (t) => {
  const { live, changed, state, answers, last, resolved, messages, page } = await call(t);
  await live();
  state.cards = [form('f1', [ROAD], '**Two roads** lead there. I can take either.')];
  await changed();
  assert.equal(last(), 'I have a question for you. Two roads lead there. Which road? The choices are: 1, Left, recommended; 2, Right.');
  assert.equal(await answers('the second one'), 'Right. Your answer: Right. Shall I send it?');
  assert.equal(questionForm('f1')!.picks['Which road?'], 'Right', 'ticked in the form on screen');
  assert.deepEqual(resolved(), []);
  assert.equal(await answers('Yes, send it.'), 'Sent.');
  assert.deepEqual(resolved(), [{ behavior: 'allow', origin: 'ui_form_submit', updatedInput: { answers: { 'Which road?': 'Right' } } }]);
  assert.deepEqual(messages(), [], 'the agent gets the form, not the words');
  await page.until(() => page.posted('/voice-transcript').length >= 2, 'the words kept in the conversation');
  assert.ok(page.reloaded().includes('user: the second one'));
});

test('four questions in a row, of every kind, with a correction before they leave', async (t) => {
  const { live, answers, last, resolved } = await call(t, [form('f4', [ROAD, SYSTEMS, NAME, DAY])]);
  await live();
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.match(last(), /^I have 4 questions for you\. Question 1 of 4\. Which road\?/, 'a form already open when the call starts');
  assert.match(await answers('Left'), /^Left\. Question 2 of 4\. Which systems\? .*You can pick more than one\.$/);
  assert.equal(questionForm('f4')!.tab, 1, 'the form on screen follows');
  assert.equal(await answers('the first and the third'), 'Linux, Windows. Question 3 of 4. Which name? Answer in your own words.');
  assert.match(await answers('Indigo'), /^Indigo\. Question 4 of 4/);
  assert.equal(await answers('My answer is any day but Monday'),
    'My answer is any day but Monday. Your answers: Road: Left; Systems: Linux, Windows; Name: Indigo; Day: My answer is any day but Monday. Shall I send them?');
  assert.match(await answers('Change the second one'), /^Question 2 of 4\./);
  assert.match(await answers('only macOS'), /^macOS\. Your answers: Road: Left; Systems: macOS; Name: Indigo; /);
  assert.equal(await answers('no'), 'Which question do you want to change?');
  assert.match(await answers('the day'), /^Question 4 of 4/);
  assert.match(await answers('Friday'), /Day: Friday\. Shall I send them\?$/);
  assert.match(await answers('repeat'), /^Your answers: Road: Left/);
  assert.deepEqual(resolved(), []);
  await answers('yes');
  assert.deepEqual(resolved().map((body) => body.updatedInput), [{
    answers: { 'Which road?': 'Left (Recommended)', 'Which systems?': ['macOS'], 'Which name?': 'Indigo', 'Which day?': 'Friday' },
  }]);
});

for (const doubt of ['the first or the second', 'not the first', 'the third one', 'Indigo tunnels']) {
  test(`"${doubt}" is no clear answer: said once, it is a message, and the form is left to it`, async (t) => {
    const { live, answers, messages, resolved, page, last, voice, said } = await call(t, [form('f1', [ROAD])]);
    await live();
    await page.wait(20);
    voice.spoke(last());
    const read = said().length;
    await answers(doubt);
    assert.deepEqual(messages(), [`${doubt}\n`]);
    assert.match(String(page.posted('/send')[0]!.voiceContext), /Which road\?/, 'the agent knows what it was said to');
    assert.equal(said().length, read, 'the question is not asked again');
    assert.equal(questionForm('f1')!.picks['Which road?'], '', 'nothing ticked');
    // The daemon sets the form aside for the message: nothing said later is an answer to it.
    await answers('the second one');
    assert.deepEqual(messages(), [`${doubt}\n`, 'the second one\n']);
    assert.equal(questionForm('f1')!.picks['Which road?'], '');
    assert.deepEqual(resolved(), []);
  });
}

test('"I tried all three" is read back, and leaves only after a yes', async (t) => {
  const { live, answers, messages, resolved, page } = await call(t, [form('f1', [SYSTEMS])]);
  await live();
  await page.wait(20);
  assert.equal(await answers('And I tried all three'), 'Linux, macOS, Windows. Your answer: Linux, macOS, Windows. Shall I send it?');
  assert.deepEqual(resolved(), []);
  await answers('yes');
  assert.deepEqual(resolved().map((body) => body.updatedInput), [{ answers: { 'Which systems?': ['Linux', 'macOS', 'Windows'] } }]);
  assert.deepEqual(messages(), []);
});

test('two questions, then "I tick all three": both answers are in the form', async (t) => {
  const { live, answers, messages, resolved, page } = await call(t, [form('f1', [ROAD, SYSTEMS])]);
  // The one of this test's page: it goes with it.
  Object.defineProperty(navigator, 'languages', { configurable: true, value: ['fr-FR'] });
  await live();
  await page.wait(20);
  await answers('la deuxième'); // french-ok: a spoken answer
  assert.equal(await answers('Moi, je coche les trois'), 'Linux, macOS, Windows. Your answers: Road: Right; Systems: Linux, macOS, Windows. Shall I send them?'); // french-ok: a spoken answer
  await answers('oui');
  assert.deepEqual(resolved().map((body) => body.updatedInput), [{ answers: { 'Which road?': 'Right', 'Which systems?': ['Linux', 'macOS', 'Windows'] } }]);
  assert.deepEqual(messages(), []);
});

test('a form left halfway: the message carries the answers already given, by question', async (t) => {
  const { live, answers, messages, resolved, page } = await call(t, [form('f1', [ROAD, SYSTEMS, NAME, DAY])]);
  await live();
  await page.wait(20);
  await answers('the second one');
  await answers('the first two');
  await answers('Indigo');
  await answers('go back');
  await answers('What would you call it in my place?');
  assert.deepEqual(messages(), ['What would you call it in my place?\n\nAnswers I had already given, not confirmed: Road: Right; Systems: Linux, macOS\n'],
    'without the one being changed, nor the one never answered');
  await answers('and look at the failing tests after that');
  assert.equal(messages()[1], 'and look at the failing tests after that\n', 'said once');
  assert.deepEqual(resolved(), []);
});

test('answers read back: only a clean yes sends them, a doubtful one is a message', async (t) => {
  const { live, answers, messages, resolved, page } = await call(t, [form('f1', [ROAD])]);
  await live();
  await page.wait(20);
  await answers('left');
  assert.match(await answers('next'), /^Your answer: Left\. Shall I send it\?$/, 'nothing comes next: read back again');
  await answers('yes but later');
  const doubtful = 'yes but later\n\nAnswers I had already given, not confirmed: Road: Left\n';
  assert.deepEqual(messages(), [doubtful]);
  await answers('yes');
  assert.deepEqual(messages(), [doubtful, 'yes\n']);
  assert.deepEqual(resolved(), []);
});

test('two things said in a row past a form: the one refused during the turn goes once it ends, in order', async (t) => {
  const voice = puppet();
  const taken: string[] = [];
  let turn = false;
  const page = await callRig(t, voice.engine, {
    answer: ({ url, body }) => {
      if (url.startsWith('/api/ui/permissions?')) return Response.json({ pending: taken.length ? [] : [form('f1', [ROAD])] });
      if (!url.endsWith('/send')) return undefined;
      // One process per turn: the form's result carries the first, nothing else gets in before the end.
      if (turn) return Response.json({ error: 'busy', code: 'turn_in_progress' }, { status: 409 });
      turn = true;
      taken.push(String(body.input));
      return Response.json({ ok: true });
    },
  });
  await page.live();
  await page.until(() => voice.state.said.length === 1, 'the question');
  for (const [i, text] of ['the first or the second', 'and run the lint'].entries()) {
    voice.heard(text);
    voice.tell({ type: 'request', requestId: `r${i}`, text });
  }
  await page.until(() => page.posted('/send').length === 2, 'the refusal of the second');
  assert.deepEqual(taken, ['the first or the second\n']);
  turn = false;
  await page.until(() => taken.length === 2, 'the second, tried again');
  await page.wait(20);
  assert.deepEqual(taken, ['the first or the second\n', 'and run the lint\n']);
});

test('something else goes through at once, and the form is no longer answered aloud', async (t) => {
  const { live, answers, messages, resolved, page } = await call(t, [form('f1', [ROAD])]);
  await live();
  await page.wait(20);
  await answers('Forget all that and look at the failing tests');
  await answers('the second one');
  assert.deepEqual(messages(), ['Forget all that and look at the failing tests\n', 'the second one\n']);
  assert.deepEqual(resolved(), []);
  assert.equal(questionForm('f1')!.picks['Which road?'], '');
});

test('skip and cancel', async (t) => {
  const { live, answers, state, changed, resolved, page } = await call(t, [form('f1', [ROAD, NAME])]);
  await live();
  await page.wait(20);
  assert.match(await answers('skip this one'), /^Skipped\. Question 2 of 2/);
  await answers('Indigo');
  await answers('send it');
  assert.deepEqual(resolved()[0]!.updatedInput, { answers: { 'Which road?': { text: '(Skipped, no answer)' }, 'Which name?': 'Indigo' } });
  state.cards = [form('f2', [ROAD])];
  await changed();
  assert.equal(await answers('cancel'), 'I closed the form without an answer.');
  assert.equal(resolved()[1]!.origin, 'ui_form_cancel');
});

test('voice and mouse on the same form: each continues the other, and it leaves once', async (t) => {
  const { live, answers, last, resolved, page, said } = await call(t, [form('f1', [ROAD, NAME, DAY])]);
  await live();
  await page.wait(20);
  // The first by hand, and on to the next.
  changeQuestionForm('f1', () => ({ picks: { 'Which road?': 'Right' } }));
  changeQuestionForm('f1', () => ({ tab: 1 }));
  await page.until(() => /^Question 2 of 3/.test(last()), 'the question on screen read');
  assert.match(await answers('Indigo'), /^Indigo\. Question 3 of 3/);
  assert.match(await answers('Monday'), /Road: Right; Name: Indigo; Day: Monday/);
  // Changed by hand after it was read back: the yes was to something else.
  changeQuestionForm('f1', (now) => ({ picks: { ...now.picks, 'Which day?': 'Friday' } }));
  assert.match(await answers('yes'), /Day: Friday\. Shall I send them\?$/);
  assert.equal(resolved().length, 0);
  // Both at the same moment.
  const click = settleQuestionForm('f1', 'submit');
  const before = said().length;
  await answers('yes');
  await click;
  assert.equal(resolved().length, 1);
  assert.ok(!said().slice(before).some((text) => /Shall I send/.test(text)));
});

test('a form begun by hand goes on from there; one answered on screen moves the call to the next', async (t) => {
  const cards = [form('f1', [ROAD, NAME]), form('f2', [DAY])];
  openQuestionForm({ id: 'f1', missionId: 'm1', questions: [ROAD, NAME] });
  const { live, last, page, state, changed } = await call(t, cards);
  changeQuestionForm('f1', () => ({ picks: { 'Which road?': 'Right' } }));
  await live();
  await page.wait(20);
  assert.match(last(), /Question 2 of 2\. Which name\?/);
  state.cards = cards.slice(1);
  await changed();
  assert.match(last(), /^I have a question for you\. Which day\?/);
  assert.equal(questionForm('f1')!.status, 'closed');
});

test('answers that did not leave: said, and a yes tries again', async (t) => {
  const { live, answers, state, page, resolved } = await call(t, [form('f1', [ROAD])]);
  await live();
  await page.wait(20);
  await answers('left');
  state.resolve = () => Response.json({ error: 'down' }, { status: 503 });
  assert.equal(await answers('yes'), 'Your answers did not go through. Say yes to try again.');
  state.resolve = () => Response.json({ ok: true });
  assert.equal(await answers('yes'), 'Sent.');
  assert.equal(resolved().length, 2);
});

test('a go-ahead is announced and never given by voice, whatever card asks for it', async (t) => {
  const permission: Card = { id: 'p1', mission_id: 'm1', tool_name: 'Bash', created_at: 1, input: { command: 'git push' } };
  const push = form('f1', [{ question: 'The branch is ready.', options: [{ label: 'Push it' }, { label: 'Wait' }] }]);
  const plan: Card = { ...form('f2', []), input: { form: { chantier: 'Move the house' } } };
  const { live, answers, said, messages, resolved, state, changed, page } = await call(t, [permission]);
  await live();
  await page.wait(20);
  const announced = 'I need your decision on the screen. It cannot be given by voice.';
  assert.deepEqual(said(), [announced]);
  for (const yes of ['yes', 'allow it', 'the first one']) await answers(yes);
  assert.deepEqual(messages(), ['yes\n', 'allow it\n', 'the first one\n'], 'ordinary messages');
  assert.match(said().at(-1)!, /waiting for your decision on the screen, and will read your message after that/, 'said as it is');
  for (const card of [push, plan]) {
    state.cards = [card];
    await changed();
    assert.equal(said().at(-1), announced);
    await answers('yes');
  }
  // A terminal command or a secret is in no list: the daemon says one appeared.
  state.cards = [];
  await changed(true);
  assert.equal(said().at(-1), announced);
  assert.deepEqual(resolved(), []);
  assert.equal(questionForm('f1'), null);
});

const YES_NO = [{ label: 'Yes' }, { label: 'No' }];
for (const [where, questions, message, said] of [
  ['the question', [{ question: 'Shall I push the branch to GitHub?', options: YES_NO }], '', ['Yes', 'yes', 'Yes, push it.']],
  ['a question in French', [{ question: 'Je pousse la branche sur le dépôt public ?', options: [{ label: 'Oui' }, { label: 'Non' }] }], '', ['Oui', 'yes']], // french-ok: a question of an agent
  ['a question without choices', [{ question: 'Shall I delete the production database?' }], '', ['yes', 'go ahead']],
  ['the description of a choice', [{ question: 'How do we finish?', options: [{ label: 'Option A', description: 'Push the branch to GitHub' }, { label: 'Option B' }] }], '', ['Option A', 'the first one', 'yes']],
  ['the message above it', [{ question: 'Shall I go on?', options: YES_NO }], 'The branch is ready. Next comes the push to GitHub.', ['Yes', 'yes']],
  ['a yes or no about anything at all', [{ question: 'Shall I repaint the wall?', options: [{ label: 'Yes (Recommended)' }, { label: 'No' }] }], '', ['yes', 'no', 'OK', 'oui', 'ja', 'はい', 'the first one']],
  ['choices named otherwise', [{ question: 'Do we start the tests?', options: [{ label: 'Go ahead' }, { label: 'Wait' }] }], '', ['Go ahead', 'wait', 'okay']],
  ['everyday words in French', [{ question: 'Je vide la base de données ?', options: [{ label: 'Oui' }, { label: 'Non' }] }], '', ['OK', 'd\'accord', 'vas-y', 'vide-la', 'non']], // french-ok: a question of an agent
  ['a choice among several', [{ question: 'How do we finish?', options: [{ label: 'Merge into main' }, { label: 'Open a pull request' }, { label: 'Keep the branch' }] }], '', ['the first one', 'merge into main', 'OK merge']],
  ['the question, answered with its own verb', [{ question: 'Shall I push the branch?', options: YES_NO }], '', ['OK', 'okay push', 'push', 'you can push it']],
] as const) {
  test(`a go-ahead hidden in ${where}: it waits on the screen, and a spoken yes gives it to nobody`, async (t) => {
    const { live, answers, said: spoken, last, messages, resolved, page } = await call(t, [form('f1', [...questions], message)]);
    await live();
    await page.wait(20);
    const announced = 'I need your decision on the screen. It cannot be given by voice.';
    assert.deepEqual(spoken(), [announced]);
    for (const yes of said) assert.equal(await answers(yes), announced, yes);
    assert.deepEqual(resolved(), []);
    // As a message it would set the form aside and reach the agent as the go-ahead itself.
    assert.deepEqual(messages(), []);
    assert.equal(questionForm('f1'), null);
    await answers('Look at the failing tests first');
    assert.deepEqual(messages(), ['Look at the failing tests first\n'], 'anything else still goes through');
    assert.equal(last(), announced);
  });
}

test('a form for the screen beside one read aloud: a spoken yes is nobody\'s, and sets neither aside', async (t) => {
  const push = form('f1', [{ question: 'Shall I push the branch?', options: YES_NO }]);
  const { live, answers, messages, resolved, page } = await call(t, [push, form('f2', [ROAD])]);
  await live();
  await page.wait(20);
  const again = 'I need your decision on the screen. It cannot be given by voice. Which road? The choices are: 1, Left, recommended; 2, Right.';
  for (const yes of ['yes', 'OK', 'push it', 'oui']) assert.equal(await answers(yes), again, yes);
  assert.deepEqual(messages(), []);
  assert.equal(questionForm('f2')!.picks['Which road?'], '');
  assert.match(await answers('the second one'), /^Right\. Your answer: Right\. Shall I send it\?$/, 'still answered aloud');
  assert.equal(await answers('okay'), 'I need your decision on the screen. It cannot be given by voice. Your answer: Right. Shall I send it?');
  await answers('yes');
  assert.deepEqual(resolved().map((body) => body.updatedInput), [{ answers: { 'Which road?': 'Right' } }], 'the yes to what was read back');
  assert.deepEqual(messages(), []);
});

test('a question without choices: a bare yes is for the screen, own words are an answer', async (t) => {
  const { live, answers, messages, resolved, page } = await call(t, [form('f1', [{ question: 'Shall I repaint it all?' }])]);
  await live();
  await page.wait(20);
  for (const yes of ['yes', 'OK']) assert.equal(await answers(yes), 'I need your decision on the screen. It cannot be given by voice.');
  assert.equal(await answers('only the kitchen'), 'only the kitchen. Your answer: only the kitchen. Shall I send it?');
  assert.deepEqual([messages(), resolved()], [[], []]);
});

test('news of a job waits until the form is done with', async (t) => {
  let waiting = [{ title: 'Search', outcome: 'done', merged: false, summary: null }];
  const voice = puppet();
  let cards = [form('f1', [ROAD])];
  const page = await callRig(t, voice.engine, {
    answer: ({ url, method }) => {
      if (url.startsWith('/api/ui/permissions?')) return Response.json({ pending: cards });
      if (method !== 'POST' || !url.endsWith('/news')) return undefined;
      const news = waiting;
      waiting = [];
      return Response.json({ news });
    },
  });
  await page.live();
  await page.until(() => voice.state.said.length === 1, 'the question');
  await page.poll({ events: [{ seq: 1, type: 'news' }], ended: null });
  await page.wait(6_000);
  assert.equal(voice.state.said.length, 1, 'nothing between the question and its answer');
  assert.equal(waiting.length, 1, 'still at the daemon');
  cards = [];
  await page.poll({ events: [{ seq: 2, type: 'cards', screen: false }], ended: null });
  await page.until(() => voice.state.said.at(-1)?.text === 'Search is finished.', 'the news');
});

test('an engine that keeps the answer to itself: the words heard tick the form, and its late request is dropped', async (t) => {
  const { live, voice, page, last, messages } = await call(t, [form('f1', [ROAD])]);
  await live();
  await page.wait(20);
  voice.heard('the second one');
  await page.until(() => questionForm('f1')!.picks['Which road?'] === 'Right', 'the tick');
  assert.match(last(), /Shall I send it\?$/);
  voice.tell({ type: 'request', requestId: 'late', text: 'the second one' });
  await page.wait(20);
  assert.match(last(), /Shall I send it\?$/);
  assert.deepEqual(messages(), []);
  // Small talk between the engine and the person is nobody's answer.
  voice.heard('hmm let me think');
  await page.wait(2_800);
  assert.match(last(), /Shall I send it\?$/);
});

test('an engine that words things its own way is told to read the form as written', async (t) => {
  const { live, page, last, state, changed } = await call(t, [form('f1', [ROAD])], false);
  await live();
  await page.wait(20);
  assert.match(last(), /^\(From the form on the user’s screen\. .*hand over whatever they answer.*\) I have a question for you\./);
  state.cards = [{ id: 'p1', mission_id: 'm1', tool_name: 'Bash', created_at: 9, input: {} }];
  await changed();
  assert.match(last(), /^\(From Timon\. Say it as written.*\) I need your decision/);
});

test('an agent that takes no message yet: the person hears what is true, once', async (t) => {
  let busy = true;
  const voice = puppet();
  const page = await callRig(t, voice.engine, {
    answer: ({ url }) => (url.endsWith('/send') && busy ? Response.json({ error: 'busy', code: 'turn_in_progress' }, { status: 409 }) : undefined),
  });
  await page.live(WHO);
  voice.heard('Run the tests');
  voice.tell({ type: 'request', requestId: 'r1', text: null });
  await page.until(() => page.posted('/send').length === 2, 'the second try');
  assert.deepEqual(voice.state.said.map((one) => one.text), ['I am in the middle of something. Your message goes through as soon as I can take one.']);
  busy = false;
  await page.until(() => page.told.at(-1)?.type === 'sent', 'the word of it');
});
