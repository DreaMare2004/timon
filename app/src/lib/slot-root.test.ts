/**
 * What the frame of the app paints while it has no layout: the loading state
 * from the server's HTML until the layout registers, and "No layout mounted"
 * only when the daemon turned it off and no plugin took its place.
 */
import '@/lib/i18n-test-locales';
import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { fetchCapabilities, resetCapabilitiesCacheForTests, type Capabilities } from './capabilities';
import { resetClientPluginsForTests, syncClientPlugins } from './plugin-host/loader';
import { resetSlotsForTests } from './plugin-host/slots';
import { SlotRoot } from './plugin-host/slot-root';

const LAYOUT_OFF: Capabilities = {
  edition: 'expert',
  profile: 'host',
  capabilities: [],
  modules: [],
  ui: { hidden: [], home: '/' },
  kernel: true,
  developer: { unsignedPlugins: false },
  surfaces: { pages: [], widgets: [], nav: [], plugins: [], themes: [], layouts: [] },
};

test('the first paint is the loading state, not a missing layout', () => {
  resetSlotsForTests();
  resetCapabilitiesCacheForTests();
  const html = renderToString(React.createElement(SlotRoot, null, 'page'));
  assert.doesNotMatch(html, /No layout mounted/);
  assert.match(html, /Loading plugins…/);
});

test('a layout that is really off is said, once the plugins had their turn', async () => {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/' });
  const globals = globalThis as Record<string, unknown>;
  const saved = new Map<string, PropertyDescriptor | undefined>();
  const install = (key: string, value: unknown): void => {
    saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  };
  install('window', dom.window);
  install('document', dom.window.document);
  install('IS_REACT_ACT_ENVIRONMENT', true);
  install('fetch', async (input: unknown) => {
    const url = String(input);
    if (url.includes('/capabilities')) return Response.json(LAYOUT_OFF);
    if (url.includes('/plugins')) return Response.json({ plugins: [] });
    return Response.json({ prefs: {} });
  });
  resetSlotsForTests();
  resetCapabilitiesCacheForTests();
  resetClientPluginsForTests();
  try {
    const { createRoot } = await import('react-dom/client');
    const host = dom.window.document.getElementById('root');
    assert.ok(host);
    await fetchCapabilities(true);
    const root = createRoot(host);
    await React.act(async () => { root.render(React.createElement(SlotRoot, null, 'page')); });
    assert.match(host.textContent ?? '', /Loading plugins…/, 'a plugin may still bring a layout');
    await React.act(async () => { await syncClientPlugins(); });
    assert.match(host.textContent ?? '', /No layout mounted/);
    await React.act(async () => { root.unmount(); });
  } finally {
    resetSlotsForTests();
    resetCapabilitiesCacheForTests();
    resetClientPluginsForTests();
    dom.window.close();
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globals[key];
    }
  }
});
