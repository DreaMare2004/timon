import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerMenus, createMenus, MENU_ASK, MENU_ZONE, MENU_TASK, MENU_KEEP, MENU_ANNOTATE, MENU_WATCH } from '../src/ask/menu.js';
import { PENDING_KEY } from '../src/ask/store.js';

function fakeChrome() {
  const calls = { created: [], opened: [], captured: 0, executed: [], badge: [] };
  const session = {};
  const l = { clicked: [], message: [] };
  return {
    calls, session, l,
    i18n: { getMessage: (k) => `<${k}>` },
    runtime: { id: 'self', onInstalled: { addListener() {} }, onStartup: { addListener() {} }, onMessage: { addListener: (f) => l.message.push(f) } },
    contextMenus: { removeAll: (cb) => cb(), create: (o) => calls.created.push(o), onClicked: { addListener: (f) => l.clicked.push(f) } },
    storage: { session: { set: async (o) => { Object.assign(session, o); } } },
    sidePanel: { open: async (o) => { calls.opened.push(o); } },
    action: { setBadgeText: (o) => calls.badge.push(o), setBadgeBackgroundColor() {} },
    scripting: { executeScript: async (o) => { calls.executed.push(o); } },
    tabs: { captureVisibleTab: async () => { calls.captured += 1; return ''; } },
  };
}
const tab = { id: 5, windowId: 1, url: 'https://example.com/a', title: 'Example' };

test('the menu has its items, the first on a selection, a link or an image', () => {
  const c = fakeChrome();
  createMenus(c);
  assert.deepEqual(c.calls.created.map((o) => o.id), [MENU_ASK, MENU_ZONE, MENU_TASK, MENU_KEEP, MENU_ANNOTATE, MENU_WATCH]);
  assert.deepEqual(c.calls.created[0].contexts, ['selection', 'link', 'image']);
});

test('"Ask Timon" opens the panel on that tab and leaves the request for it', async () => {
  const c = fakeChrome();
  registerMenus(c);
  c.l.clicked[0]({ menuItemId: MENU_ASK, pageUrl: tab.url, selectionText: 'why?' }, tab);
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(c.calls.opened, [{ tabId: 5 }]);
  assert.equal(c.session[PENDING_KEY].kind, 'selection');
  assert.equal(c.session[PENDING_KEY].text, 'why?');
});

test('a click that names nothing shareable does nothing', async () => {
  const c = fakeChrome();
  registerMenus(c);
  c.l.clicked[0]({ menuItemId: MENU_ASK, pageUrl: 'chrome://settings', selectionText: 'x' }, { ...tab, url: 'chrome://settings' });
  c.l.clicked[0]({ menuItemId: MENU_ZONE }, { ...tab, url: 'file:///etc/passwd' });
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(c.calls.opened.length, 0);
  assert.equal(c.calls.executed.length, 0);
  assert.equal(PENDING_KEY in c.session, false);
});

test('the lasso overlay goes into the clicked tab only, and only an answer from a tab being drawn on is taken', async () => {
  const c = fakeChrome();
  registerMenus(c);
  c.l.clicked[0]({ menuItemId: MENU_ZONE, pageUrl: tab.url }, tab);
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(c.calls.executed.length, 1);
  assert.deepEqual(c.calls.executed[0].target, { tabId: 5 });
  const answer = { type: 'lasso-result', rect: { x: 1, y: 1, w: 50, h: 50 }, viewport: { width: 100, height: 100 } };
  // Another tab, another extension: ignored, no capture.
  c.l.message[0](answer, { id: 'self', tab: { id: 99 } });
  c.l.message[0](answer, { id: 'other', tab: { id: 5 } });
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(c.calls.captured, 0);
  // Cancelled (Escape): the session ends without a capture.
  c.l.message[0]({ ...answer, rect: null }, { id: 'self', tab: { id: 5 } });
  c.l.message[0](answer, { id: 'self', tab: { id: 5 } });
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(c.calls.captured, 0, 'a second answer from the same tab is not a drawing in progress');
});

test('"Annotate" and "Watch" open the panel on that tab and leave the view to open', async () => {
  const c = fakeChrome();
  registerMenus(c);
  c.l.clicked[0]({ menuItemId: MENU_ANNOTATE, pageUrl: tab.url }, tab);
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(c.calls.opened, [{ tabId: 5 }]);
  assert.equal(c.session['timon.openView'], 'annotate');
  c.l.clicked[0]({ menuItemId: MENU_WATCH, pageUrl: tab.url }, tab);
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(c.session['timon.openView'], 'watch-form');
});
