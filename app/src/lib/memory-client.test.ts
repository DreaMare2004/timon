/**
 * The browser half of the `memory` package: its page at `/memory`, the same
 * page in a tab of Activity, and neither once the package is gone.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { packageClient } from '@/lib/package-client-test-dom';
import { waitUntil } from '@/lib/test-wait';

test('its page is also a tab of Activity, which empties with the package', async (t) => {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/activity?tab=memory', pretendToBeVisual: true });
  const install = (key: string, value: unknown) => {
    const before = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
    t.after(() => { if (before) Object.defineProperty(globalThis, key, before); else Reflect.deleteProperty(globalThis, key); });
  };
  for (const key of ['document', 'navigator', 'HTMLElement', 'Node', 'Element', 'Event', 'MouseEvent', 'CustomEvent', 'MutationObserver', 'getComputedStyle', 'localStorage', 'requestAnimationFrame', 'cancelAnimationFrame']) {
    install(key, (dom.window as unknown as Record<string, unknown>)[key]);
  }
  install('window', dom.window);
  install('IS_REACT_ACT_ENVIRONMENT', true);
  install('fetch', async (url: string) => Response.json(url.startsWith('/api/ui/memory/overview')
    ? { counts: { facts: 12, pitfalls: 3, pending: 0, projects: 1 }, proposals: [] }
    : {}));
  const React = await import('react');
  install('React', React);
  const { setLocale } = await import('@/lib/i18n');
  setLocale('en');
  const slots = await import('@/lib/plugin-host/slots');
  slots.resetSlotsForTests();
  slots.declareSlot('page', 'keyed');
  const { mountBundledClients } = await import('@/plugins-client/mount');
  const unmount = mountBundledClients(null, [await packageClient('memory')]);
  assert.ok(slots.slotEntry('page', '/memory'));

  const { createRoot } = await import('react-dom/client');
  const { AppRouterContext } = await import('next/dist/shared/lib/app-router-context.shared-runtime');
  const { SearchParamsContext } = await import('next/dist/shared/lib/hooks-client-context.shared-runtime');
  const { ActivityPage } = await import('@/plugins-client/activity/activity-page');
  const router = { push() {}, replace() {}, refresh() {}, back() {}, forward() {}, prefetch() {} } as never;
  const host = dom.window.document.getElementById('root')!;
  const root = createRoot(host);
  await React.act(async () => {
    root.render(React.createElement(AppRouterContext.Provider, { value: router },
      React.createElement(SearchParamsContext.Provider, { value: new URLSearchParams('tab=memory') as never },
        React.createElement(ActivityPage, { tabs: ['memory'] }))));
  });
  await waitUntil(React.act, () => !!host.querySelector('[data-timon-plugin="memory"] h1'), 'the page in its tab');
  await waitUntil(React.act, () => !!host.textContent?.includes('12'), 'the counts');

  await React.act(async () => { unmount(); });
  assert.equal(slots.slotEntry('page', '/memory'), null);
  assert.ok(!host.querySelector('[data-timon-plugin="memory"]'));
  await React.act(async () => root.unmount());
});
