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

test('phaseOfFrame reads what the agent is doing from the stream', async () => {
  const { phaseOfFrame } = await import('../src/sse.js');
  const frame = (o) => ({ event: 'message', data: JSON.stringify(o) });
  const assistant = (content, timestamp = 10) => frame({ kind: 'event', type: 'assistant', timestamp, payload: { message: { content } } });
  assert.equal(phaseOfFrame(frame({ kind: 'event_delta', type: 'assistant_delta', payload: { text: 'Hel' } })), 'writing');
  assert.equal(phaseOfFrame(frame({ kind: 'event_delta', type: 'assistant_delta', payload: {} })), null);
  assert.equal(phaseOfFrame(assistant([{ type: 'text', text: 'Hi' }])), 'writing');
  assert.equal(phaseOfFrame(assistant([{ type: 'tool_use', name: 'mcp__timon__mission_status' }])), 'working');
  assert.equal(phaseOfFrame(assistant([{ type: 'text', text: 'x' }, { type: 'tool_use', name: 'Bash' }])), 'working');
  assert.equal(phaseOfFrame(assistant([{ type: 'tool_use', name: 'mcp__timon_ask__question' }])), 'waiting');
  assert.equal(phaseOfFrame(assistant([{ type: 'tool_use', name: 'AskUserQuestion' }])), 'waiting');
  assert.equal(phaseOfFrame(frame({ kind: 'event', type: 'user', timestamp: 10, payload: { message: { content: [{ type: 'tool_result' }] } } })), 'thinking');
  assert.equal(phaseOfFrame(assistant([{ type: 'text', text: 'old' }], 5), 100), null, 'a replayed frame older than the send says nothing');
  assert.equal(phaseOfFrame({ event: 'message', data: 'not json' }), null);
  assert.equal(phaseOfFrame(frame({ kind: 'turn_complete' })), null);
});
