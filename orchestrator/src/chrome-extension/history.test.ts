import { test } from 'node:test';
import assert from 'node:assert/strict';
import { historyOf } from './history.js';

const row = (type: string, payload: unknown) => ({ type, payload: JSON.stringify(payload) });

test('keeps the person\'s words and the answers, drops tools, thinking and foreign turns', () => {
  const messages = historyOf([
    row('user', { type: 'user', message: { role: 'user', content: 'hello' }, origin: { kind: 'chrome', from: 'chrome-extension' } }),
    row('assistant', { type: 'assistant', message: { content: [{ type: 'thinking', thinking: 'x' }, { type: 'text', text: 'hi there' }, { type: 'tool_use', id: '1' }] } }),
    row('user', { type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: '1', content: 'ok' }] } }),
    row('user', { type: 'user', message: { role: 'user', content: 'from an agent' }, origin: { kind: 'agent', from: 'bob' } }),
    row('user', { type: 'user', message: { role: 'user', content: 'typed in the app' } }),
    row('result', { type: 'result' }),
  ]);
  assert.deepEqual(messages, [
    { role: 'user', text: 'hello' },
    { role: 'assistant', text: 'hi there' },
    { role: 'user', text: 'typed in the app' },
  ]);
});

test('a turn with a page shows the person\'s text only, flagged', () => {
  const [m] = historyOf([row('user', {
    type: 'user', message: { role: 'user', content: 'q\n\nBLOCK' },
    origin: { kind: 'chrome', from: 'chrome-extension', presentation: { version: 1, parts: [{ kind: 'text', text: 'q' }, { kind: 'instruction', text: '\n\nBLOCK' }] } },
  })]);
  assert.deepEqual(m, { role: 'user', text: 'q', page_attached: true });
});

test('bounded to the last messages, and a corrupt row is skipped', () => {
  const rows = [row('user', { type: 'user', message: { content: 'a' } }), { type: 'user', payload: '{nope' }, row('user', { type: 'user', message: { content: 'b' } }), row('user', { type: 'user', message: { content: 'c' } })];
  assert.deepEqual(historyOf(rows, 2).map((m) => m.text), ['b', 'c']);
});
