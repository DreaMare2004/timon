/** The entry of an agent's menu that opens the TIMs page is there only when that page is. */
import '@/lib/i18n-test-locales';
import assert from 'node:assert/strict';
import test from 'node:test';

test('"Show in TIMs" follows the page it opens', async () => {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/', pretendToBeVisual: true });
  let active = true;
  class Observer { observe() {} unobserve() {} disconnect() {} }
  // Left in place: the menu still has a timer or two to run after the test.
  for (const [key, value] of Object.entries({
    window: dom.window, self: dom.window, document: dom.window.document, navigator: dom.window.navigator,
    HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node, Event: dom.window.Event,
    MutationObserver: dom.window.MutationObserver, getComputedStyle: dom.window.getComputedStyle.bind(dom.window),
    DocumentFragment: dom.window.DocumentFragment, NodeFilter: dom.window.NodeFilter, CustomEvent: dom.window.CustomEvent,
    ResizeObserver: Observer, IS_REACT_ACT_ENVIRONMENT: true,
    requestAnimationFrame: dom.window.requestAnimationFrame.bind(dom.window), cancelAnimationFrame: dom.window.cancelAnimationFrame.bind(dom.window),
    fetch: async (url: string) => (String(url).includes('capabilities')
      ? Response.json({ edition: 'full', profile: 'local', capabilities: [], kernel: true, ui: { hidden: [], home: '/' }, developer: { unsignedPlugins: false }, modules: [{ id: '@timon/bots', tier: 'std', active, reason: active ? null : 'not installed', missing: [] }] })
      : Response.json({})),
  })) Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });

  const React = await import('react');
  const { createRoot } = await import('react-dom/client');
  const { fetchCapabilities } = await import('@/lib/capabilities');
  const { AgentMenuActions, AgentPointerMenu } = await import('./agent-menu');
  const root = createRoot(dom.window.document.getElementById('root')!);
  const links = () => Array.from(dom.window.document.querySelectorAll('[role="menuitem"]'), (item) => item.getAttribute('href'));
  await React.act(async () => {
    await fetchCapabilities(true);
    root.render(React.createElement(AgentPointerMenu, { x: 1, y: 1, label: 'ada', onClose: () => {}, children: React.createElement(AgentMenuActions, { agent: { name: 'ada', role: null } }) }));
  });
  assert.deepEqual(links(), ['/bots?agent=ada']);
  active = false;
  await React.act(async () => { await fetchCapabilities(true); });
  assert.deepEqual(links(), []);
  await React.act(async () => { root.unmount(); });
});
