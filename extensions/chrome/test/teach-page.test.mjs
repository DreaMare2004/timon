import { test } from 'node:test';
import assert from 'node:assert/strict';
import { teachPageScript } from '../src/teach/page-script.js';

// A page as plain objects: just what the injected script touches.
class FakeElement {
  constructor(tag, { id = '', attrs = {}, text = '', parent = null, value = '', type, labels = [] } = {}) {
    Object.assign(this, { nodeType: 1, tagName: tag.toUpperCase(), id, innerText: text, parentElement: parent, previousElementSibling: null, children: [], labels, attrs: { ...attrs, ...(type ? { type } : {}) } });
    this._value = value;
    if (parent) { this.previousElementSibling = parent.children.at(-1) ?? null; parent.children.push(this); }
  }
  get value() { return this.valueReads ? (this.valueReads.n++, this._value) : this._value; }
  set value(v) { this._value = v; }
  getAttribute(n) { return n in this.attrs ? this.attrs[n] : null; }
  hasAttribute(n) { return n in this.attrs; }
}

function setup() {
  const listeners = { document: {}, window: {} };
  const timers = [];
  const root = new FakeElement('html');
  const body = new FakeElement('body', { parent: root });
  const all = [];
  const make = (tag, opts = {}) => { const e = new FakeElement(tag, { parent: body, ...opts }); all.push(e); return e; };
  const matches = (e, sel) => {
    if (sel.startsWith('#')) return e.id === sel.slice(1);
    const m = /^(\w+)\[([\w-]+)="(.*)"\]$/.exec(sel);
    return !!m && e.tagName.toLowerCase() === m[1] && e.getAttribute(m[2]) === m[3];
  };
  const sent = [];
  const doc = {
    addEventListener: (n, f) => { listeners.document[n] = f; }, removeEventListener: (n) => { delete listeners.document[n]; },
    querySelectorAll: (sel) => all.filter((e) => matches(e, sel)), querySelector: (sel) => all.find((e) => matches(e, sel)) ?? null,
  };
  const win = {
    scrollY: 0, addEventListener: (n, f) => { listeners.window[n] = f; }, removeEventListener: (n) => { delete listeners.window[n]; },
  };
  const saved = Object.fromEntries(['document', 'window', 'Element', 'chrome', 'setTimeout', 'clearTimeout'].map((k) => [k, globalThis[k]]));
  Object.assign(globalThis, {
    document: doc, window: win, Element: FakeElement, chrome: { runtime: { sendMessage: (m) => sent.push(m.event) } },
    setTimeout: (fn) => { timers.push(fn); return timers.length; }, clearTimeout: (id) => { if (id) timers[id - 1] = null; },
  });
  return {
    make, sent, listeners, win, timers,
    fire: (name, e) => listeners.document[name]?.(e),
    runTimers: () => { for (const t of timers.splice(0)) t?.(); },
    restore: () => Object.assign(globalThis, saved),
  };
}
const withPage = (fn) => () => { const page = setup(); try { return fn(page); } finally { page.restore(); } };

test('a click is reported as the clickable element, by role, name and the most stable selector', withPage((p) => {
  const form = p.make('div');
  const button = p.make('button', { id: 'pay-now', text: ' Pay   now ' });
  const icon = new FakeElement('svg', { parent: button });
  assert.equal(teachPageScript('start'), true);
  p.fire('click', { target: icon, isTrusted: true });
  assert.deepEqual(p.sent, [{ kind: 'click', target: { tag: 'button', selector: '#pay-now', role: 'button', name: 'Pay now' } }]);
  void form;
}));

test('an unstable id gives way to a test attribute, then to a short path', withPage((p) => {
  const a = p.make('button', { id: 'btn-48211930', attrs: { 'data-testid': 'checkout' }, text: 'Checkout' });
  const b = p.make('a', { text: 'Home' });
  teachPageScript('start');
  p.fire('click', { target: a, isTrusted: true });
  p.fire('click', { target: b, isTrusted: true });
  assert.equal(p.sent[0].target.selector, 'button[data-testid="checkout"]');
  assert.equal(p.sent[1].target.selector, 'body > a:nth-of-type(1)');
  assert.equal(p.sent[1].target.role, 'link');
}));

test('typing is one step per field, sent when the person leaves it; a click into the field is not a step', withPage((p) => {
  const email = p.make('input', { type: 'text', attrs: { name: 'email', placeholder: 'Email' }, value: '' });
  const other = p.make('button', { text: 'Next' });
  teachPageScript('start');
  p.fire('click', { target: email, isTrusted: true });
  email.value = 'a'; p.fire('input', { target: email });
  email.value = 'me@example.com'; p.fire('input', { target: email });
  assert.deepEqual(p.sent, [], 'nothing per keystroke');
  p.fire('click', { target: other, isTrusted: true });
  assert.equal(p.sent.length, 2);
  assert.deepEqual(p.sent[0], { kind: 'type', target: { tag: 'input', selector: 'input[name="email"]', role: 'textbox', name: 'Email' }, value: 'me@example.com' });
  assert.equal(p.sent[1].kind, 'click');
}));

test('Enter sends what was typed first, then the key', withPage((p) => {
  const q = p.make('input', { type: 'search', attrs: { name: 'q' }, value: 'shoes' });
  teachPageScript('start');
  p.fire('input', { target: q });
  p.fire('keydown', { key: 'Enter', isTrusted: true });
  assert.deepEqual(p.sent.map((e) => e.kind), ['type', 'key']);
  p.fire('keydown', { key: 'a', isTrusted: true });
  p.fire('keydown', { key: 'Enter', ctrlKey: true, isTrusted: true });
  assert.equal(p.sent.length, 2, 'ordinary keys and shortcuts are not steps');
}));

test('the value of a password, payment or one-time-code field is never read', withPage((p) => {
  const fields = [
    p.make('input', { type: 'password', attrs: { name: 'pw' } }),
    p.make('input', { type: 'text', attrs: { name: 'cardnumber' } }),
    p.make('input', { type: 'text', attrs: { name: 'code', autocomplete: 'one-time-code' } }),
    p.make('input', { type: 'text', attrs: { name: 'x', autocomplete: 'cc-number' } }),
    p.make('input', { type: 'text', id: 'iban' }),
  ];
  let reads = 0;
  for (const f of fields) {
    Object.defineProperty(f, 'value', { get() { reads++; return 'TOPSECRET'; }, set() {} });
    f.textContent = 'TOPSECRET';
  }
  teachPageScript('start');
  for (const f of fields) { p.fire('input', { target: f }); p.fire('change', { target: f }); }
  assert.equal(reads, 0, 'the page script never touched the value');
  assert.equal(p.sent.length, fields.length);
  for (const e of p.sent) { assert.equal(e.sensitive, true); assert.ok(!('value' in e)); assert.ok(!JSON.stringify(e).includes('TOPSECRET')); }
}));

test('a list choice is a step carrying what was chosen', withPage((p) => {
  const select = p.make('select', { attrs: { 'aria-label': 'Country' } });
  select.selectedOptions = [{ textContent: ' France ' }];
  teachPageScript('start');
  p.fire('change', { target: select });
  assert.deepEqual(p.sent.map((e) => [e.kind, e.label]), [['click', 'Choose “France” in Country']]);
}));

test('scrolling is reported once the person stops, only when it went far enough', withPage((p) => {
  teachPageScript('start');
  p.win.scrollY = 50;
  p.listeners.window.scroll();
  p.runTimers();
  assert.deepEqual(p.sent, []);
  p.win.scrollY = 900;
  p.listeners.window.scroll();
  p.runTimers();
  assert.deepEqual(p.sent, [{ kind: 'scroll', direction: 'down' }]);
}));

test('stop sends the field being typed, then listens to nothing', withPage((p) => {
  const q = p.make('input', { type: 'text', attrs: { name: 'q' }, value: 'half' });
  teachPageScript('start');
  p.fire('input', { target: q });
  assert.equal(teachPageScript('stop'), true);
  assert.equal(p.sent.length, 1);
  assert.deepEqual(Object.keys(p.listeners.document), []);
  assert.equal(teachPageScript('unknown'), null);
}));

test('a click the page made by itself is ignored', withPage((p) => {
  const b = p.make('button', { text: 'Go' });
  teachPageScript('start');
  p.fire('click', { target: b, isTrusted: false });
  assert.deepEqual(p.sent, []);
}));

test('the name of a control wrapped in its label is the label\'s words, not the options inside it', withPage((p) => {
  const select = p.make('select', { id: 'country' });
  select.selectedOptions = [{ textContent: 'Portugal' }];
  select.labels = [{ childNodes: [{ nodeType: 3, textContent: 'Country' }, { nodeType: 1, tagName: 'SELECT', textContent: 'France Portugal' }], innerText: 'Country France Portugal' }];
  teachPageScript('start');
  p.fire('change', { target: select });
  assert.equal(p.sent[0].label, 'Choose “Portugal” in Country');
}));
