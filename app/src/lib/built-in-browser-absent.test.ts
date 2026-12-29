/**
 * The built-in browser is a package: without it, the app keeps no button that
 * opens nothing, and a link the desktop hands over goes to the system browser.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';

for (const active of [true, false]) test(`the browser button and the desktop's links, package ${active ? 'on' : 'removed'}`, async () => {
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/chat' });
  const saved = new Map<string, PropertyDescriptor | undefined>();
  const install = (key: string, value: unknown) => {
    saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  };
  for (const key of ['window', 'self', 'document', 'navigator', 'HTMLElement', 'Element', 'Node', 'CustomEvent', 'Event', 'MutationObserver']) {
    install(key, (dom.window as unknown as Record<string, unknown>)[key]);
  }
  install('IS_REACT_ACT_ENVIRONMENT', true);
  install('fetch', async (url: unknown) => Response.json(String(url).includes('capabilities')
    ? { modules: active ? [{ id: '@timon/browser-embedded', active: true }] : [], ui: { hidden: [] } } : {}));
  let openUrl: ((url: string) => void) | undefined;
  const opened: string[] = [];
  Object.assign(dom.window, {
    timonDesktop: { restartAfterSetup: () => {}, browser: { onOpenUrl: (listener: (url: string) => void) => { openUrl = listener; return () => { openUrl = undefined; }; } } },
    open: (url: string) => { opened.push(url); return null; },
  });
  const React = await import('react');
  install('React', React);
  const { createRoot } = await import('react-dom/client');
  const { PathnameContext, SearchParamsContext } = await import('next/dist/shared/lib/hooks-client-context.shared-runtime');
  const { resetCapabilitiesCacheForTests } = await import('@/lib/capabilities');
  const { BrowserToggle } = await import('@/components/browser-toggle');
  const { NativeBrowserPanel } = await import('@/components/native-browser-opener');
  const { waitUntil } = await import('@/lib/test-wait');
  resetCapabilitiesCacheForTests();
  const root = createRoot(document.getElementById('root')!);
  try {
    await React.act(async () => root.render(React.createElement(PathnameContext.Provider, { value: '/chat' },
      React.createElement(SearchParamsContext.Provider, { value: new URLSearchParams('agent=ada') },
        React.createElement(BrowserToggle), React.createElement(NativeBrowserPanel)))));
    if (active) await waitUntil(React.act, () => document.querySelector('button') !== null, 'the browser button');
    else await React.act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    assert.equal(document.querySelectorAll('button').length, active ? 1 : 0);
    if (!active) {
      openUrl!('https://example.test/');
      assert.deepEqual(opened, ['https://example.test/']);
    }
  } finally {
    await React.act(async () => root.unmount());
    resetCapabilitiesCacheForTests();
    for (const [key, descriptor] of saved) if (descriptor) Object.defineProperty(globalThis, key, descriptor); else Reflect.deleteProperty(globalThis, key);
    dom.window.close();
  }
});
