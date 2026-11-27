import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectForm, extractForm, applyValues, restoreValues } from '../src/formfill/tab.js';

function fakeChrome({ url = 'https://example.com/a', failFirst = false, grant = true, result = { fields: [{ id: 'f1' }, { id: 'f2' }], url, title: 'T' }, now = url } = {}) {
  const calls = { requested: [], ops: [] };
  return {
    calls,
    tabs: { query: async () => [{ id: 7, url }], get: async () => ({ id: 7, url: now }) },
    scripting: {
      executeScript: async ({ target, func, args }) => {
        assert.equal(target.tabId, 7);
        assert.equal(typeof func, 'function');
        calls.ops.push(args[0]);
        if (failFirst && calls.ops.length === 1) throw new Error('Cannot access contents of the page');
        return [{ result: args[0] === 'detect' ? { count: result.fields?.length ?? 0 } : result }];
      },
    },
    permissions: { request: async ({ origins }) => { calls.requested.push(...origins); return grant; } },
  };
}

test('detect says yes with two fillable fields and never asks for access', async () => {
  const c = fakeChrome();
  assert.equal(await detectForm(c), 'yes');
  assert.deepEqual(c.calls.requested, []);
  assert.equal(await detectForm(fakeChrome({ result: { fields: [{}] } })), 'no');
});

test('detect is unknown when the tab cannot be read yet, and no on pages that cannot be shared', async () => {
  const c = fakeChrome({ failFirst: true });
  assert.equal(await detectForm(c), 'unknown');
  assert.deepEqual(c.calls.requested, []);
  assert.equal(await detectForm(fakeChrome({ url: 'chrome://settings' })), 'no');
});

test('extract refuses forbidden pages and asks for the one origin when the injection is refused', async () => {
  assert.deepEqual(await extractForm(fakeChrome({ url: 'chrome://extensions' })), { ok: false, reason: 'forbidden' });
  const c = fakeChrome({ failFirst: true });
  const out = await extractForm(c);
  assert.equal(out.ok, true);
  assert.equal(out.tabId, 7);
  assert.deepEqual(c.calls.requested, ['https://example.com/*']);
  assert.deepEqual(await extractForm(fakeChrome({ failFirst: true, grant: false })), { ok: false, reason: 'denied' });
});

test('extract reports a page without a usable form', async () => {
  assert.deepEqual(await extractForm(fakeChrome({ result: { fields: [{ id: 'f1' }], url: 'https://example.com/a' } })), { ok: false, reason: 'noForm' });
});

test('apply and restore only run while the tab is still on the same origin', async () => {
  const target = { tabId: 7, origin: 'https://example.com' };
  const c = fakeChrome({ result: { applied: ['f1'], missing: [] } });
  assert.deepEqual(await applyValues(c, target, [{ id: 'f1', value: 'x' }]), { applied: ['f1'], missing: [] });
  assert.deepEqual(c.calls.ops, ['apply']);
  const moved = fakeChrome({ now: 'https://evil.example.org/' });
  assert.equal(await applyValues(moved, target, [{ id: 'f1', value: 'x' }]), null);
  assert.equal(await restoreValues(moved, target, null), null);
  assert.deepEqual(moved.calls.ops, []);
});
