/**
 * A call held on another client of the person (the desktop app, a standalone
 * app's window, another browser) keeps this browser quiet, and never for good.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { callSources } from './call-session.fixture';

type Source = {
  followCallsElsewhere(realtime: { subscribe(topic: string, handler: (payload: unknown) => void): () => void }, begin: () => () => void, liveForMs: number): () => void;
};

async function rig(liveForMs = 40) {
  const { followCallsElsewhere } = (await callSources())['client/elsewhere'] as unknown as Source;
  let say: (payload: unknown) => void = () => {};
  const state = { quiet: 0, begun: 0 };
  const stop = followCallsElsewhere(
    { subscribe: (topic, handler) => { if (topic === 'live') say = handler; return () => { say = () => {}; }; } },
    () => { state.quiet += 1; state.begun += 1; return () => { state.quiet -= 1; }; },
    liveForMs,
  );
  return { state, stop, say: (payload: unknown) => say(payload) };
}
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

test('quiet from the first word of a call to its end, begun once however often it is repeated', async () => {
  const { state, say, stop } = await rig(10_000);
  say({ live: true });
  say({ live: true });
  assert.deepEqual(state, { quiet: 1, begun: 1 });
  say({ live: false });
  say({ live: false });
  assert.equal(state.quiet, 0);
  say({ live: true });
  stop();
  assert.equal(state.quiet, 0, 'the package going away gives the sounds back');
});

test('without a word from the daemon the quiet ends by itself', async () => {
  const { state, say } = await rig();
  say({ live: true });
  await wait(120);
  assert.equal(state.quiet, 0);
  say(null);
  say({ live: 'yes' });
  assert.equal(state.quiet, 0);
});
