import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACTIONS, APPROVAL_TIMEOUT_MS, createApprovals, isOAuthUrl, sensitiveReason, siteOf } from '../src/lend/policy.js';

const memoryStore = () => { const m = new Map(); return { get: async (k) => m.get(k), set: async (k, v) => { m.set(k, v); }, m }; };

test('the vocabulary has no script, secret or upload', () => {
  assert.deepEqual(ACTIONS, ['snapshot', 'screenshot', 'navigate', 'click', 'type', 'press', 'scroll', 'wait_for', 'close_tab']);
});

test('only web pages are sites', () => {
  assert.equal(siteOf('https://example.com/a?b#c'), 'https://example.com');
  for (const bad of ['chrome://settings', 'chrome-extension://abc/x.html', 'file:///etc/passwd', 'javascript:alert(1)', 'about:blank', 'nope', '']) assert.equal(siteOf(bad), null, bad);
});

test('an OAuth consent URL needs both the path and a client_id', () => {
  assert.equal(isOAuthUrl('https://a.test/oauth2/authorize?client_id=1'), true);
  assert.equal(isOAuthUrl('https://a.test/o/authorize?client_id=1&x=2'), true);
  assert.equal(isOAuthUrl('https://a.test/authorize'), false);
  assert.equal(isOAuthUrl('https://a.test/home?client_id=1'), false);
});

test('password, card, frame and closed shadow fields are always asked', () => {
  assert.equal(sensitiveReason({ sensitive: true }), 'sensitiveField');
  assert.equal(sensitiveReason({ framed: true }), 'closedContext');
  assert.equal(sensitiveReason({ closedShadow: true }), 'closedContext');
  assert.equal(sensitiveReason({ found: true }), null);
});

test('once lasts for the turn, always is kept, a refusal is kept too', async () => {
  const store = memoryStore();
  const asked = [];
  let answer = 'once';
  const approvals = createApprovals({ store, ask: async (site, reason, opts) => { asked.push([site, reason, opts]); return answer; } });
  assert.equal(await approvals.check('https://a.test'), true);
  assert.equal(await approvals.check('https://a.test'), true);
  assert.equal(asked.length, 1, 'asked once for the turn');
  approvals.endTurn();
  answer = 'always';
  assert.equal(await approvals.check('https://a.test'), true);
  assert.equal(await approvals.check('https://a.test'), true);
  assert.equal(asked.length, 2, 'remembered after "always"');
  await store.set('https://b.test', 'deny');
  assert.equal(await approvals.check('https://b.test'), false);
  assert.equal(asked.length, 2, 'a refused site is not asked again');
});

test('a must-ask reason is asked every time, never remembered, and offers no "always"', async () => {
  const store = memoryStore();
  await store.set('https://a.test', 'allow');
  const asked = [];
  const approvals = createApprovals({ store, ask: async (_s, _r, opts) => { asked.push(opts); return 'always'; } });
  // "always" is not honoured for a must-ask reason: it counts as a refusal of the standing grant.
  assert.equal(await approvals.check('https://a.test', { mustAsk: true, reason: 'sensitiveField' }), false);
  assert.deepEqual(asked, [{ always: false }]);
  const once = createApprovals({ store, ask: async () => 'once' });
  assert.equal(await once.check('https://a.test', { mustAsk: true }), true);
  assert.equal(await once.check('https://a.test', { mustAsk: true }), true);
  assert.equal(await store.get('https://a.test'), 'allow');
});

test('silence for 100 s is a refusal', async () => {
  assert.equal(APPROVAL_TIMEOUT_MS, 100_000);
  let fire;
  const approvals = createApprovals({
    store: memoryStore(), ask: () => new Promise(() => {}),
    setTimer: (fn, ms) => { assert.equal(ms, 100_000); fire = fn; return 1; }, clearTimer: () => {},
  });
  const pending = approvals.check('https://a.test');
  await Promise.resolve();
  fire();
  assert.equal(await pending, false);
});

test('no site, no approval', async () => {
  assert.equal(await createApprovals({ store: memoryStore(), ask: async () => 'once' }).check(null), false);
});
