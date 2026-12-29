import '../test-home.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runPluginRequest } from './als.js';
import { voiceFor, callControl } from './voice-facade.js';

test('only the person and engine of the live call can access it', async () => {
  const cleanups: (() => void)[] = [];
  const control = callControl();
  const api = voiceFor('acme', [{ id: 'one' }], fn => cleanups.push(fn));
  const other = voiceFor('other', [{ id: 'one' }], fn => cleanups.push(fn));
  const req = { auth: { kind: 'session', user: { id: 'alice' } } };
  const identity = { viewer: null, ownerUserId: 'alice', user: { id: 'alice', name: 'Alice', email: 'a@example.com', is_superadmin: false }, person: true as const };
  assert.equal(control.begin({}, 'call', 'acme', 'one'), false);
  assert.equal(control.begin(req, 'call', 'acme', 'one'), true);
  assert.equal(api.ownsCall(req, 'call'), false);
  runPluginRequest(identity, () => {
    for (const kind of [undefined, 'api-token', 'daemon-token']) {
      assert.equal(api.ownsCall({ auth: { kind, user: req.auth.user } }, 'call'), false);
    }
    assert.equal(api.ownsCall({}, 'call'), false);
    assert.equal(other.ownsCall(req, 'call'), false);
    assert.equal(api.ownsCall(req, 'call'), true);
  });
  runPluginRequest({ ...identity, user: { ...identity.user, id: 'bob' }, ownerUserId: 'bob' }, () => {
    assert.equal(api.ownsCall({ auth: { kind: 'session', user: { id: 'bob' } } }, 'call'), false);
    assert.equal(api.ownsCall(req, 'call'), false);
  });
  assert.throws(() => api.onAnswer('missing', async () => true));
  const heard: string[] = [];
  other.onAnswer('one', async () => { heard.push('other'); return true; });
  api.onAnswer('one', async (_, u) => { heard.push(u.text); return true; });
  assert.throws(() => api.onAnswer('one', async () => true));
  api.onCallEnded(id => heard.push(id));
  other.onCallEnded(() => heard.push('other'));
  const utterance = { id: 'r1', kind: 'answer' as const, text: 'Hello' };
  assert.equal(await control.answer('call', utterance), true);
  assert.equal(await control.answer('call', utterance), true);
  control.end('call');
  assert.equal(await control.answer('call', utterance), false);
  assert.deepEqual(heard, ['Hello', 'call']);
  for (const cleanup of cleanups) cleanup();
});

const alice = { auth: { kind: 'session', user: { id: 'alice' } } };
const utterance = { id: 'r1', kind: 'answer' as const, text: 'A long answer' };

/** One live call whose engine says its answer until the test settles it. */
function speaking() {
  const cleanups: (() => void)[] = [];
  const control = callControl();
  let said = 0;
  let settle!: { resolve: (value: boolean) => void; reject: (error: Error) => void };
  const unregister = voiceFor('acme', [{ id: 'one' }], fn => cleanups.push(fn)).onAnswer('one', () => {
    said++;
    return new Promise<boolean>((resolve, reject) => { settle = { resolve, reject }; });
  });
  assert.equal(control.begin(alice, 'call', 'acme', 'one'), true);
  const answer = control.answer('call', utterance);
  let result: boolean | undefined;
  void answer.then(value => { result = value; });
  return {
    control, answer, unregister, settle, said: () => said, result: () => result,
    unload() { for (const cleanup of cleanups) cleanup(); },
  };
}

const flush = () => new Promise(resolve => setImmediate(resolve));

test('a refusal or a crash of the engine hands the answer to the page', async () => {
  const refused = speaking();
  refused.settle.resolve(false);
  assert.equal(await refused.answer, false);
  refused.control.dispose();
  refused.unload();
  const crashed = speaking();
  crashed.settle.reject(new Error('crashed'));
  assert.equal(await crashed.answer, false);
  crashed.control.dispose();
  crashed.unload();
});

test('an answer read for minutes stays with the engine and is said once', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const call = speaking();
  t.mock.timers.tick(10 * 60_000);
  await flush();
  assert.equal(call.result(), undefined);
  const again = call.control.answer('call', utterance);
  call.unregister();
  await flush();
  assert.equal(call.result(), undefined);
  call.settle.resolve(true);
  assert.equal(await call.answer, true);
  assert.equal(await again, true);
  assert.equal(call.said(), 1);
  call.control.dispose();
  call.unload();
});

test('the end of the call, of its host or of the engine plugin releases a pending answer', async () => {
  for (const stop of [
    (call: ReturnType<typeof speaking>) => call.control.end('call'),
    (call: ReturnType<typeof speaking>) => call.control.dispose(),
    (call: ReturnType<typeof speaking>) => call.unload(),
  ]) {
    const call = speaking();
    await flush();
    assert.equal(call.result(), undefined);
    stop(call);
    assert.equal(await call.answer, false);
    call.settle.reject(new Error('stopped'));
    call.control.dispose();
    call.unload();
  }
});

test('ending one call leaves the answer of another one alone', async () => {
  const call = speaking();
  assert.equal(call.control.begin(alice, 'second', 'acme', 'one'), true);
  call.control.end('second');
  await flush();
  assert.equal(call.result(), undefined);
  call.settle.resolve(true);
  assert.equal(await call.answer, true);
  call.control.dispose();
  call.unload();
});
