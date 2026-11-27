import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classifyTabUrl, buildPageContext, truncateUtf8, domainOf, readPage, PAGE_MAX_BYTES } from '../src/page.js';

// ---- a minimal DOM: just what readPage() touches ---------------------------
const BLOCK = new Set(['DIV', 'P', 'H1', 'BODY', 'FORM', 'SECTION']);
function text(value) { return { nodeType: 3, nodeValue: value }; }
function el(tag, attrs = {}, ...children) {
  const node = {
    nodeType: 1, tagName: tag.toUpperCase(), childNodes: children, hidden: attrs.hidden === true,
    isContentEditable: attrs.contenteditable === 'true', style: attrs.style ?? {},
    getAttribute: (n) => (n in attrs ? String(attrs[n]) : null),
    hasAttribute: (n) => n in attrs,
    closest(selector) {
      const wanted = selector.split(',').map((s) => s.replace(/\[.*\]/, '').toUpperCase());
      for (let n = node; n; n = n.parent) {
        if (wanted.includes(n.tagName) || (n.isContentEditable && selector.includes('contenteditable'))) return n;
      }
      return null;
    },
  };
  for (const c of children) c.parent = node;
  node.parentElement = null;
  return node;
}
function installDom(body, { selection = null, active = null } = {}) {
  globalThis.document = { body, title: 'T', activeElement: active };
  globalThis.location = { href: 'https://example.com/p' };
  globalThis.getComputedStyle = (n) => ({
    display: n.style.display ?? (BLOCK.has(n.tagName) ? 'block' : 'inline'),
    visibility: n.style.visibility ?? 'visible',
  });
  globalThis.window = {
    getSelection: () => selection ?? { isCollapsed: true, rangeCount: 0, toString: () => '' },
  };
}

test('readPage keeps visible text and drops forms, hidden content, scripts and editable regions', () => {
  installDom(el('body', {},
    el('h1', {}, text('Hello  world')),
    el('p', {}, text('Visible '), el('b', {}, text('bold'))),
    el('p', { style: { display: 'none' } }, text('SECRET-HIDDEN')),
    el('p', { hidden: true }, text('SECRET-ATTR')),
    el('p', { style: { visibility: 'hidden' } }, text('SECRET-INVISIBLE')),
    el('script', {}, text('var token="SECRET-SCRIPT"')),
    el('form', {},
      el('input', { type: 'password', value: 'SECRET-PASSWORD' }),
      el('textarea', {}, text('SECRET-TEXTAREA')),
      el('select', {}, el('option', {}, text('SECRET-OPTION'))),
      el('div', { autocomplete: 'cc-number' }, text('SECRET-CARD'))),
    el('div', { contenteditable: 'true' }, text('SECRET-EDITOR')),
    el('div', { role: 'textbox' }, text('SECRET-TEXTBOX')),
  ));
  const page = readPage();
  assert.equal(page.text, 'Hello world\nVisible bold');
  assert.doesNotMatch(JSON.stringify(page), /SECRET/);
  assert.deepEqual([page.url, page.title, page.selection, page.truncated], ['https://example.com/p', 'T', '', false]);
});

test('readPage returns the selection instead of the text, but never one made inside a field', () => {
  const para = el('p', {}, text('picked words'));
  const body = el('body', {}, para);
  const inPage = { isCollapsed: false, rangeCount: 1, toString: () => 'picked words', getRangeAt: () => ({ commonAncestorContainer: para }) };
  installDom(body, { selection: inPage });
  const page = readPage();
  assert.equal(page.selection, 'picked words');
  assert.equal(page.text, '');

  const field = el('input', { type: 'password' });
  const inField = { isCollapsed: false, rangeCount: 1, toString: () => 'hunter2', getRangeAt: () => ({ commonAncestorContainer: field }) };
  installDom(el('body', {}, field, el('p', {}, text('public'))), { selection: inField });
  assert.equal(readPage().selection, '');
  // Focus in a field is enough to drop it too (Chrome reports an input's own selection).
  installDom(el('body', {}, field), { selection: inPage, active: field });
  assert.equal(readPage().selection, '');
});

test('readPage flags a page too long to be read whole', () => {
  installDom(el('body', {}, ...Array.from({ length: 400 }, () => el('p', {}, text('x'.repeat(1000))))));
  assert.equal(readPage().truncated, true);
});

test('forbidden pages are named, not silently skipped', () => {
  for (const url of ['chrome://settings', 'chrome-extension://abc/x.html', 'about:blank', 'view-source:https://a.b', 'file:///etc/hosts',
    'https://chromewebstore.google.com/detail/x', 'https://chrome.google.com/webstore/category/extensions']) {
    assert.deepEqual(classifyTabUrl(url), { ok: false, reason: 'forbidden' }, url);
  }
  assert.deepEqual(classifyTabUrl(undefined), { ok: false, reason: 'unknown' });
  assert.deepEqual(classifyTabUrl('https://example.com/a?b=1'), { ok: true, origin: 'https://example.com' });
  assert.equal(classifyTabUrl('https://chrome.google.com/other').ok, true);
});

test('buildPageContext: the selection wins, the size is capped on a character boundary and the cut is reported', () => {
  const sel = buildPageContext({ url: 'https://u.com/', title: 'T', selection: 'chosen', text: 'whole' });
  assert.deepEqual(sel, { url: 'https://u.com/', title: 'T', selection: 'chosen', truncated: false });

  const big = buildPageContext({ url: 'https://u.com/', title: 'T', text: '\u00e9'.repeat(PAGE_MAX_BYTES) });
  assert.equal(big.truncated, true);
  assert.ok(new TextEncoder().encode(big.text).length <= PAGE_MAX_BYTES);
  assert.doesNotMatch(big.text, /�/);
  assert.equal('selection' in big, false);

  assert.equal(buildPageContext({ url: 'https://u.com/', title: '', text: '  ', selection: '' }), null);
  assert.equal(buildPageContext({ url: 'https://u.com/', text: 'x', truncated: true }).truncated, true);
});

test('buildPageContext strips credentials and fragment from the URL and bounds the title', () => {
  const ctx = buildPageContext({ url: 'https://user:pw@example.com/a?q=1#frag', title: 't'.repeat(900), text: 'x' });
  assert.equal(ctx.url, 'https://example.com/a?q=1');
  assert.equal(ctx.title.length, 512);
});

test('truncateUtf8 and domainOf', () => {
  assert.deepEqual(truncateUtf8('short', 10), { text: 'short', cut: false });
  assert.equal(truncateUtf8('\u00e9\u00e9', 3).text, '\u00e9');
  assert.equal(domainOf('https://www.example.com/x'), 'example.com');
  assert.equal(domainOf('nope'), '');
});
