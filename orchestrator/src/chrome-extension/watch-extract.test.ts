import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, parsePrice, parseSelector, readFromHtml } from './watch-extract.js';

const PAGE = `<!doctype html><html><head><title>Shop</title><meta property="product:price:amount" content="1 299,00">
<script>var price = "<b>999</b>";</script><style>.x{}</style></head>
<body><h1>Phone &amp; case</h1><div id="main"><ul><li>One</li><li>Two</li></ul>
<span class="price big" data-x="a b">1&nbsp;299,99 €</span><p>Stock: <b>in stock</b></p><br></div></body></html>`;

test('parsePrice reads the amount whatever the local format', () => {
  assert.equal(parsePrice('1 299,99 €'), 1299.99);
  assert.equal(parsePrice('$1,299.99'), 1299.99);
  assert.equal(parsePrice('1.299,99 EUR'), 1299.99);
  assert.equal(parsePrice('Only 12,5 now'), 12.5);
  assert.equal(parsePrice('1,299'), 1299);
  assert.equal(parsePrice('1.299.000'), 1299000);
  assert.equal(parsePrice('49'), 49);
  assert.equal(parsePrice('free'), null);
});

test('the whole page: text without scripts, styles or head', () => {
  const r = readFromHtml(PAGE, 'page', null);
  assert.ok(r?.found);
  assert.match(r.text, /^Phone & case One Two 1 299,99 € Stock: in stock$/);
  assert.ok(!r.text.includes('999'));
});

test('an element by selector: id path, class, attribute, nth-of-type, meta content', () => {
  const read = (sel: string) => readFromHtml(PAGE, 'element', sel);
  assert.deepEqual(read('#main > span.price'), { found: true, text: '1 299,99 €' });
  assert.deepEqual(read('div#main span.big'), { found: true, text: '1 299,99 €' });
  assert.deepEqual(read('ul > li:nth-of-type(2)'), { found: true, text: 'Two' });
  assert.deepEqual(read('[data-x="a b"]'), { found: true, text: '1 299,99 €' });
  assert.deepEqual(read('meta[property="product:price:amount"]'), { found: true, text: '1 299,00' });
  assert.deepEqual(read('#main p b'), { found: true, text: 'in stock' });
  assert.deepEqual(read('#nope'), { found: false });
  // Direct child only.
  assert.deepEqual(read('body > span'), { found: false });
});

test('a selector outside the supported subset is refused, not guessed', () => {
  assert.equal(readFromHtml(PAGE, 'element', 'div:hover'), null);
  assert.equal(readFromHtml(PAGE, 'element', 'a + b'), null);
  assert.equal(parseSelector(''), null);
  assert.equal(parseSelector('x'.repeat(500)), null);
});

test('hostile or broken markup never throws', () => {
  assert.ok(readFromHtml('<div><p>one<div>two</span></p>', 'page', null)?.found);
  assert.ok(readFromHtml('<<<>>> <a href="', 'page', null)?.found);
  assert.ok(readFromHtml('<script>alert(1)', 'page', null)?.found);
});

const change = { target: 'page', condition: 'change', value: null } as const;
test('change: the first reading is the baseline, a different one fires', () => {
  const first = evaluate(change, 'a  b', { fingerprint: null, met: null });
  assert.equal(first.triggered, false);
  const same = evaluate(change, 'a b', { fingerprint: 'x', met: null });
  assert.equal(same.triggered, true);
  const fp = evaluate(change, 'a b', { fingerprint: null, met: null });
  assert.equal(evaluate(change, ' a   b ', { fingerprint: 'nope', met: null }).triggered, true);
  void fp;
});

test('below fires when it becomes true, then stays quiet while it holds', () => {
  const spec = { target: 'price', condition: 'below', value: '100' } as const;
  assert.deepEqual(evaluate(spec, '120 €', { fingerprint: null, met: null }), { met: false, triggered: false, number: 120 });
  assert.equal(evaluate(spec, '89,90 €', { fingerprint: 'a', met: false }).triggered, true);
  assert.equal(evaluate(spec, '85 €', { fingerprint: 'a', met: true }).triggered, false);
  assert.equal(evaluate(spec, 'sold out', { fingerprint: 'a', met: false }).met, false);
  // Already true at the first reading: tell at once.
  assert.equal(evaluate(spec, '50', { fingerprint: null, met: null }).triggered, true);
});

test('contains / not_contains compare without case or spacing', () => {
  const has = { target: 'page', condition: 'contains', value: 'In  Stock' } as const;
  assert.equal(evaluate(has, 'now in stock!', { fingerprint: null, met: false }).triggered, true);
  const gone = { target: 'page', condition: 'not_contains', value: 'in stock' } as const;
  assert.equal(evaluate(gone, 'sold out', { fingerprint: null, met: false }).triggered, true);
  assert.equal(evaluate(gone, 'in stock', { fingerprint: null, met: false }).met, false);
});

// The selectors the extension's page script builds (extensions/chrome/e2e/capture-watch.mjs prints them from a real Chrome),
// read back by the daemon's own matcher on the same page.
test('the selectors the extension builds are found by the daemon', () => {
  const shop = `<!doctype html><html><head><meta charset="utf-8"><title>Trail shoes - Shop</title><meta property="product:price:amount" content="129.90">
<style>body{font:16px system-ui}</style></head><body><header>Shop</header><main><h1>Trail shoes</h1><p>Light and grippy.</p>
<div class="buy"><span class="price">129,90 €</span><span class="stock" id="stock">In stock</span></div><p>Free shipping over 50 €</p></main></body></html>`;
  const read = (selector: string) => readFromHtml(shop, 'element', selector);
  assert.deepEqual(read('meta[property="product:price:amount"]'), { found: true, text: '129.90' });
  assert.deepEqual(read('body > main:nth-of-type(1) > div:nth-of-type(1) > span:nth-of-type(1)'), { found: true, text: '129,90 €' });
  assert.deepEqual(read('span#stock'), { found: true, text: 'In stock' });
});
