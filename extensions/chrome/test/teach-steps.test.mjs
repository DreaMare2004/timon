import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addEvent, addWait, removeStep, renameStep, renameVariable, setVariable, summarize, toBody, variableName, STEPS_MAX } from '../src/teach/steps.js';

const el = (name, selector = `#${name}`) => ({ role: 'textbox', name, selector, tag: 'input' });
const replay = (events, now = 1000) => events.reduce((steps, e, i) => addEvent(steps, e, now + i * 100), []);

test('typing again in the same field replaces its step, keeping a name the person gave it', () => {
  let steps = replay([{ kind: 'type', target: el('Email'), value: 'a' }]);
  steps = renameStep(steps, steps[0].id, 'Enter my login');
  steps = addEvent(steps, { kind: 'type', target: el('Email'), value: 'me@example.com' }, 2000);
  assert.equal(steps.length, 1);
  assert.equal(steps[0].value, 'me@example.com');
  assert.equal(steps[0].label, 'Enter my login');
});

test('a page change caused by a click is not a step of its own; a later one is', () => {
  const steps = replay([{ kind: 'click', target: el('Go') }, { kind: 'navigate', url: 'https://a.example/next' }]);
  assert.deepEqual(steps.map((s) => s.kind), ['click']);
  const later = addEvent(steps, { kind: 'navigate', url: 'https://a.example/next' }, 1000 + 60_000);
  assert.deepEqual(later.map((s) => s.kind), ['click', 'navigate']);
  assert.equal(addEvent(later, { kind: 'navigate', url: 'https://a.example/next' }, 1000 + 60_001).length, 2, 'the same address twice is one');
});

test('scrolling the same way twice is one scroll', () => {
  const steps = replay([{ kind: 'scroll', direction: 'down' }, { kind: 'scroll', direction: 'down' }, { kind: 'scroll', direction: 'up' }]);
  assert.deepEqual(steps.map((s) => s.direction), ['down', 'up']);
});

test('what is not a step is dropped, and the list is bounded', () => {
  assert.deepEqual(replay([null, {}, { kind: 'dance' }, { kind: 'click' }, { kind: 'key', key: 3 }, { kind: 'scroll', direction: 'left' }, { kind: 'navigate', url: 4 }]), []);
  let steps = [];
  for (let i = 0; i < STEPS_MAX + 20; i++) steps = addEvent(steps, { kind: 'click', target: el(`b${i}`) }, i * 10_000);
  assert.equal(steps.length, STEPS_MAX);
  assert.equal(addWait(steps).length, STEPS_MAX);
});

test('a private field becomes a variable with no value, and cannot go back to a literal', () => {
  let steps = replay([{ kind: 'type', target: el('Password'), sensitive: true }]);
  assert.equal(steps[0].variable, 'password');
  assert.ok(!('value' in steps[0]));
  steps = setVariable(steps, steps[0].id, false);
  assert.equal(steps[0].variable, 'password');
  assert.equal(steps[0].sensitive, true);
});

test('a typed value can be turned into a variable and back; names stay valid and distinct', () => {
  let steps = replay([{ kind: 'type', target: el('Email'), value: 'me@example.com' }, { kind: 'type', target: el('Email 2', '#e2'), value: 'x' }]);
  const [a, b] = steps.map((s) => s.id);
  steps = setVariable(steps, a, true);
  assert.equal(steps[0].variable, 'email');
  steps = setVariable(steps, b, true);
  assert.equal(steps[1].variable, 'email_2');
  assert.equal(renameVariable(steps, b, 'email'), steps, 'a taken name is refused');
  assert.equal(renameVariable(steps, b, 'Bad Name'), steps, 'an invalid name is refused');
  assert.equal(renameVariable(steps, b, 'work_email')[1].variable, 'work_email');
  steps = setVariable(steps, a, false);
  assert.ok(!('variable' in steps[0]));
  assert.equal(steps[0].value, 'me@example.com');
  assert.equal(variableName('Numéro de carte'), 'numero_de_carte'); // french-ok: accents are what the test is about
  assert.equal(variableName('123'), 'value');
});

test('steps can be renamed and deleted', () => {
  let steps = replay([{ kind: 'click', target: el('A') }, { kind: 'key', key: 'Enter' }]);
  steps = renameStep(steps, steps[0].id, '  Open the menu  ');
  assert.equal(steps[0].label, 'Open the menu');
  steps = renameStep(steps, steps[0].id, '  ');
  assert.equal(steps[0].label, undefined);
  steps = removeStep(steps, steps[0].id);
  assert.deepEqual(steps.map((s) => s.kind), ['key']);
});

test('serialisation gives exactly what the daemon accepts, with variables declared once and no local field', () => {
  let steps = replay([
    { kind: 'navigate', url: 'https://bank.example/login' },
    { kind: 'type', target: el('Email'), value: 'me@example.com' },
    { kind: 'type', target: el('Password'), sensitive: true },
    { kind: 'type', target: el('Password', '#again'), sensitive: true },
    { kind: 'click', target: el('Sign in') },
    { kind: 'key', key: 'Enter' },
    { kind: 'scroll', direction: 'down' },
  ]);
  steps = addWait(steps, 5);
  steps = renameStep(steps, steps[4].id, 'Sign in');
  const body = toBody({ name: 'Bank', startUrl: 'https://bank.example/login', agent: 'scout', steps, routine: { every: 'day', at: '08:00', tz: 'UTC' } });
  assert.deepEqual(Object.keys(body).sort(), ['agent', 'name', 'routine', 'start_url', 'steps', 'variables']);
  assert.deepEqual(body.variables, [{ name: 'password', hint: 'Password' }, { name: 'password_2', hint: 'Password' }]);
  assert.equal(body.steps.length, 8);
  assert.deepEqual(body.steps[2], { kind: 'type', target: el('Password'), variable: 'password' });
  assert.deepEqual(body.steps[4], { kind: 'click', label: 'Sign in', target: el('Sign in') });
  assert.deepEqual(body.steps[7], { kind: 'wait', seconds: 5 });
  assert.ok(!JSON.stringify(body).includes('"id"') && !JSON.stringify(body).includes('sensitive') && !JSON.stringify(body).includes('"at":1'));
  assert.ok(!('routine' in toBody({ name: 'x', startUrl: 'https://a.example/', agent: 'a', steps })));
});

test('every step reads as a sentence in the person\'s language', () => {
  const translate = (key, ...args) => `${key}(${args.join('|')})`;
  const steps = replay([{ kind: 'navigate', url: 'https://a.example/' }, { kind: 'click', target: el('Go') }, { kind: 'type', target: el('Q'), value: 'x' }, { kind: 'key', key: 'Tab' }, { kind: 'scroll', direction: 'up' }]);
  assert.deepEqual(steps.map((s) => summarize(s, translate)), [
    'teachStep_navigate(https://a.example/)', 'teachStep_click(textbox “Go”)', 'teachStep_type(x|textbox “Q”)', 'teachStep_key(Tab)', 'teachStep_scroll_up()',
  ]);
  assert.equal(summarize({ kind: 'wait', seconds: 3 }, translate), 'teachStep_wait(3)');
  assert.equal(summarize({ kind: 'click', target: {} }, translate), 'teachStep_click(teachElement())');
});
