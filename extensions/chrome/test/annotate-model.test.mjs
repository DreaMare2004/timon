import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanSnapshot, toAnnotations, canSend, uncommented, mappingKey, projectFromMapping, projectFor, withMapping, coderOf, composeMessage, composeTask, defaultTitle, MAX_ITEMS } from '../src/annotate/model.js';

const raw = {
  url: 'http://localhost:5173/pricing', title: 'Pricing', viewport: { width: 1280, height: 720 }, scroll: { x: 0, y: 40 },
  items: [
    { n: 7, kind: 'pin', comment: 'Make it blue', selector: '#buy', tag: 'BUTTON', text: 'Buy now', rect: { x: 1, y: 2, width: 30, height: 10 } },
    { n: 9, kind: 'box', comment: '  ', selector: 'main > section', tag: 'section', text: '', rect: { x: 0, y: 0, width: 100, height: 50 } },
  ],
};

test('a snapshot from the page is typed, bounded and renumbered', () => {
  const s = cleanSnapshot({ ...raw, items: [...raw.items, { kind: 'laser' }, null, { kind: 'arrow', comment: 'x'.repeat(5000), selector: 's'.repeat(900), rect: { x: NaN, y: 0, width: 1, height: 1 } }] });
  assert.deepEqual(s.items.map((i) => [i.n, i.kind]), [[1, 'pin'], [2, 'box'], [3, 'arrow']], 'unknown kinds drop, numbers restart at 1');
  assert.equal(s.items[0].tag, 'button');
  assert.equal(s.items[2].comment.length, 1000);
  assert.equal(s.items[2].selector.length, 500);
  assert.equal(s.items[2].rect, null, 'a box with a non-finite number is dropped');
  assert.equal(cleanSnapshot(null), null);
  assert.equal(cleanSnapshot({ items: 'no' }), null);
  const many = cleanSnapshot({ url: 'x', items: Array.from({ length: 80 }, () => ({ kind: 'pin' })) });
  assert.equal(many.items.length, MAX_ITEMS);
});

test('the annotations sent leave out what is empty and keep the order', () => {
  const a = toAnnotations(cleanSnapshot(raw));
  assert.deepEqual(a.items[0], { n: 1, kind: 'pin', comment: 'Make it blue', selector: '#buy', tag: 'button', text: 'Buy now', rect: { x: 1, y: 2, width: 30, height: 10 } });
  assert.deepEqual(a.items[1], { n: 2, kind: 'box', selector: 'main > section', tag: 'section', rect: { x: 0, y: 0, width: 100, height: 50 } });
  assert.equal(a.url, raw.url);
  assert.deepEqual(a.viewport, raw.viewport);
});

test('a batch needs a mark and an address; marks without a word are counted', () => {
  const s = cleanSnapshot(raw);
  assert.equal(canSend(s), true);
  assert.equal(canSend({ ...s, items: [] }), false);
  assert.equal(canSend({ ...s, url: '' }), false);
  assert.equal(uncommented(s), 1);
});

test('the project comes from the address the person linked, host:port first, then the domain', () => {
  const projects = [{ slug: 'shop', name: 'Shop' }, { slug: 'site', name: 'Site' }];
  const mappings = { 'localhost:5173': 'shop', 'example.com': 'site', 'gone.dev': 'missing' };
  assert.equal(mappingKey('http://localhost:5173/a?b=1'), 'localhost:5173');
  assert.equal(mappingKey('https://app.example.com/x'), 'app.example.com');
  assert.equal(mappingKey('nope'), '');
  assert.deepEqual(projectFromMapping('http://localhost:5173/x', mappings, projects), { slug: 'shop', why: 'mapped' });
  assert.equal(projectFromMapping('http://localhost:3000/x', mappings, projects), null, 'another port is another app');
  assert.equal(projectFromMapping('https://app.example.com/x', mappings, projects)?.slug, 'site', 'a parent domain matches');
  assert.equal(projectFromMapping('https://gone.dev/', mappings, projects), null, 'a deleted project is ignored');
  // Without a link: the name heuristic of the task form, then the last project used.
  assert.equal(projectFor('https://github.com/acme/shop/issues/3', projects, { mappings: {} })?.slug, 'shop');
  assert.deepEqual(projectFor('https://other.org/', projects, { lastUsed: 'site' }), { slug: 'site', why: 'last' });
  assert.equal(projectFor('https://other.org/', projects, {}), null);
});

test('a link is added without editing the stored object', () => {
  const stored = { 'a.com': 'x' };
  const next = withMapping(stored, 'http://localhost:5173/', 'shop');
  assert.deepEqual(next, { 'a.com': 'x', 'localhost:5173': 'shop' });
  assert.deepEqual(stored, { 'a.com': 'x' });
  assert.deepEqual(withMapping(undefined, 'nope', 'shop'), {});
});

test('the coder of a project is its coder agent, else its first agent', () => {
  const groups = [{ id: 'shop', agents: [{ name: 'shop.reviewer', role: 'reviewer' }, { name: 'shop.coder', role: 'coder' }] }, { id: 'site', agents: [{ name: 'site.main', role: 'main' }] }, { id: 'empty', agents: [] }];
  assert.equal(coderOf(groups, 'shop').name, 'shop.coder');
  assert.equal(coderOf(groups, 'site').name, 'site.main');
  assert.equal(coderOf(groups, 'empty'), null);
  assert.equal(coderOf(groups, 'unknown'), null);
});

test('a message to the coder carries the instruction, the marks and the picture', () => {
  const snapshot = cleanSnapshot(raw);
  const image = { media_type: 'image/png', data: 'QUJD' };
  const m = composeMessage({ agent: 'shop.coder', text: ' Fix these points. ', snapshot, image });
  assert.equal(m.agent, 'shop.coder');
  assert.equal(m.text, 'Fix these points.');
  assert.equal(m.image, image);
  assert.equal(m.annotations.items.length, 2);
  assert.equal('image' in composeMessage({ agent: 'a', text: 'x', snapshot, image: null }), false);
});

test('a task is a code task with the page, the marks and the picture attached', () => {
  const snapshot = cleanSnapshot(raw);
  const task = composeTask({ project: 'shop', title: '  Blue button ', note: 'see the picture', snapshot, screenshot: 'QUJD' });
  assert.equal(task.type, 'code');
  assert.equal(task.ideaOnly, false);
  assert.equal(task.title, 'Blue button');
  assert.deepEqual(task.page, { url: raw.url, title: 'Pricing' });
  assert.equal(task.screenshot, 'QUJD');
  assert.equal(task.annotations.items[0].selector, '#buy');
  assert.equal(composeTask({ project: '', title: 'x', snapshot }), null);
  assert.equal(composeTask({ project: 'shop', title: '  ', snapshot }), null);
  assert.equal(composeTask({ project: 'shop', title: 'x', snapshot }).screenshot, undefined);
});

test('the title starts from the first comment, with how many more there are', () => {
  assert.equal(defaultTitle(cleanSnapshot(raw), 'site'), 'Make it blue (+1)');
  assert.equal(defaultTitle({ title: 'Pricing', items: [] }, 'site'), 'Pricing');
  assert.equal(defaultTitle({ title: '', items: [] }, 'site'), 'site');
});
