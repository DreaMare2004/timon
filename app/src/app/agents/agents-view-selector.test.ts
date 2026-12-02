/**
 * The view selector of `/agents`: one link per view of the slot, a picto and
 * a name each, the view on screen marked, and nothing at all while there is
 * no choice to offer.
 */
import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import type { AgentsViewEntry } from '@/lib/agents-views';

async function mount(ctx: TestContext) {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/agents', pretendToBeVisual: true });
  const saved = new Map<string, PropertyDescriptor | undefined>();
  const install = (key: string, value: unknown) => {
    if (!saved.has(key)) saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  };
  for (const key of ['document', 'navigator', 'HTMLElement', 'Element', 'Node', 'Event', 'MouseEvent']) install(key, Reflect.get(dom.window, key));
  install('window', dom.window);
  install('IS_REACT_ACT_ENVIRONMENT', true);
  const React = await import('react');
  install('React', React);
  const { createRoot } = await import('react-dom/client');
  const { setLocale } = await import('@/lib/i18n');
  setLocale('en');
  const { AgentsViewSelector } = await import('./agents-view-selector');
  const host = dom.window.document.getElementById('root')!;
  const root = createRoot(host);
  const act = (fn: () => void | Promise<void>) => React.act(async () => { await fn(); });
  ctx.after(async () => {
    await act(() => root.unmount());
    dom.window.close();
    for (const [key, d] of saved) { if (d) Object.defineProperty(globalThis, key, d); else Reflect.deleteProperty(globalThis, key); }
  });
  const picked: string[] = [];
  const render = (views: AgentsViewEntry[], active: string) => act(() => {
    root.render(React.createElement(AgentsViewSelector, { views, active, onSelect: (key: string) => { picked.push(key); } }));
  });
  const click = (el: Element, init: MouseEventInit = {}) => act(() => {
    el.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...init }));
  });
  return { React, host, render, click, picked };
}

function view(key: string, extra: Partial<AgentsViewEntry> = {}): AgentsViewEntry {
  return { key, pluginId: 'p', label: key.toUpperCase(), icon: null, Icon: null, isDefault: false, Component: () => null, ...extra };
}

test('one link per view, a picto and a name each, the view on screen marked', async (t) => {
  const { React, host, render } = await mount(t);
  const Star = ({ className }: { className?: string }) => React.createElement('svg', { 'data-own-icon': true, className });
  await render([
    view('canvas', { isDefault: true, label: 'Canvas', Icon: Star }),
    view('projects', { label: 'Projects', icon: '<svg xmlns="http://www.w3.org/2000/svg"/>' }),
    view('space', { label: '3D space' }),
  ], 'projects');
  const nav = host.querySelector('nav[data-agents-view-selector]');
  assert.equal(nav?.getAttribute('aria-label'), 'Views of the Agents page');
  const links = Array.from(host.querySelectorAll<HTMLAnchorElement>('a[data-agents-view]'));
  assert.deepEqual(links.map((a) => [a.dataset.agentsView, a.textContent, a.getAttribute('href'), a.getAttribute('aria-current')]), [
    ['canvas', 'Canvas', '/agents', null],
    ['projects', 'Projects', '/agents?view=projects', 'page'],
    ['space', '3D space', '/agents?view=space', null],
  ]);
  // The product's component, a plugin's SVG painted as a mask, else a neutral picto: never a bare name.
  assert.ok(links[0]!.querySelector('[data-own-icon]'));
  assert.match(links[1]!.querySelector('span[aria-hidden]')?.getAttribute('style') ?? '', /mask-image/);
  assert.ok(links[2]!.querySelector('svg'));
});

test('a click picks the view; a modified click and the view on screen are left alone', async (t) => {
  const { host, render, click, picked } = await mount(t);
  await render([view('canvas', { isDefault: true }), view('projects'), view('workspaces')], 'canvas');
  const link = (key: string) => host.querySelector(`a[data-agents-view="${key}"]`)!;
  await click(link('projects'));
  assert.deepEqual(picked, ['projects']);
  await click(link('canvas'));
  assert.deepEqual(picked, ['projects'], 'already on screen');
  // The browser's own gesture (new tab) is not taken over.
  await click(link('workspaces'), { ctrlKey: true });
  await click(link('workspaces'), { metaKey: true });
  assert.deepEqual(picked, ['projects']);
  await click(link('workspaces'));
  assert.deepEqual(picked, ['projects', 'workspaces']);
});

test('the notice cards stack above the selector while it sits in their corner', async (t) => {
  const { host, render } = await mount(t);
  const root = document.documentElement;
  const lift = () => root.style.getPropertyValue('--timon-notices-bottom');
  // jsdom lays nothing out: the selector's place is given, the window is 768 px tall.
  const rects: Record<string, number> = { left: 72, top: 660, bottom: 696, width: 286 };
  // Held here: the page's globals are gone by the time this test's own cleanup runs.
  const proto = window.HTMLElement.prototype;
  const original = proto.getBoundingClientRect;
  proto.getBoundingClientRect = function getRect() {
    return { ...rects, right: rects.left! + rects.width!, height: rects.bottom! - rects.top!, x: rects.left!, y: rects.top!, toJSON: () => ({}) } as DOMRect;
  };
  t.after(() => { proto.getBoundingClientRect = original; });
  const two = [view('canvas', { isDefault: true }), view('projects')];
  await render(two, 'canvas');
  assert.ok(host.querySelector('[data-agents-view-selector]'));
  assert.equal(lift(), `${window.innerHeight - 660 + 10}px`, 'from the bottom of the window to the top of the selector, plus a gap');
  // In a split workspace the page's island may be elsewhere: the cards keep their corner.
  rects.left = 900;
  window.dispatchEvent(new window.Event('resize'));
  assert.equal(lift(), '');
  rects.left = 72;
  window.dispatchEvent(new window.Event('resize'));
  assert.notEqual(lift(), '');
  // No selector, no lift: the property leaves with it.
  await render([view('canvas', { isDefault: true })], 'canvas');
  assert.equal(lift(), '');
});

test('a single view leaves no choice to offer: nothing is painted', async (t) => {
  const { host, render } = await mount(t);
  await render([view('canvas', { isDefault: true })], 'canvas');
  assert.ok(!host.querySelector('[data-agents-view-selector]'));
  await render([], '');
  assert.ok(!host.querySelector('[data-agents-view-selector]'));
});
