/**
 * The browser half of the `dreams` package, from the shipped `lib/`: its
 * surfaces, held back until the configuration asks for them, and the queue a
 * person sorts.
 */
import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { packageClient } from '@/lib/package-client-test-dom';
import { waitUntil } from '@/lib/test-wait';

const DREAM = {
  id: 7, kind: 'improve', project: 'sable', title: 'Cache the search', body: 'The same query runs twice.', rationale: null,
  effort: 'S', conviction: 80, sources: null, status: 'pending', created_at: Date.now(),
};

async function browser(t: TestContext) {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/', pretendToBeVisual: true });
  const install = (key: string, value: unknown) => {
    const before = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
    t.after(() => { if (before) Object.defineProperty(globalThis, key, before); else Reflect.deleteProperty(globalThis, key); });
  };
  for (const key of ['document', 'navigator', 'HTMLElement', 'Node', 'Element', 'Event', 'MouseEvent', 'CustomEvent', 'MutationObserver', 'getComputedStyle', 'localStorage']) {
    install(key, (dom.window as unknown as Record<string, unknown>)[key]);
  }
  install('window', dom.window);
  install('IntersectionObserver', class { observe() {} disconnect() {} unobserve() {} });
  install('IS_REACT_ACT_ENVIRONMENT', true);
  const answers = { options: {} as Record<string, unknown>, active: true, dreams: [DREAM] };
  const asked: string[] = [];
  install('fetch', async (url: string, init?: RequestInit) => {
    if (init?.method) asked.push(`${init.method} ${url} ${String(init.body ?? '')}`);
    if (url === '/api/ui/capabilities') {
      return Response.json({ modules: [{ id: '@timon/dreams', active: answers.active, options: answers.options }], ui: { hidden: [], home: '/' } });
    }
    if (url.startsWith('/api/ui/dreams?')) return Response.json({ dreams: answers.dreams, active: answers.dreams.length });
    return Response.json({ ok: true, enabled: true });
  });
  const { setLocale } = await import('@/lib/i18n');
  setLocale('en');
  const { fetchCapabilities, resetCapabilitiesCacheForTests } = await import('@/lib/capabilities');
  resetCapabilitiesCacheForTests();
  const slots = await import('@/lib/plugin-host/slots');
  slots.resetSlotsForTests();
  for (const [name, kind] of [['page', 'keyed'], ['nav.item', 'list'], ['cockpit.widget', 'list']] as const) slots.declareSlot(name, kind);
  const { mountBundledClients } = await import('@/plugins-client/mount');
  const unmount = mountBundledClients(null, [await packageClient('dreams')]);
  t.after(unmount);

  const React = await import('react');
  const { createRoot } = await import('react-dom/client');
  const { AppRouterContext } = await import('next/dist/shared/lib/app-router-context.shared-runtime');
  const router = { push() {}, replace() {}, refresh() {}, back() {}, forward() {}, prefetch() {} } as never;
  const show = async (Component: React.ComponentType) => {
    const host = dom.window.document.getElementById('root')!;
    const root = createRoot(host);
    await React.act(async () => { root.render(React.createElement(AppRouterContext.Provider, { value: router }, React.createElement(Component))); });
    return { host, leave: () => React.act(async () => root.unmount()) };
  };
  return { slots, unmount, answers, asked, show, React, reread: () => fetchCapabilities(true) };
}

test('nothing shows until the `ui` option is on, then the page, its entry and the card, where they were', async (t) => {
  const { slots, unmount, answers, reread } = await browser(t);
  const shown = () => [slots.slotEntry('page', '/dreams') !== null, slots.slotEntries('nav.item').map((e) => `${e.key}@${e.order}`), slots.slotEntries('cockpit.widget').map((e) => e.key)];
  const none = [false, [], []];
  await reread();
  assert.deepEqual(shown(), none, 'withheld by default');
  answers.options = { ui: 'yes' };
  await reread();
  assert.deepEqual(shown(), none, 'only `true` turns it on');
  answers.options = { ui: true };
  await reread();
  assert.deepEqual(shown(), [true, ['/dreams@100'], ['dreams']]);
  const { widget } = slots.slotEntries('cockpit.widget')[0]!;
  assert.deepEqual([widget?.title, widget?.height, widget?.minHeight, widget?.frame, widget?.formerIds], ['Dreams', 220, 120, 'none', ['plugin:@timon/dreams:dreams']]);
  answers.options = {};
  await reread();
  assert.deepEqual(shown(), none, 'the option taken back');
  answers.options = { ui: true };
  await reread();
  unmount();
  assert.deepEqual(shown(), none);
});

test('the page lists what waits, and keeping one tells the daemon', async (t) => {
  const { slots, answers, asked, reread, show, React } = await browser(t);
  answers.options = { ui: true };
  await reread();
  const { host, leave } = await show(slots.slotEntry('page', '/dreams')!.Component);
  await waitUntil(React.act, () => !!host.textContent?.includes('Cache the search'), 'the dream');
  assert.ok(host.querySelector('[data-timon-plugin="dreams"]'), 'inside the scope of its styles');
  const keep = Array.from(host.querySelectorAll('button')).find((b) => b.textContent === 'Keep');
  await React.act(async () => { keep!.click(); });
  await waitUntil(React.act, () => !host.textContent?.includes('Cache the search'), 'the dream to leave the queue');
  assert.deepEqual(asked, ['POST /api/ui/dreams/7/decide {"status":"accepted"}']);
  await leave();
});

test('the card counts them and leads to the page', async (t) => {
  const { slots, answers, reread, show, React } = await browser(t);
  answers.options = { ui: true };
  await reread();
  const { host, leave } = await show(slots.slotEntries('cockpit.widget')[0]!.Component);
  await waitUntil(React.act, () => !!host.textContent?.includes('1 pending'), 'the count');
  assert.equal(host.querySelector('a')?.getAttribute('href'), '/dreams');
  await leave();
});
