import { test } from 'node:test';
import assert from 'node:assert/strict';
import { captureActiveTab, captureTaskPage, captureScreenshot } from '../src/capture.js';

function fakeChrome({ url = 'https://example.com/a', failFirst = false, grant = true, page } = {}) {
  const calls = { requested: [], injected: 0 };
  return {
    calls,
    tabs: { query: async () => [{ id: 7, url }] },
    scripting: {
      executeScript: async ({ target, func }) => {
        calls.injected += 1;
        assert.equal(target.tabId, 7);
        assert.equal(typeof func, 'function');
        if (failFirst && calls.injected === 1) throw new Error('Cannot access contents of the page');
        return [{ result: page ?? { url, title: 'T', selection: '', text: 'hello' } }];
      },
    },
    permissions: { request: async ({ origins }) => { calls.requested.push(...origins); return grant; } },
  };
}

test('reads the active tab without asking for anything when access is already there', async () => {
  const c = fakeChrome();
  const out = await captureActiveTab(c);
  assert.deepEqual(out, { ok: true, context: { url: 'https://example.com/a', title: 'T', text: 'hello', truncated: false } });
  assert.deepEqual(c.calls.requested, []);
});

test('asks for that one origin when the injection is refused, then retries', async () => {
  const c = fakeChrome({ failFirst: true });
  assert.equal((await captureActiveTab(c)).ok, true);
  assert.deepEqual(c.calls.requested, ['https://example.com/*']);
  assert.equal(c.calls.injected, 2);
});

test('a refused access is reported as denied, not as an error', async () => {
  assert.deepEqual(await captureActiveTab(fakeChrome({ failFirst: true, grant: false })), { ok: false, reason: 'denied' });
});

test('forbidden and unreadable tabs say why, and nothing is injected', async () => {
  for (const url of ['chrome://extensions', 'https://chromewebstore.google.com/x']) {
    const c = fakeChrome({ url });
    assert.deepEqual(await captureActiveTab(c), { ok: false, reason: 'forbidden' });
    assert.equal(c.calls.injected, 0);
  }
  const c = fakeChrome({ url: null });
  assert.deepEqual(await captureActiveTab(c), { ok: false, reason: 'unknown' });
  assert.equal(c.calls.injected, 0);
});

test('an empty page, or a tab that navigated to a forbidden page, is refused', async () => {
  assert.deepEqual(await captureActiveTab(fakeChrome({ page: { url: 'https://example.com/', title: '', selection: '', text: ' ' } })), { ok: false, reason: 'empty' });
  assert.deepEqual(await captureActiveTab(fakeChrome({ page: { url: 'chrome://settings', title: '', text: 'x' } })), { ok: false, reason: 'forbidden' });
});

test('the page of a task is its address, title and selection, never the page text', async () => {
  const c = fakeChrome({ page: { url: 'https://example.com/a#x', title: 'T', selection: ' picked ', text: 'whole page' } });
  c.tabs.query = async () => [{ id: 7, url: 'https://example.com/a', windowId: 3 }];
  assert.deepEqual(await captureTaskPage(c), { ok: true, page: { url: 'https://example.com/a', title: 'T', selection: 'picked' }, windowId: 3 });
  // A page with nothing selected still makes a task: the address is the context.
  const none = fakeChrome();
  assert.deepEqual((await captureTaskPage(none)).page, { url: 'https://example.com/a', title: 'T' });
  assert.deepEqual(await captureTaskPage(fakeChrome({ url: 'chrome://settings' })), { ok: false, reason: 'forbidden' });
});

test('the screenshot is the base64 of a PNG, or null when the tab cannot be captured', async () => {
  assert.equal(await captureScreenshot({ tabs: { captureVisibleTab: async (w, o) => { assert.equal(o.format, 'png'); return 'data:image/png;base64,QUJD'; } } }, 3), 'QUJD');
  assert.equal(await captureScreenshot({ tabs: { captureVisibleTab: async () => { throw new Error('denied'); } } }, 3), null);
});
