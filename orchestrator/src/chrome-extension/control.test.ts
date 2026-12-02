/** The pure parts of the control room: what an answer may carry, and the one line a card shows. */
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.TIMON_HOME = mkdtempSync(join(tmpdir(), 'timon-control-'));
const { checkAnswers, inputDetail } = await import('./control.js');

const questions = [
  { question: 'Branch?', header: null, multi: false, placeholder: null, options: [{ label: 'main', description: null }, { label: 'dev', description: null }] },
  { question: 'Which checks?', header: null, multi: true, placeholder: null, options: [{ label: 'lint', description: null }, { label: 'unit', description: null }] },
  { question: 'Why?', header: null, multi: false, placeholder: null, options: [] },
];

test('a complete answer is kept as the app builds it: a label, labels, or the typed text', () => {
  const r = checkAnswers(questions, { 'Branch?': 'dev', 'Which checks?': ['lint', 'unit'], 'Why?': '  because  ' });
  assert.deepEqual(r, { answers: { 'Branch?': 'dev', 'Which checks?': ['lint', 'unit'], 'Why?': 'because' } });
});

test('text typed beside a pick rides with it, and may stand alone', () => {
  const r = checkAnswers(questions, { 'Branch?': { choice: 'main', text: 'careful' }, 'Which checks?': { text: 'none' }, 'Why?': 'x' });
  assert.deepEqual(r, { answers: { 'Branch?': { choice: 'main', text: 'careful' }, 'Which checks?': { text: 'none' }, 'Why?': 'x' } });
});

test('an option that was not offered, a second pick on a single choice, or a missing answer is refused', () => {
  assert.ok('error' in checkAnswers(questions, { 'Branch?': 'prod', 'Which checks?': ['lint'], 'Why?': 'x' }));
  assert.ok('error' in checkAnswers(questions, { 'Branch?': ['main', 'dev'], 'Which checks?': ['lint'], 'Why?': 'x' }));
  assert.ok('error' in checkAnswers(questions, { 'Branch?': 'main', 'Which checks?': ['lint'], 'Why?': '   ' }));
  assert.ok('error' in checkAnswers(questions, { 'Branch?': 'main', 'Why?': 'x' }));
  assert.ok('error' in checkAnswers(questions, undefined));
});

test('a card shows its command, file or address, never the rest of the input', () => {
  assert.equal(inputDetail({ command: 'ls   -la\nfoo', description: 'long' }), 'ls -la foo');
  assert.equal(inputDetail({ file_path: '/tmp/a', content: 'secret' }), '/tmp/a');
  assert.equal(inputDetail({ content: 'secret' }), undefined);
  assert.equal(inputDetail({ command: 'x'.repeat(2_000) })!.length, 600);
});
