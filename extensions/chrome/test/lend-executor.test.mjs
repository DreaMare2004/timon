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

// ---- the journal ----
function withJournal(over = {}) {
  const recorded = [];
  let tabUrl = 'https://a.test/page';
  let slept = 0;
  const s = setup(over);
  const approvals = createApprovals({ store: { get: async () => undefined, set: async () => {} }, ask: async () => 'once' });
  const exec = createExecutor({
    now: () => 1000, isLent: () => true, getTab: async () => ({ url: tabUrl }), approvals, label: () => 'x',
    cdp: {
      probe: async () => ({ found: true, label: 'Search box' }),
      readField: async () => over.field ?? { found: true, readable: true, value: 'old', key: 'u1' },
      thumb: async () => 'JPEG',
      act: async (id, a, args) => { if (a === 'navigate') tabUrl = args.url; if (over.fail) throw Object.assign(new Error('boom'), { code: 'navigation_failed' }); return { done: a }; },
    },
    post: async () => {}, closeTab: async () => {}, journal: { record: (e) => recorded.push(e) }, sleep: async () => { if (over.navigatesAfter !== undefined && (slept += 1) >= over.navigatesAfter) tabUrl = 'https://a.test/next'; },
  });
  return { exec, recorded, s };
}

test('a navigation is journaled with both addresses, a capture and a back-step undo', async () => {
  const { exec, recorded } = withJournal();
  await exec.handle(cmd({ action: 'navigate', args: { url: 'https://b.test/next' } }));
  assert.equal(recorded.length, 1);
  assert.deepEqual({ ...recorded[0], thumb: undefined }, { tab: 1, action: 'navigate', ok: true, error: undefined, target: { url: 'https://b.test/next' }, urlBefore: 'https://a.test/page', urlAfter: 'https://b.test/next', thumb: undefined, undo: { kind: 'back' } });
  assert.equal(recorded[0].thumb, 'JPEG');
});

test('a typed text is journaled by its length, with the field remembered for undo', async () => {
  const { exec, recorded } = withJournal();
  await exec.handle(cmd({ action: 'type', args: { ref: 'e3', text: 'hello' } }));
  assert.deepEqual(recorded[0].target, { chars: 5, label: 'Search box' });
  assert.deepEqual(recorded[0].undo, { kind: 'value', key: 'u1', value: 'old' });
  assert.equal(JSON.stringify(recorded[0]).includes('hello'), false);
});

test('a field that cannot be read is explained, never restored', async () => {
  const { exec, recorded } = withJournal({ field: { found: true, readable: false } });
  await exec.handle(cmd({ action: 'type', args: { ref: 'e3', text: 'hunter2' } }));
  assert.deepEqual(recorded[0].undo, { kind: 'none', reason: 'field_private' });
});

test('a sensitive field is approved, and its value is never read', async () => {
  const recorded = [];
  let read = false;
  const journal = { record: (e) => recorded.push(e) };
  const exec2 = createExecutor({
    now: () => 1000, isLent: () => true, getTab: async () => ({ url: 'https://a.test/p' }),
    approvals: createApprovals({ store: { get: async () => undefined, set: async () => {} }, ask: async () => 'once' }),
    label: () => 'x', journal,
    cdp: { probe: async () => ({ found: true, sensitive: true }), readField: async () => { read = true; return { readable: true, value: 'x', key: 'k' }; }, thumb: async () => 'JPEG', act: async () => ({}) },
    post: async () => {}, closeTab: async () => {},
  });
  await exec2.handle(cmd({ action: 'type', args: { ref: 'e1', text: 'pw' } }));
  assert.equal(read, false);
  assert.equal(recorded.at(-1).undo.kind, 'none');
  assert.equal(recorded.at(-1).thumb, null, 'no capture of a page where a password was typed');
});

test('a failed action is journaled as failed, and a closed tab as not undoable', async () => {
  const f = withJournal({ fail: true });
  await f.exec.handle(cmd({ action: 'navigate', args: { url: 'https://b.test/' } }));
  assert.equal(f.recorded[0].ok, false);
  assert.equal(f.recorded[0].error, 'navigation_failed');
  const c = withJournal();
  await c.exec.handle(cmd({ action: 'close_tab' }));
  assert.deepEqual(c.recorded[0].undo, { kind: 'none', reason: 'closed' });
});

test('a click that starts a navigation is journaled with the new address once it shows, and can be undone by going back', async () => {
  const { exec, recorded } = withJournal({ navigatesAfter: 2 });
  await exec.handle(cmd({ action: 'click', args: { ref: 'e1' } }));
  assert.equal(recorded[0].urlAfter, 'https://a.test/next');
  assert.deepEqual(recorded[0].undo, { kind: 'back' });
});

test('a click that stays on the page is explained as not undoable', async () => {
  const { exec, recorded } = withJournal();
  await exec.handle(cmd({ action: 'click', args: { ref: 'e1' } }));
  assert.deepEqual(recorded[0].undo, { kind: 'none', reason: 'click' });
});
