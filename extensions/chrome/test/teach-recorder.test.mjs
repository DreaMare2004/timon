import { test } from 'node:test';
import assert from 'node:assert/strict';
import { navigationEvent, startRecording } from '../src/teach/recorder.js';
import { dueRoutines, runRoutineTick, skillOfNotification, registerRoutineClicks, NOTIFICATION_PREFIX } from '../src/teach/routines.js';

function fakeChrome(url = 'https://a.example/start') {
  const listeners = { message: [], updated: [], removed: [] };
  const injected = [];
  const store = { local: {}, session: {} };
  const area = (name) => ({
    get: async (key) => (typeof key === 'string' ? (key in store[name] ? { [key]: store[name][key] } : {}) : { ...store[name] }),
    set: async (o) => { Object.assign(store[name], o); },
    remove: async (k) => { delete store[name][k]; },
  });
  const calls = { notifications: [], tabs: [], panel: [], badge: [], cleared: [] };
  const clicked = [];
  const chromeApi = {
    runtime: { id: 'ext', getURL: (p) => `chrome-extension://ext/${p}`, onMessage: { addListener: (f) => listeners.message.push(f), removeListener: (f) => listeners.message.splice(listeners.message.indexOf(f), 1) } },
    tabs: {
      get: async () => ({ id: 7, url }), create: async (o) => { calls.tabs.push(o); return { id: 99 }; },
      onUpdated: { addListener: (f) => listeners.updated.push(f), removeListener: (f) => listeners.updated.splice(listeners.updated.indexOf(f), 1) },
      onRemoved: { addListener: (f) => listeners.removed.push(f), removeListener: (f) => listeners.removed.splice(listeners.removed.indexOf(f), 1) },
    },
    scripting: { executeScript: async ({ target, args }) => { injected.push([target.tabId, args[0]]); } },
    storage: { local: area('local'), session: area('session') },
    notifications: { create: async (id, o) => { calls.notifications.push([id, o]); }, clear: async (id) => { calls.cleared.push(id); }, onClicked: { addListener: (f) => clicked.push(f) } },
    sidePanel: { open: async (o) => { calls.panel.push(o); } },
    action: { setBadgeText: async (o) => { calls.badge.push(o); } },
  };
  return { chromeApi, listeners, injected, store, calls, clicked };
}

test('navigation inside the site is a step; the same address, or a page we cannot drive, is not', () => {
  assert.deepEqual(navigationEvent({ url: 'https://a.example/b' }, { url: 'https://a.example/b' }, 'https://a.example/a'), { kind: 'navigate', url: 'https://a.example/b' });
  assert.equal(navigationEvent({ url: 'https://a.example/a' }, {}, 'https://a.example/a'), null);
  assert.equal(navigationEvent({ status: 'loading' }, {}, 'x'), null);
  assert.equal(navigationEvent({ url: 'chrome://settings' }, { url: 'chrome://settings' }, 'https://a.example/'), null);
});

test('recording listens to its own tab only, follows it from page to page, and stops cleanly', async () => {
  const f = fakeChrome();
  const events = [];
  const ended = [];
  const rec = await startRecording({ tabId: 7, browser: f.chromeApi, onEvent: (e) => events.push(e), onEnd: (r) => ended.push(r) });
  assert.deepEqual(f.injected, [[7, 'start']]);
  const [onMessage] = f.listeners.message;
  onMessage({ type: 'teach-event', event: { kind: 'click' } }, { id: 'ext', tab: { id: 7 } });
  onMessage({ type: 'teach-event', event: { kind: 'other-tab' } }, { id: 'ext', tab: { id: 8 } });
  onMessage({ type: 'teach-event', event: { kind: 'stranger' } }, { id: 'someone-else', tab: { id: 7 } });
  onMessage({ type: 'unrelated' }, { id: 'ext', tab: { id: 7 } });
  assert.deepEqual(events, [{ kind: 'click' }]);
  f.listeners.updated[0](7, { url: 'https://a.example/next' }, { url: 'https://a.example/next' });
  f.listeners.updated[0](7, { status: 'complete' }, { url: 'https://a.example/next' });
  f.listeners.updated[0](8, { url: 'https://elsewhere.example/' }, {});
  assert.deepEqual(events.at(-1), { kind: 'navigate', url: 'https://a.example/next' });
  assert.deepEqual(f.injected, [[7, 'start'], [7, 'start']], 'the script is injected again once the new page has loaded');
  await rec.stop();
  assert.deepEqual(f.injected.at(-1), [7, 'stop']);
  assert.deepEqual([f.listeners.message.length, f.listeners.updated.length, f.listeners.removed.length], [0, 0, 0]);
  assert.deepEqual(ended, []);
});

test('closing the recorded tab ends the recording', async () => {
  const f = fakeChrome();
  const ended = [];
  await startRecording({ tabId: 7, browser: f.chromeApi, onEvent: () => {}, onEnd: (r) => ended.push(r) });
  f.listeners.removed[0](8);
  assert.deepEqual(ended, []);
  f.listeners.removed[0](7);
  assert.deepEqual(ended, ['closed']);
  assert.equal(f.listeners.message.length, 0);
});

const skill = (id, routine, extra = {}) => ({ id, title: id, agents: ['scout'], start_url: 'https://a.example/', routine, ...extra });
const routine = (last) => ({ id: 'r', enabled: true, last_run_at: last });

test('a routine is due only when it fired after the last time we looked; the first sight only records', () => {
  const first = dueRoutines([skill('chrome-a', routine(100)), skill('chrome-b', null)], {});
  assert.deepEqual(first.due, []);
  assert.deepEqual(first.seen, { 'chrome-a': 100 });
  const quiet = dueRoutines([skill('chrome-a', routine(100))], first.seen);
  assert.deepEqual(quiet.due, []);
  const fired = dueRoutines([skill('chrome-a', routine(200))], first.seen);
  assert.deepEqual(fired.due.map((s) => [s.id, s.firedAt]), [['chrome-a', 200]]);
  assert.equal(fired.seen['chrome-a'], 200);
  assert.deepEqual(dueRoutines([skill('chrome-a', { ...routine(300), enabled: false })], first.seen).due, []);
  assert.deepEqual(dueRoutines([skill('chrome-a', { id: 'r', enabled: true, last_run_at: null })], first.seen).due, []);
});

test('the tick notifies a fired routine once and remembers it; a failing daemon changes nothing', async () => {
  const f = fakeChrome();
  const list = [skill('chrome-a', routine(100))];
  const api = { listTaughtSkills: async () => list };
  const translate = (k, ...a) => `${k}:${a.join(',')}`;
  await runRoutineTick({ conn: {}, api, browser: f.chromeApi, translate });
  assert.equal(f.calls.notifications.length, 0);
  list[0] = skill('chrome-a', routine(500));
  await runRoutineTick({ conn: {}, api, browser: f.chromeApi, translate });
  assert.equal(f.calls.notifications.length, 1);
  const [id, options] = f.calls.notifications[0];
  assert.equal(id, `${NOTIFICATION_PREFIX}chrome-a-500`);
  assert.equal(options.title, 'routineNotifTitle:chrome-a');
  assert.equal(options.message, 'routineNotifMessage:scout');
  await runRoutineTick({ conn: {}, api, browser: f.chromeApi, translate });
  assert.equal(f.calls.notifications.length, 1, 'not twice');
  await runRoutineTick({ conn: {}, api: { listTaughtSkills: async () => { throw new Error('down'); } }, browser: f.chromeApi, translate });
});

test('a routine of a skill nobody has any more is not notified', async () => {
  const f = fakeChrome();
  const list = [skill('chrome-a', routine(100), { agents: [] })];
  const api = { listTaughtSkills: async () => list };
  await runRoutineTick({ conn: {}, api, browser: f.chromeApi, translate: (k) => k });
  list[0] = skill('chrome-a', routine(900), { agents: [] });
  await runRoutineTick({ conn: {}, api, browser: f.chromeApi, translate: (k) => k });
  assert.equal(f.calls.notifications.length, 0);
});

test('the skill of a notification is read from its id', () => {
  assert.equal(skillOfNotification('timon-replay-chrome-pay-2-1764000000000'), 'chrome-pay-2');
  assert.equal(skillOfNotification('timon-watch-1-1'), null);
});

test('a click on the notification opens the journey in a tab and asks the panel to take the lend', async () => {
  const f = fakeChrome();
  registerRoutineClicks(f.chromeApi);
  await f.chromeApi.storage.local.set({ [`${NOTIFICATION_PREFIX}chrome-a`]: { skill: 'chrome-a', title: 'A', agent: 'scout', url: 'https://a.example/' } });
  await f.clicked[0](`${NOTIFICATION_PREFIX}chrome-a-500`);
  assert.deepEqual(f.calls.tabs, [{ url: 'https://a.example/', active: true }]);
  assert.deepEqual(f.calls.panel, [{ tabId: 99 }]);
  const pending = f.store.session['timon.pendingAsk'];
  assert.equal(pending.kind, 'replay');
  assert.equal(pending.agent, 'scout');
  assert.equal(pending.skill, 'chrome-a');
  await f.clicked[0]('timon-watch-1-1');
  assert.equal(f.calls.tabs.length, 1, 'another notification is not ours');
});

test('when Chrome refuses to open the panel, a badge says something is waiting', async () => {
  const f = fakeChrome();
  f.chromeApi.sidePanel.open = async () => { throw new Error('no gesture'); };
  registerRoutineClicks(f.chromeApi);
  await f.chromeApi.storage.local.set({ [`${NOTIFICATION_PREFIX}chrome-a`]: { skill: 'chrome-a', title: 'A', agent: 'scout', url: 'https://a.example/' } });
  await f.clicked[0](`${NOTIFICATION_PREFIX}chrome-a-500`);
  assert.deepEqual(f.calls.badge, [{ text: '1' }]);
});
