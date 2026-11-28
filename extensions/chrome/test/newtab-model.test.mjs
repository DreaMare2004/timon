import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildModel, askAgents, readCache, cacheEntry, fetchModel, greetingKey, isNewTabPage, cardText, CACHE_KEY, ENABLED_KEY, CACHE_MAX_AGE_MS, LIMITS } from '../src/newtab/model.js';
import { registerNewTab, NEWTAB_PAGE } from '../src/newtab/takeover.js';

const NOW = 1_800_000_000_000;
const agent = (name, extra = {}) => ({ name, emoji: null, color: '#112233', iconUrl: null, role: null, look: null, avatar: null, ...extra });
const groups = [
  { id: 'timon', name: 'Timon', workspace: { slug: 'w', name: 'W', color: '#f0a48f' }, agents: [agent('Tim', { role: 'main' }), agent('Coder', { role: 'coder', look: { shape: 'tri' } })] },
  { id: 'site', name: 'Site', workspace: null, agents: [agent('Writer')] },
  { id: '', name: '', workspace: null, agents: [agent('Loose')] },
];
const control = {
  missions: [
    { id: 'm1', agent: 'Coder', title: 'Fix the flaky test', kind: 'task', started_at: NOW - 600_000, waiting: false },
    { id: 'm2', agent: 'Coder', title: 'Second mission', kind: 'delegated', started_at: NOW - 60_000, waiting: true },
    { id: 'm3', agent: 'Tim', title: 'Plan the release', kind: 'conversation', started_at: NOW - 300_000, waiting: false },
    { id: 'm4', agent: 'Ghost', title: '', kind: 'routine', started_at: NOW - 1000, waiting: false },
  ],
  tasks: [
    { id: 't1', title: 'Ship it', agent: 'Tim', project: 'timon', status: 'IN_PROGRESS', blocked_reason: null, updated_at: NOW - 10 },
    { id: 't2', title: 'Blocked one', agent: 'Coder', project: 'timon', status: 'BLOCKED', blocked_reason: 'Needs a key', updated_at: NOW - 20 },
  ],
};
const cards = [
  { id: 'c1', kind: 'question', agent: 'Tim', questions: [{ question: 'Which branch?', options: [] }] },
  { id: 'c2', kind: 'permission', agent: 'Coder', tool_name: 'Bash', detail: 'npm test' },
  { id: 'c3', kind: 'command', agent: 'Ghost', detail: 'sudo reboot' },
];
const conversations = [{ id: 'k1', agent: 'Writer', title: 'Pricing copy', started_at: NOW - 9000, ended_at: NOW - 5000, status: 'done' }, { id: 'k2', agent: 'Tim', preview: 'Hello', started_at: NOW - 100, status: 'running' }];

test('the greeting follows the hour of the day', () => {
  assert.equal(greetingKey(4), 'ntGreetEvening');
  assert.equal(greetingKey(5), 'ntGreetMorning');
  assert.equal(greetingKey(11), 'ntGreetMorning');
  assert.equal(greetingKey(12), 'ntGreetAfternoon');
  assert.equal(greetingKey(17), 'ntGreetAfternoon');
  assert.equal(greetingKey(18), 'ntGreetEvening');
  assert.equal(greetingKey(23), 'ntGreetEvening');
});

test('one mascot per working agent: waiting ones first, then the most recent; the latest mission names it, the count is kept', () => {
  const m = buildModel({ groups, control, cards, conversations, now: NOW });
  assert.deepEqual(m.working.map((w) => w.agent.name), ['Coder', 'Ghost', 'Tim']);
  const coder = m.working[0];
  assert.equal(coder.title, 'Second mission');
  assert.equal(coder.count, 2);
  assert.equal(coder.waiting, true);
  assert.deepEqual(coder.agent.look, { shape: 'tri' }, 'the mascot look reaches the page');
  assert.equal(m.working[1].title, 'Ghost', 'an unknown agent still shows, titled by its name');
  assert.equal(m.working[1].agent.look, null);
});

test('waiting cards, tasks, recent conversations and projects are summarised for the page', () => {
  const m = buildModel({ groups, control, cards, conversations, now: NOW });
  assert.equal(m.waitingCount, 3);
  assert.deepEqual(m.cards.map((c) => c.text), ['Which branch?', 'npm test', 'sudo reboot']);
  assert.deepEqual(m.tasks.map((t) => [t.id, t.blocked]), [['t2', true], ['t1', false]], 'blocked first');
  assert.equal(m.tasks[0].reason, 'Needs a key');
  assert.deepEqual(m.recent.map((c) => [c.title, c.running]), [['Pricing copy', false], ['Hello', true]]);
  assert.deepEqual(m.projects.map((p) => [p.name, p.agents, p.busy, p.color]), [['Timon', 2, 2, '#f0a48f'], ['Site', 1, 0, null]], 'a project with no name is not a shortcut');
});

test('the lists are capped', () => {
  const many = Array.from({ length: 30 }, (_, i) => ({ id: `m${i}`, agent: `A${i}`, title: 't', kind: 'task', started_at: NOW - i }));
  const manyCards = Array.from({ length: 9 }, (_, i) => ({ id: `c${i}`, kind: 'permission', agent: 'x', detail: 'd' }));
  const m = buildModel({ groups, control: { missions: many }, cards: manyCards, now: NOW });
  assert.equal(m.working.length, LIMITS.working);
  assert.equal(m.cards.length, LIMITS.cards);
  assert.equal(m.waitingCount, 9, 'the real count is kept');
});

test('an empty daemon gives an empty, valid model', () => {
  const m = buildModel({ now: NOW });
  assert.deepEqual([m.working, m.cards, m.tasks, m.recent, m.projects, m.agents], [[], [], [], [], [], []]);
  assert.equal(m.waitingCount, 0);
});

test('cardText reads what each card is about, as plain text', () => {
  assert.equal(cardText({ kind: 'question', questions: [{ question: 'Q?' }] }), 'Q?');
  assert.equal(cardText({ kind: 'question', message: 'M' }), 'M');
  assert.equal(cardText({ kind: 'permission', tool_name: 'Bash' }), 'Bash');
  assert.equal(cardText({ kind: 'permission', detail: 'x'.repeat(500) }).length, 200);
});

test('the Ask field offers the agents talked to last, then the main one, then the rest, once each', () => {
  const m = buildModel({ groups, control, cards, conversations, now: NOW });
  assert.deepEqual(askAgents(m).map((a) => a.name), ['Writer', 'Tim', 'Coder', 'Loose']);
  assert.deepEqual(askAgents(buildModel({ groups, now: NOW })).map((a) => a.name), ['Tim', 'Coder', 'Writer', 'Loose']);
});

test('the cache is accepted only for the daemon it came from, fresh, and with the right shape', () => {
  const conn = { baseUrl: 'http://127.0.0.1:7777', token: 'tcx_x' };
  const model = buildModel({ groups, control, cards, conversations, now: NOW });
  const entry = JSON.parse(JSON.stringify(cacheEntry(conn, model)));
  const back = readCache(entry, conn, NOW + 1000);
  assert.deepEqual(back.working.map((w) => w.agent.name), ['Coder', 'Ghost', 'Tim']);
  assert.equal(back.waitingCount, 3);
  assert.equal(readCache(entry, { baseUrl: 'http://127.0.0.1:9999' }, NOW), null, 'another daemon');
  assert.equal(readCache(entry, conn, NOW + CACHE_MAX_AGE_MS + 1), null, 'too old');
  assert.equal(readCache(entry, conn, NOW - 3_600_000), null, 'from the future');
  for (const junk of [null, undefined, 'x', {}, { base: conn.baseUrl }, { base: conn.baseUrl, model: 'x' }, { base: conn.baseUrl, model: { at: 'now' } }]) assert.equal(readCache(junk, conn, NOW), null);
});

test('a damaged cache loses the bad entries, never the page', () => {
  const conn = { baseUrl: 'http://127.0.0.1:7777' };
  const raw = { base: conn.baseUrl, model: { at: NOW, agents: [{ name: 'A' }, 7, null], working: [{ agent: { name: 'A' }, title: 't' }, { agent: 3 }, null], cards: 'oops', tasks: [{ title: 'ok' }, { title: 5 }], recent: [], projects: [{ name: 'P' }, {}] } };
  const m = readCache(raw, conn, NOW);
  assert.equal(m.agents.length, 1);
  assert.equal(m.working.length, 1);
  assert.deepEqual([m.cards, m.tasks.length, m.projects.length], [[], 1, 1]);
});

const fakeApi = (over = {}) => ({
  listAgents: async () => groups, getControl: async () => control, getPending: async () => cards, listConversations: async () => conversations, ...over,
});
const reject = (kind) => async () => { throw Object.assign(new Error(kind), { kind }); };

test('fetchModel builds the model from the four reads', async () => {
  const m = await fetchModel(fakeApi(), { baseUrl: 'x' }, NOW);
  assert.equal(m.working.length, 3);
  assert.equal(m.recent.length, 2);
});

test('one failing read leaves the rest of the page; all failing, or an expired token, is thrown', async () => {
  const partial = await fetchModel(fakeApi({ getPending: reject('http') }), {}, NOW);
  assert.equal(partial.waitingCount, 0);
  assert.equal(partial.working.length, 3);
  await assert.rejects(fetchModel(fakeApi({ listAgents: reject('unreachable'), getControl: reject('unreachable'), getPending: reject('unreachable'), listConversations: reject('unreachable') }), {}, NOW), { kind: 'unreachable' });
  await assert.rejects(fetchModel(fakeApi({ getControl: reject('unauthorized') }), {}, NOW), { kind: 'unauthorized' });
});

test('Chrome\'s own new tab page is recognised, never a normal page nor a private window', () => {
  for (const url of ['chrome://newtab/', 'chrome://new-tab-page/', 'chrome-search://local-ntp/local-ntp.html']) assert.equal(isNewTabPage({ pendingUrl: url }), true, url);
  assert.equal(isNewTabPage({ url: 'chrome://newtab/' }), true);
  assert.equal(isNewTabPage({ pendingUrl: 'https://example.com/', url: '' }), false);
  assert.equal(isNewTabPage({ pendingUrl: 'chrome://newtab/', incognito: true }), false);
  assert.equal(isNewTabPage({ url: 'chrome://settings/' }), false);
  assert.equal(isNewTabPage(undefined), false);
});

// A chrome double for the takeover: what the listener reads and writes.
function fakeChrome(enabled) {
  const calls = [];
  let listener;
  return {
    calls, fire: (tab) => listener(tab),
    tabs: { onCreated: { addListener: (fn) => { listener = fn; } }, update: async (id, props) => { calls.push([id, props]); } },
    storage: { local: { get: async () => (enabled === undefined ? {} : { [ENABLED_KEY]: enabled }) } },
    runtime: { getURL: (p) => `chrome-extension://abc/${p}` },
  };
}

test('with the option on, a new tab page becomes the Timon tab', async () => {
  const c = fakeChrome(true);
  registerNewTab(c);
  await c.fire({ id: 5, pendingUrl: 'chrome://newtab/' });
  assert.deepEqual(c.calls, [[5, { url: `chrome-extension://abc/${NEWTAB_PAGE}` }]]);
});

test('off by default: with the option off or never set, no tab is touched', async () => {
  for (const enabled of [false, undefined, 'yes', 1]) {
    const c = fakeChrome(enabled);
    registerNewTab(c);
    await c.fire({ id: 5, pendingUrl: 'chrome://newtab/' });
    assert.deepEqual(c.calls, [], String(enabled));
  }
});

test('other tabs are left alone even with the option on, and a tab that closed meanwhile is no error', async () => {
  const c = fakeChrome(true);
  registerNewTab(c);
  await c.fire({ id: 6, pendingUrl: 'https://example.com/' });
  await c.fire({ pendingUrl: 'chrome://newtab/' });
  assert.deepEqual(c.calls, []);
  c.tabs.update = async () => { throw new Error('No tab with id'); };
  await c.fire({ id: 7, pendingUrl: 'chrome://newtab/' });
});

test('the cache key and the option key are distinct storage entries', () => {
  assert.notEqual(CACHE_KEY, ENABLED_KEY);
});
