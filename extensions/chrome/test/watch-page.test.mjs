import { test } from 'node:test';
import assert from 'node:assert/strict';
import { watchPageScript } from '../src/watch/page-script.js';
import { parsePrice } from '../src/watch/price.js';

// A page as plain objects: just what the injected function touches.
function build() {
  const ids = new Map();
  const make = (tag, { id = '', text = '', attrs = {}, parent = null, empty = false } = {}) => {
    const node = {
      nodeType: 1, tagName: tag.toUpperCase(), id, parentElement: parent, previousElementSibling: null, innerText: text,
      getAttribute: (n) => attrs[n] ?? null, matches: (sel) => sel === '[itemprop="price"]' && attrs.itemprop === 'price',
      getBoundingClientRect: () => ({ width: empty ? 0 : 10, height: empty ? 0 : 10 }), children: [],
    };
    if (parent) { node.previousElementSibling = parent.children.at(-1) ?? null; parent.children.push(node); }
    if (id) ids.set(id, node);
    return node;
  };
  const html = make('html');
  const body = make('body', { parent: html, text: 'Shoes  on   sale\n now' });
  const main = make('div', { parent: body, id: 'main' });
  make('p', { parent: body });
  const box = make('div', { parent: body });
  make('span', { parent: box, text: 'old' });
  const price = make('span', { parent: box, text: ' 1 299,99 € ', attrs: { class: 'price' } });
  const hidden = make('span', { parent: box, text: '5 €', empty: true });
  const sale = make('span', { parent: box, id: 'sale', text: '$9.99' });
  const note = make('span', { parent: main, text: 'free shipping over 50 €' });
  const meta = make('meta', { parent: html, attrs: { content: '1299.99' } });
  const document = {
    body, title: ' Shoes  shop ', getElementById: (id) => ids.get(id) ?? null,
    querySelector: (sel) => (sel === 'meta[property="product:price:amount"]' ? meta : sel === '#main > span' ? note : sel === 'x:::bad' ? (() => { throw new Error('bad'); })() : null),
    querySelectorAll: () => [price, hidden, note, sale],
  };
  return { document, price, note, main };
}
const inPage = (document, op, arg) => {
  const before = { document: globalThis.document, location: globalThis.location };
  globalThis.document = document;
  globalThis.location = { href: 'https://shop.example/shoes' };
  try { return watchPageScript(op, arg); } finally { Object.assign(globalThis, before); }
};

test('detect finds the meta price and the visible price elements, with selectors the daemon can match', () => {
  const { document } = build();
  const out = inPage(document, 'detect');
  assert.equal(out.title, 'Shoes shop');
  assert.equal(out.url, 'https://shop.example/shoes');
  assert.deepEqual(out.prices.map((p) => p.text), ['1299.99', '1 299,99 €', '$9.99']);
  assert.equal(out.prices[0].selector, 'meta[property="product:price:amount"]');
  // body > div:nth-of-type(2) > span:nth-of-type(2): the second div of the body, the second span of the box.
  assert.equal(out.prices[1].selector, 'body > div:nth-of-type(2) > span:nth-of-type(2)');
});

test('an element with a unique id is addressed by it; a sentence or a hidden node is not a price', () => {
  const { document } = build();
  const out = inPage(document, 'detect');
  assert.equal(out.prices.find((p) => p.text === '$9.99').selector, 'span#sale');
  assert.ok(!out.prices.some((p) => p.text.includes('free shipping') || p.text === '5 €'));
});

test('read: the whole page, an element, or nothing', () => {
  const { document } = build();
  assert.deepEqual(inPage(document, 'read', { target: 'page' }), { found: true, text: 'Shoes on sale now' });
  assert.deepEqual(inPage(document, 'read', { target: 'element', selector: '#main > span' }), { found: true, text: 'free shipping over 50 €' });
  assert.deepEqual(inPage(document, 'read', { target: 'element', selector: '#nope' }), { found: false, text: '' });
  assert.deepEqual(inPage(document, 'read', { target: 'element', selector: 'x:::bad' }), { found: false, text: '' }, 'an invalid selector finds nothing');
  assert.equal(inPage(document, 'unknown'), null);
});

test('the injected function is self-contained: it can be serialised and rebuilt', () => {
  const rebuilt = new Function(`return (${watchPageScript.toString()})`)();
  const { document } = build();
  assert.deepEqual(inPage(document, 'read', { target: 'page' }), { found: true, text: 'Shoes on sale now' });
  const before = globalThis.document;
  globalThis.document = document;
  try { assert.deepEqual(rebuilt('read', { target: 'page' }), { found: true, text: 'Shoes on sale now' }); } finally { globalThis.document = before; }
});

test('parsePrice agrees with the daemon on every format', () => {
  for (const [text, value] of [['1 299,99 €', 1299.99], ['$1,299.99', 1299.99], ['1.299,99 EUR', 1299.99], ['12,5', 12.5], ['1,299', 1299], ['1.299.000', 1299000], ['49', 49], ['free', null]]) {
    assert.equal(parsePrice(text), value, text);
  }
});
