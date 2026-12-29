/** The colour of a `project.signal` line, whichever package paints it. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lineTone } from './signal';

test('the line takes the colour its pastille had', () => {
  assert.deepEqual((['ok', 'neutral', 'warn', 'alert'] as const).map(lineTone), ['ok', 'neutral', 'attention', 'broken']);
});
