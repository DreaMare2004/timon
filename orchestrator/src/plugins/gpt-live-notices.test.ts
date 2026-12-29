import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../test-home.js';
import { systemApi } from '../../tests/helpers/system-api.js';
import { classifyFailure, readNotice, requestText } from '../../../plugins/gpt-live/src/codex/notices.js';
import { useTimon } from '../../../plugins/gpt-live/src/timon.js';

useTimon(await systemApi('gpt-live'));

test('the SDP answer is read, a shape that is not one only names its type', () => {
  assert.deepEqual(readNotice('thread/realtime/sdp', { threadId: 't', sdp: 'v=0' }), { kind: 'sdp', threadId: 't', sdp: 'v=0' });
  assert.deepEqual(readNotice('thread/realtime/sdp', { threadId: 't', sdp: 'x'.repeat(64_001) }), { kind: 'unknown', type: 'thread/realtime/sdp' });
  assert.equal(readNotice('thread/started', {}), null);
  assert.equal(readNotice('thread/realtime/started', { threadId: 't' }), null);
});

test('words refused by a session that is gone say it is over, another error says nothing', () => {
  const error = (message: string) => readNotice('error', { threadId: 't', turnId: 'u', willRetry: false, error: { message } });
  assert.deepEqual(error('conversation is not running'), { kind: 'closed', threadId: 't', reason: 'conversation is not running' });
  assert.equal(error('a turn failed'), null);
});

test('both shapes of a delegation give the same request', () => {
  const handoff = readNotice('thread/realtime/itemAdded', {
    threadId: 't', item: { type: 'handoff_request', handoff_id: 'h', input_transcript: ' build it ' },
  });
  const accepted = readNotice('thread/realtime/item/completed', {
    threadId: 't', item: { type: 'turnInputAccepted', handoffId: 'h', input: '<realtime_delegation><input>build it</input></realtime_delegation>' },
  });
  assert.deepEqual(handoff, { kind: 'delegation', threadId: 't', id: 'h', request: 'build it' });
  assert.deepEqual(accepted, handoff);
  assert.equal(requestText('x'.repeat(5_000)).length, 4_000);
});

test('an unknown item gives its type, cleaned, and nothing of its content', () => {
  assert.deepEqual(
    readNotice('thread/realtime/itemAdded', { threadId: 't', item: { type: 'new thing\n', secret: 'said aloud' } }),
    { kind: 'unknown', type: 'new?thing?' },
  );
  assert.equal(readNotice('thread/realtime/item/completed', { threadId: 't', item: { type: 'frame' } }), null);
});

test('a failure is sorted into what the user can act on', () => {
  assert.equal(classifyFailure('You have hit your usage limit'), 'usage_limit');
  assert.equal(classifyFailure('HTTP 429 Too Many Requests'), 'usage_limit');
  for (const said of ['usage_limit_exceeded', 'quota_exceeded', 'You hit your spend cap', 'spend limit exceeded', 'Your workspace is out of credits', 'workspace credit limit']) {
    assert.equal(classifyFailure(said), 'usage_limit', said);
  }
  for (const said of ['websocket_connection_limit_reached', 'agent_limit_reached']) assert.equal(classifyFailure(said), 'failed', said);
  assert.equal(classifyFailure('unexpected status 403 Forbidden', -32600), 'refused');
  assert.equal(classifyFailure('Invalid request: unknown variant `v3`', -32600), 'incompatible');
  assert.equal(classifyFailure('method not found', -32601), 'incompatible');
  assert.equal(classifyFailure('conversation is not running', -32603), 'failed');
});
