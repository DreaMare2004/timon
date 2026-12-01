import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLendState, HEARTBEAT_MS, MIN_GAP_MS } from '../src/lend/presence.js';

function harness() {
  const clock = { t: 100_000 };
  const timers = [];
  const posts = [];
  const state = createLendState({
    post: async (b) => { posts.push(structuredClone(b)); },
    now: () => clock.t,
    setTimer: (fn, ms) => { const h = { fn, ms, live: true }; timers.push(h); return h; },
    clearTimer: (h) => { if (h) h.live = false; },
  });
  const fire = (ms) => { const h = timers.find((x) => x.live && x.ms === ms); assert.ok(h, `no timer of ${ms}`); h.live = false; h.fn(); };
  return { clock, timers, posts, state, fire };
}

test('nothing is announced before a conversation exists, then the lent tabs are', () => {
  const h = harness();
  h.state.lend(3, { url: 'https://a.test/', title: 'A' });
  assert.equal(h.posts.length, 0);
  h.state.setMission('m1');
  assert.deepEqual(h.posts[0], { mission_id: 'm1', tabs: [{ tab_id: 3, url: 'https://a.test/', title: 'A' }] });
});

test('changes are announced at most once every 5 s, the heartbeat every 30 s', async () => {
  const h = harness();
  h.state.setMission('m1');
  h.state.lend(1, { url: 'https://a.test/', title: 'A' });
  await Promise.resolve();
  assert.equal(h.posts.length, 1);
  h.clock.t += 1000;
  h.state.lend(2, { url: 'https://b.test/', title: 'B' });
  assert.equal(h.posts.length, 1, 'held back');
  h.fire(MIN_GAP_MS - 1000);
  await Promise.resolve();
  assert.equal(h.posts.length, 2);
  assert.equal(h.posts[1].tabs.length, 2);
  h.fire(HEARTBEAT_MS);
  await Promise.resolve();
  assert.equal(h.posts.length, 3, 'heartbeat');
});

test('taking a tab away is announced at once, even inside the 5 s window', async () => {
  const h = harness();
  h.state.setMission('m1');
  h.state.lend(1, { url: 'https://a.test/', title: 'A' });
  h.clock.t += 100;
  await h.state.revoke(1);
  assert.equal(h.posts.length, 2);
  assert.deepEqual(h.posts[1].tabs, []);
});

test('ending the conversation tells the daemon and stops the heartbeat', async () => {
  const h = harness();
  h.state.setMission('m1');
  h.state.lend(1, { url: 'https://a.test/', title: 'A' });
  await h.state.endAll();
  assert.deepEqual(h.posts.at(-1).tabs, []);
  assert.equal(h.timers.filter((x) => x.live && x.ms === HEARTBEAT_MS).length, 0);
});
