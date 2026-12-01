import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startAnnotating, readMarks, takePicture, stopAnnotating, IMAGE_MAX_BYTES } from '../src/annotate/tab.js';

// A chrome.* with one active tab; `results` answers the ops the page tool is asked, in `calls`.
function fake({ url = 'https://example.com/a', activeId = 3, fail = 0, granted = true, shots = {} } = {}) {
  const calls = [];
  let failures = fail;
  return {
    calls,
    tabs: {
      query: async () => [{ id: activeId, windowId: 9, url }],
      get: async (id) => ({ id, url }),
      captureVisibleTab: async (w, o) => { calls.push(['capture', w, o.format]); return shots[o.format] ?? 'data:image/png;base64,QUJD'; },
    },
    permissions: { request: async ({ origins }) => { calls.push(['ask', origins[0]]); return granted; } },
    scripting: {
      executeScript: async ({ target, args }) => {
        calls.push(['op', target.tabId, args[0], args[1]]);
        if (failures > 0) { failures -= 1; throw new Error('no access'); }
        if (args[0] === 'snapshot') return [{ result: { url, title: 'T', items: [{ kind: 'pin', comment: 'c', selector: '#a', tag: 'a', text: '', rect: { x: 0, y: 0, width: 1, height: 1 } }] } }];
        return [{ result: { ok: true } }];
      },
    },
  };
}

test('the layer opens on the active tab; another page is asked for its one origin', async () => {
  const c = fake();
  const out = await startAnnotating(c, { tool: 'pin', labels: {} });
  assert.deepEqual(out.session, { tabId: 3, windowId: 9, origin: 'https://example.com', url: 'https://example.com/a' });
  assert.equal(c.calls.some((x) => x[0] === 'ask'), false);
  const asked = fake({ fail: 1 });
  assert.equal((await startAnnotating(asked, { tool: 'pin' })).ok, true);
  assert.deepEqual(asked.calls.find((x) => x[0] === 'ask'), ['ask', 'https://example.com/*']);
  assert.deepEqual(await startAnnotating(fake({ fail: 1, granted: false }), { tool: 'pin' }), { ok: false, reason: 'denied' });
  assert.deepEqual(await startAnnotating(fake({ url: 'chrome://settings' }), { tool: 'pin' }), { ok: false, reason: 'forbidden' });
});

test('the marks are read cleaned, and not when the tab left its origin', async () => {
  const c = fake();
  const { session } = await startAnnotating(c, { tool: 'pin' });
  const snap = await readMarks(c, session);
  assert.equal(snap.items[0].n, 1);
  assert.equal(await readMarks(fake({ url: 'https://evil.test/' }), session), null);
});

test('the picture is of the annotated tab only, with the comment box hidden around it', async () => {
  const c = fake();
  const session = { tabId: 3, windowId: 9, origin: 'https://example.com' };
  assert.deepEqual(await takePicture(c, session), { media_type: 'image/png', data: 'QUJD' });
  const ops = c.calls.filter((x) => x[0] === 'op').map((x) => [x[2], x[3]]);
  assert.deepEqual(ops, [['quiet', true], ['quiet', false]]);
  const other = fake({ activeId: 4 });
  assert.equal(await takePicture(other, session), null, 'another tab is never photographed');
  assert.equal(other.calls.some((x) => x[0] === 'capture'), false);
});

test('a picture over the limit is taken again as JPEG, or refused when it still does not fit', async () => {
  const big = `data:image/png;base64,${'A'.repeat(Math.ceil((IMAGE_MAX_BYTES * 4) / 3) + 8)}`;
  const c = fake({ shots: { png: big, jpeg: 'data:image/jpeg;base64,QUJD' } });
  assert.equal((await takePicture(c, { tabId: 3, windowId: 9 })).media_type, 'image/jpeg');
  assert.equal(await takePicture(fake({ shots: { png: big, jpeg: big.replace('png', 'jpeg') } }), { tabId: 3, windowId: 9 }), null);
  assert.equal(await takePicture(fake({ shots: { png: big } }), { tabId: 3, windowId: 9 }, { allowJpeg: false }), null);
  assert.equal(await takePicture(fake({ shots: { png: 'not a data url' } }), { tabId: 3, windowId: 9 }), null);
});

test('stopping asks the page to remove everything', async () => {
  const c = fake();
  await stopAnnotating(c, { tabId: 3 });
  assert.deepEqual(c.calls.at(-1).slice(0, 3), ['op', 3, 'stop']);
});
