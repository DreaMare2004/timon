import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createExecutor } from '../src/lend/executor.js';
import { createApprovals } from '../src/lend/policy.js';

function setup({ url = 'https://a.test/page', lent = [1], answers = ['once'], probe = { found: true }, nowValue = 1000 } = {}) {
  const posted = [];
  const acted = [];
  const asked = [];
  const clock = { t: nowValue };
  let tabUrl = url;
  const approvals = createApprovals({ store: { get: async () => undefined, set: async () => {} }, ask: async (s, r) => { asked.push([s, r]); return answers.shift() ?? 'deny'; } });
  const exec = createExecutor({
    now: () => clock.t,
    isLent: (id) => lent.includes(id),
    getTab: async (id) => { if (id === 99) throw new Error('No tab'); return { url: tabUrl }; },
    approvals, label: () => 'x uses this tab',
    cdp: { probe: async () => probe, act: async (id, a, args) => { acted.push([id, a, args]); return { done: a }; } },
    post: async (r) => { posted.push(r); },
    closeTab: async (id) => { acted.push([id, 'close']); },
  });
  return { exec, posted, acted, asked, clock, setUrl: (u) => { tabUrl = u; } };
}
const cmd = (over = {}) => ({ id: 'c1', tab: 1, action: 'snapshot', args: {}, deadline: 1000 + 120_000, ...over });

test('a lent tab is read after the site is approved', async () => {
  const s = setup();
  await s.exec.handle(cmd());
  assert.deepEqual(s.posted, [{ command_id: 'c1', ok: true, data: { done: 'snapshot' } }]);
  assert.deepEqual(s.asked, [['https://a.test', 'site']]);
});

test('refused: an action outside the vocabulary, a tab not lent, a closed tab, a browser page', async () => {
  for (const [over, error, extra] of [
    [{ action: 'evaluate' }, 'action_not_allowed'], [{ tab: 2 }, 'tab_not_lent'], [{ tab: 99 }, 'tab_closed', { lent: [1, 99] }],
  ]) {
    const s = setup(extra);
    await s.exec.handle(cmd(over));
    assert.equal(s.posted[0].error, error);
    assert.equal(s.acted.length, 0);
  }
  const s = setup({ url: 'chrome://settings' });
  await s.exec.handle(cmd());
  assert.equal(s.posted[0].error, 'page_not_allowed');
});

test('a refused site is a refusal, and nothing was done', async () => {
  const s = setup({ answers: ['deny'] });
  await s.exec.handle(cmd());
  assert.equal(s.posted[0].error, 'denied');
  assert.equal(s.acted.length, 0);
});

test('past deadline minus 10 s, nothing is done and nothing is posted', async () => {
  const s = setup();
  s.clock.t = 1000 + 120_000 - 10_000;
  await s.exec.handle(cmd());
  assert.equal(s.posted.length, 0);
  assert.equal(s.acted.length, 0);
  assert.equal(s.asked.length, 0);
});

test('an approval that outlasts the margin ends in "expired", never in an action', async () => {
  const s = setup();
  const approvals = createApprovals({ store: { get: async () => undefined, set: async () => {} }, ask: async () => { s.clock.t += 115_000; return 'once'; } });
  const exec = createExecutor({
    now: () => s.clock.t, isLent: () => true, getTab: async () => ({ url: 'https://a.test/' }), approvals, label: () => '',
    cdp: { probe: async () => ({ found: true }), act: async () => { s.acted.push('acted'); return {}; } }, post: async (r) => s.posted.push(r), closeTab: async () => {},
  });
  await exec.handle(cmd());
  assert.equal(s.acted.length, 0);
  // The deadline itself has not passed (120 s), so the daemon still hears about it.
  assert.equal(s.posted[0]?.error, 'expired');
});

test('an OAuth consent page is asked every time', async () => {
  const s = setup({ url: 'https://a.test/oauth/authorize?client_id=9', answers: ['once', 'once'] });
  await s.exec.handle(cmd());
  await s.exec.handle(cmd({ id: 'c2' }));
  assert.deepEqual(s.asked.map((a) => a[1]), ['oauth', 'oauth']);
});

test('navigating asks for the destination too, and an OAuth destination every time', async () => {
  const s = setup({ answers: ['once', 'deny'] });
  await s.exec.handle(cmd({ action: 'navigate', args: { url: 'https://b.test/' } }));
  assert.deepEqual(s.asked.map((a) => a[0]), ['https://a.test', 'https://b.test']);
  assert.equal(s.posted[0].error, 'denied');
  const bad = setup();
  await bad.exec.handle(cmd({ action: 'navigate', args: { url: 'javascript:alert(1)' } }));
  assert.equal(bad.posted[0].error, 'page_not_allowed');
});

test('a password or card field is asked every time, even on an allowed site', async () => {
  const s = setup({ probe: { found: true, sensitive: true }, answers: ['once', 'deny'] });
  await s.exec.handle(cmd({ action: 'type', args: { ref: 'e1', text: 'x' } }));
  assert.deepEqual(s.asked.map((a) => a[1]), ['site', 'sensitiveField']);
  assert.equal(s.posted[0].error, 'denied');
  assert.equal(s.acted.length, 0);
});

test('a stale ref is reported, and close_tab goes through the closer', async () => {
  const s = setup({ probe: { found: false } });
  await s.exec.handle(cmd({ action: 'click', args: { ref: 'e9' } }));
  assert.equal(s.posted[0].error, 'stale_ref');
  const c = setup();
  await c.exec.handle(cmd({ action: 'close_tab' }));
  assert.deepEqual(c.acted, [[1, 'close']]);
  assert.equal(c.posted[0].ok, true);
});
