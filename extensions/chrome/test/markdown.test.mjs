import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseMarkdown, parseInline, safeHref, renderMarkdown } from '../src/markdown.js';

test('inline: bold, italic, code and links', () => {
  assert.deepEqual(parseInline('a **b** *c* `d` [e](https://x.io/p)'), [
    { t: 'text', v: 'a ' }, { t: 'strong', c: [{ t: 'text', v: 'b' }] }, { t: 'text', v: ' ' },
    { t: 'em', c: [{ t: 'text', v: 'c' }] }, { t: 'text', v: ' ' }, { t: 'code', v: 'd' }, { t: 'text', v: ' ' },
    { t: 'link', href: 'https://x.io/p', c: [{ t: 'text', v: 'e' }] },
  ]);
  const bare = parseInline('see https://x.io/a, then');
  assert.equal(bare[1].href, 'https://x.io/a');
  assert.equal(bare[2].v, ', then');
});

test('only http and https addresses become links', () => {
  assert.equal(safeHref('javascript:alert(1)'), null);
  assert.equal(safeHref('data:text/html,x'), null);
  assert.equal(safeHref('https://example.com/a b'), 'https://example.com/a%20b');
  const unsafe = parseInline('[x](javascript:alert(1))');
  assert.ok(unsafe.every((n) => n.t === 'text'));
  assert.equal(unsafe.map((n) => n.v).join(''), '[x](javascript:alert(1))');
});

test('a snake_case word and a lone star are not emphasis', () => {
  assert.deepEqual(parseInline('some_snake_case and 2 * 3'), [{ t: 'text', v: 'some_snake_case and 2 * 3' }]);
});

test('blocks: headings, lists, quote, fence, paragraphs', () => {
  const blocks = parseMarkdown('## Title\n\nHello\nworld\n\n1. one\n2. two\n\n- a\n- b\n\n> quoted\n\n```\ncode **x**\n```\n\n---\n\nend');
  assert.deepEqual(blocks.map((b) => b.t), ['heading', 'p', 'ol', 'ul', 'quote', 'code', 'rule', 'p']);
  assert.equal(blocks[0].level, 2);
  assert.equal(blocks[2].items.length, 2);
  assert.equal(blocks[5].v, 'code **x**');
});

test('an open code fence (an answer being written) runs to the end', () => {
  assert.deepEqual(parseMarkdown('```js\nlet a = 1'), [{ t: 'code', v: 'let a = 1' }]);
});

test('raw HTML and images stay text', () => {
  const [p] = parseMarkdown('<img src=x onerror=alert(1)> ![alt](https://x.io/i.png)');
  assert.equal(p.t, 'p');
  assert.ok(p.c.every((n) => n.t === 'text' || n.t === 'link'));
  assert.ok(p.c.some((n) => n.t === 'text' && n.v.includes('<img')));
});

// A document with just what the renderer touches, to prove the tree holds text nodes and no markup.
function fakeDoc() {
  const node = (name) => ({ name, children: [], attrs: {}, className: '', append(...k) { this.children.push(...k); }, setAttribute(k, v) { this.attrs[k] = v; } });
  return { createElement: node, createTextNode: (v) => ({ text: v }) };
}

test('rendering builds elements and text nodes, links carry rel and target', () => {
  const nodes = renderMarkdown('# Hi <b>x</b>\n\n[a](https://x.io)', fakeDoc());
  assert.equal(nodes[0].name, 'h3');
  assert.deepEqual(nodes[0].children, [{ text: 'Hi <b>x</b>' }]);
  const link = nodes[1].children[0];
  assert.equal(link.name, 'a');
  assert.deepEqual([link.attrs.href, link.attrs.target, link.attrs.rel], ['https://x.io/', '_blank', 'noopener noreferrer']);
});
