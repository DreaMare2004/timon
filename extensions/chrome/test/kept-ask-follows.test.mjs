// The kept pages' "ask an agent" opens the thread on a conversation that was just started: it must be marked running, or
// the thread only loads the history (the question) and never follows the answer being written (found by the real run).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('asking about kept pages opens the thread as a running conversation', () => {
  const source = readFileSync(new URL('../src/views/memory.js', import.meta.url), 'utf8');
  assert.match(source, /go\('thread', a, agents, \{ id: sent\.mission, status: 'running' \}\)/);
});
