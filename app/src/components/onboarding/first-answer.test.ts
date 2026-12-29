/**
 * The welcome's first question, written by the page: the words of each preset,
 * held to those the `timon-main-agent-setup` skill names, the first name or
 * none, and the answer as the daemon takes it.
 */
import '@/lib/i18n-test-locales';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { FIRST_QUESTION_PRESETS, firstAnswerOf, firstQuestion } from './first-answer';

const read = (path: string): string => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8');
/** One spelling for both: the page prints a curly apostrophe, the skill wraps its lines. */
const plain = (text: string): string => text.replace(/’/g, "'").replace(/\s+/g, ' ');

test('the page asks what the skill says was asked, choice for choice', () => {
  const source = read('../../../../orchestrator/src/skills.ts');
  const skill = source.slice(source.indexOf("id: 'timon-main-agent-setup'"));
  for (const preset of FIRST_QUESTION_PRESETS) {
    const from = skill.indexOf(`### \\\`${preset}\\\``);
    assert.ok(from > 0, preset);
    const asked = skill.slice(skill.indexOf('- They were asked,', from), skill.indexOf('\n- ', skill.indexOf('- They were asked,', from) + 1));
    const { question, options = [] } = firstQuestion({ preset, firstName: null });
    assert.ok(plain(asked).includes(`"${question.replace('Hello! ', '')}"`), `${preset}: ${question}`);
    assert.deepEqual(options.map((o) => plain(o.label)), [...asked.matchAll(/\*\*([^*]+)\*\*/g)].map((m) => plain(m[1]!)), preset);
    assert.equal(options.length, 3);
  }
});

test('the first name is said when there is one; a preset this app does not know asks the open question', () => {
  assert.equal(firstQuestion({ preset: 'write', firstName: 'Camille' }).question, 'Hello Camille! What are we writing?');
  assert.equal(firstQuestion({ preset: 'write', firstName: null }).question, 'Hello! What are we writing?');
  for (const preset of ['from_a_newer_daemon', 'constructor']) {
    assert.deepEqual(firstQuestion({ preset, firstName: null }), firstQuestion({ preset: 'custom', firstName: null }));
  }
});

test('every language asks it in full, within what the daemon takes', () => {
  const locales = readdirSync(fileURLToPath(new URL('../../locales', import.meta.url)), { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith('.')).map((d) => d.name);
  assert.equal(locales.length, 11);
  const english = JSON.parse(read('../../locales/en/core.json')) as { setupChat: { first: Record<string, Record<string, string>> } };
  for (const locale of locales) {
    const { first } = (JSON.parse(read(`../../locales/${locale}/core.json`)) as typeof english).setupChat;
    for (const preset of FIRST_QUESTION_PRESETS) {
      assert.deepEqual(Object.keys(first[preset] ?? {}), Object.keys(english.setupChat.first[preset]!), `${locale}: ${preset}`);
      const labels = Object.entries(first[preset]!).filter(([key]) => key !== 'question' && !key.endsWith('Hint')).map(([, label]) => label);
      assert.equal(new Set(labels).size, 3, `${locale}: ${preset}: three different choices`);
      assert.ok(labels.every((label) => label.length <= 200));
    }
  }
});

test('an answer is a choice, words, or both; blanks are none', () => {
  const question = { question: 'Q?', options: [{ label: 'A' }, { label: 'B' }] };
  const base = { question: 'Q?', options: ['A', 'B'] };
  assert.equal(firstAnswerOf(question, {}), null);
  assert.equal(firstAnswerOf(question, { choice: '', text: '  ' }), null);
  assert.deepEqual(firstAnswerOf(question, { choice: 'B' }), { ...base, choice: 'B' });
  assert.deepEqual(firstAnswerOf(question, { choice: 'B', text: ' more ' }), { ...base, choice: 'B', text: 'more' });
  assert.deepEqual(firstAnswerOf(question, { text: 'mine' }), { ...base, text: 'mine' });
});
