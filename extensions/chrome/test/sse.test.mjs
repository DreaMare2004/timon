import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSseParser, interpretStreamEvent } from '../src/sse.js';

test('parser reassembles events split across chunks, as the daemon writes them', () => {
  const seen = [];
  const p = createSseParser((e) => seen.push(e));
  p.push('event: event_delta\ndata: {"kind":"event_delta","type":"assis');
  p.push('tant_delta","payload":{"text":"Hi"}}\n\n: ping\n\nevent: turn_complete\r\ndata: {"kind":"turn_complete"}\r\n\r\n');
  assert.equal(seen.length, 2);
  assert.equal(seen[0].event, 'event_delta');
  assert.equal(JSON.parse(seen[0].data).payload.text, 'Hi');
  assert.equal(seen[1].event, 'turn_complete');
});

const frame = (event, body) => interpretStreamEvent({ event, data: JSON.stringify(body) }, 100);

test('interpretStreamEvent maps the daemon frames to actions', () => {
  assert.deepEqual(frame('event_delta', { kind: 'event_delta', type: 'assistant_delta', payload: { text: 'a', mode: 'replace' } }), { kind: 'delta', text: 'a', mode: 'replace' });
  assert.equal(frame('event_delta', { kind: 'event_delta', type: 'thinking_delta', payload: { text: 'a' } }).kind, 'ignore');
  assert.deepEqual(frame('turn_complete', { kind: 'turn_complete' }), { kind: 'done' });
  assert.deepEqual(frame('turn_complete', { kind: 'turn_complete', outcome: 'cancelled' }), { kind: 'error' });
  assert.deepEqual(frame('mission_complete', { kind: 'mission_complete', status: 'failed' }), { kind: 'error' });
  assert.equal(frame('event', { kind: 'event', type: 'result', timestamp: 200, payload: { subtype: 'success' } }).kind, 'done');
  assert.equal(frame('event', { kind: 'event', type: 'result', timestamp: 50, payload: { subtype: 'success' } }).kind, 'ignore', 'a replayed result');
  assert.deepEqual(frame('event', { kind: 'event', type: 'assistant', timestamp: 200, payload: { message: { content: [{ type: 'text', text: 'x' }] } } }), { kind: 'assistant', text: 'x' });
  assert.equal(frame('event', { kind: 'event', type: 'user', timestamp: 200, payload: {} }).kind, 'ignore');
  assert.equal(interpretStreamEvent({ event: 'message', data: 'not json' }, 0).kind, 'ignore');
  assert.equal(frame('ping', {}).kind, 'ignore');
});
