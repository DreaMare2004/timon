import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseMention, suggestAgents } from '../src/mention.js';

const agents = [{ name: 'main' }, { name: 'marbles.coder' }];

test('parseMention resolves, rejects and passes through', () => {
  assert.equal(parseMention('@Main hello', agents).agent.name, 'main');
  assert.equal(parseMention('@Main hello', agents).text, 'hello');
  assert.equal(parseMention('@nobody hi', agents).unknown, 'nobody');
  assert.deepEqual(parseMention(' plain ', agents), { agent: null, unknown: null, text: 'plain' });
});

test('suggestAgents completes a partial mention only', () => {
  assert.deepEqual(suggestAgents('@ma', agents).map((a) => a.name), ['main', 'marbles.coder']);
  assert.deepEqual(suggestAgents('@marb', agents).map((a) => a.name), ['marbles.coder']);
  assert.deepEqual(suggestAgents('@main hi', agents), []);
});
