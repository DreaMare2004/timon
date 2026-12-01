import { test } from 'node:test';
import assert from 'node:assert/strict';

// A minimal DOM: what dom.js, icons.js and the view touch, nothing more. Text lives in nodes, never in markup.
class FakeNode {
  constructor(tag) { this.tag = tag; this.attrs = new Map(); this.children = []; this.style = { setProperty: (k, v) => { this.styleProps[k] = v; } }; this.styleProps = {}; this.listeners = {}; this.className = ''; this.value = ''; this.disabled = false; this.hidden = false; }
  setAttribute(k, v) { this.attrs.set(k, String(v)); if (k === 'hidden') this.hidden = true; }
  getAttribute(k) { return this.attrs.get(k) ?? null; }
  append(...kids) { for (const k of kids) this.children.push(typeof k === 'string' ? { text: k } : k); }
  replaceChildren(...kids) { this.children = []; this.append(...kids); }
  addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); }
  async dispatch(type, event = { preventDefault() {} }) { for (const fn of this.listeners[type] ?? []) await fn(event); }
  set textContent(v) { this.children = [{ text: String(v) }]; }
  get textContent() { return this.text(); }
  text() { return this.children.map((c) => (c instanceof FakeNode ? c.text() : c.text)).join(''); }
  find(pred, out = []) { if (pred(this)) out.push(this); for (const c of this.children) if (c instanceof FakeNode) c.find(pred, out); return out; }
  hasClass(name) { return this.className.split(/\s+/).includes(name); }
}
globalThis.document = { createElement: (tag) => new FakeNode(tag), createElementNS: (_ns, tag) => new FakeNode(tag) };
globalThis.chrome = { i18n: { getUILanguage: () => 'en' } };

const { createNewTab } = await import('../src/views/newtab.js');
const { buildModel } = await import('../src/newtab/model.js');

const NOW = 1_800_000_000_000;
const agent = (name, extra = {}) => ({ name, emoji: null, color: null, iconUrl: null, role: null, look: null, avatar: null, ...extra });
const groups = [{ id: 'timon', name: 'Timon', workspace: { slug: 'w', name: 'W', color: '#f0a48f' }, agents: [agent('Tim', { role: 'main' }), agent('Coder')] }];
const model = buildModel({
  groups, now: NOW,
  control: {
    missions: [{ id: 'm1', agent: 'Coder', title: 'Fix the flaky test', kind: 'task', started_at: NOW - 600_000, waiting: true }],
    tasks: [{ id: 't1', title: 'Publish the beta', agent: 'Tim', project: 'timon', status: 'BLOCKED', blocked_reason: 'Waiting for the key', updated_at: NOW }],
  },
  cards: [{ id: 'c1', kind: 'question', agent: 'Tim', questions: [{ question: 'Which branch?', options: [] }] }],
  conversations: [{ id: 'k1', agent: 'Tim', title: 'Release notes', started_at: NOW - 3_600_000, ended_at: NOW - 3_000_000, status: 'done' }],
});

// Messages are their own keys, with the substitutions appended: the test reads the page through them.
const t = (key, ...subs) => (subs.length ? `${key}(${subs.join(',')})` : key);
function setup(over = {}) {
  const log = { avatars: [], released: 0, asked: [], opened: [], control: 0, app: [] };
  const ctx = {
    t, locale: 'en', now: () => NOW, hour: () => 9,
    avatarOf: (a, size, state) => { log.avatars.push([a.name, size, state]); const n = new FakeNode('span'); n.className = `avatar ${size}`; return n; },
    releaseAvatars: () => { log.released += 1; },
    onAsk: async (name, text) => { log.asked.push([name, text]); return { mission: 'mission-1' }; },
    onOpenConversation: (a, id) => log.opened.push([a.name, id]),
    onOpenControl: () => { log.control += 1; },
    onOpenApp: (p) => log.app.push(p.name),
    ...over,
  };
  const view = createNewTab(ctx);
  return { view, log };
}
const buttons = (node) => node.find((n) => n.tag === 'button');

test('the page greets, then counts who works and who waits', () => {
  const { view } = setup();
  view.update(model);
  const text = view.node.text();
  assert.match(text, /ntGreetMorning/);
  assert.match(text, /ntSummaryWorking\(1\) · ntSummaryWaiting\(1\)/);
});

test('a working agent gets a large living mascot, in its waiting state when it asks something', () => {
  const { view, log } = setup();
  view.update(model);
  assert.ok(log.avatars.some(([name, size, state]) => name === 'Coder' && size === 'lg' && state === 'waiting'));
  assert.ok(log.avatars.some(([name, size, state]) => name === 'Tim' && size === 'sm' && state === 'waiting'), 'the asking agent in the waiting list');
  assert.match(view.node.text(), /Coder/);
  assert.match(view.node.text(), /Fix the flaky test/);
});

test('every repaint releases the mascots of the one before', () => {
  const { view, log } = setup();
  view.update(model);
  view.update(model);
  assert.equal(log.released, 2);
});

test('waiting questions, blocked tasks and recent conversations are listed in text', () => {
  const { view } = setup();
  view.update(model);
  const text = view.node.text();
  assert.match(text, /Which branch\?/);
  assert.match(text, /Publish the beta/);
  assert.match(text, /Waiting for the key/);
  assert.match(text, /taskBlocked/);
  assert.match(text, /Release notes/);
  assert.match(text, /Timon/);
  assert.match(text, /ntProjectAgents\(2\)/);
});

test('nothing is written as markup: data with tags stays text', () => {
  const evil = buildModel({ groups, now: NOW, control: { missions: [{ id: 'm', agent: 'Coder', title: '<img src=x onerror=alert(1)>', kind: 'task', started_at: NOW }] }, cards: [], conversations: [] });
  const { view } = setup();
  view.update(evil);
  assert.ok(view.node.text().includes('<img src=x onerror=alert(1)>'));
  assert.equal(view.node.find((n) => n.tag === 'img' && n.getAttribute('onerror')).length, 0);
});

test('a project colour is applied only when it is a plain hex value', () => {
  const bad = buildModel({ groups: [{ ...groups[0], workspace: { slug: 'w', name: 'W', color: 'red; background:url(x)' } }], now: NOW });
  const { view } = setup();
  view.update(bad);
  assert.deepEqual(view.node.find((n) => n.hasClass('dot')).map((n) => n.styleProps.background), [undefined]);
  view.update(model);
  assert.deepEqual(view.node.find((n) => n.hasClass('dot')).map((n) => n.styleProps.background), ['#f0a48f']);
});

test('an empty daemon shows the calm states, not blank boxes', () => {
  const { view } = setup();
  view.update(buildModel({ now: NOW }));
  const text = view.node.text();
  for (const key of ['ntSummaryIdle', 'ntNobodyWorking', 'controlNoTasks', 'noConversations', 'ntNoProjects']) assert.match(text, new RegExp(key));
  assert.equal(view.node.find((n) => n.hasClass('nt-waiting'))[0].hidden, true, 'no waiting card, no box');
});

test('offline, the cached page stays with a warning', () => {
  const { view } = setup();
  view.update(model, { offline: true });
  assert.match(view.node.text(), /ntOffline/);
  view.update(model);
  assert.doesNotMatch(view.node.text(), /ntOffline/);
});

test('the Ask field lists the agents, recent first, and sends to the chosen one', async () => {
  const { view, log } = setup();
  view.update(model);
  const select = view.node.find((n) => n.tag === 'select')[0];
  assert.deepEqual(select.children.map((o) => o.children[0].text), ['Tim', 'Coder']);
  select.value = 'Coder';
  const input = view.node.find((n) => n.tag === 'input')[0];
  input.value = '  Run the tests  ';
  await view.node.find((n) => n.tag === 'form')[0].dispatch('submit');
  assert.deepEqual(log.asked, [['Coder', 'Run the tests']]);
  assert.equal(input.value, '', 'cleared once sent');
  assert.match(view.node.text(), /ntAskSent\(Coder\)/);
  const open = buttons(view.node).find((b) => b.text() === 'ntAskOpen');
  open.listeners.click[0]();
  assert.deepEqual(log.opened.at(-1), ['Coder', 'mission-1']);
});

test('an empty question is not sent, and a failure is said without losing the text', async () => {
  const { view, log } = setup({ onAsk: async () => { throw Object.assign(new Error('x'), { kind: 'unreachable' }); } });
  view.update(model);
  const input = view.node.find((n) => n.tag === 'input')[0];
  const form = view.node.find((n) => n.tag === 'form')[0];
  // A real select starts on its first option; the double does not.
  view.node.find((n) => n.tag === 'select')[0].value = 'Tim';
  input.value = '   ';
  await form.dispatch('submit');
  assert.equal(log.asked.length, 0);
  input.value = 'Hello';
  await form.dispatch('submit');
  assert.equal(input.value, 'Hello');
  assert.match(view.node.text(), /daemonUnreachable/);
});

test('a refresh keeps what the person typed and the agent they chose', () => {
  const { view } = setup();
  view.update(model);
  const select = view.node.find((n) => n.tag === 'select')[0];
  const input = view.node.find((n) => n.tag === 'input')[0];
  select.value = 'Coder';
  input.value = 'half a question';
  view.update(model);
  assert.equal(select.value, 'Coder');
  assert.equal(input.value, 'half a question');
});

test('without any agent the field is disabled', () => {
  const { view } = setup();
  view.update(buildModel({ now: NOW }));
  assert.equal(view.node.find((n) => n.tag === 'input')[0].disabled, true);
});

test('clicking a card, a working agent, a conversation or a project reaches the right action', () => {
  const { view, log } = setup();
  view.update(model);
  const click = (label) => buttons(view.node).find((b) => b.text().includes(label)).listeners.click[0]();
  click('Which branch?');
  assert.equal(log.control, 1);
  click('Fix the flaky test');
  assert.deepEqual(log.opened.at(-1), ['Coder', undefined]);
  click('Release notes');
  assert.deepEqual(log.opened.at(-1), ['Tim', 'k1']);
  click('Timon');
  assert.deepEqual(log.app, ['Timon']);
});
