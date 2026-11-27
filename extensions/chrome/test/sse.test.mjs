import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSseParser, interpretStreamEvent } from '../src/sse.js';

test('parser reassembles events split across chunks', () => {
  const seen = [];
  const p = createSseParser((e) => seen.push(e));
  p.push('data: {"type":"del');
  p.push('ta","text":"Hi"}\n\n: keepalive\n\nevent: done\r\ndata: {}\r\n\r\n');
  assert.equal(seen.length, 2);
  assert.equal(seen[0].data, '{"type":"delta","text":"Hi"}');
  assert.equal(seen[1].event, 'done');
});

test('interpretStreamEvent maps payloads to actions', () => {
  assert.deepEqual(interpretStreamEvent({ event: 'message', data: '{"type":"delta","text":"a"}' }), { kind: 'delta', text: 'a' });
  assert.deepEqual(interpretStreamEvent({ event: 'done', data: '{}' }), { kind: 'done' });
  assert.equal(interpretStreamEvent({ event: 'message', data: '{"type":"error","message":"x"}' }).kind, 'error');
  assert.equal(interpretStreamEvent({ event: 'ping', data: '{}' }).kind, 'ignore');
});
