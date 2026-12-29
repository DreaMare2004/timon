/**
 * The Triggers page, from the shipped clients of the two packages that paint
 * it: `triggers` holds it, and `routines` stands in only while the triggers
 * are off or removed.
 */
import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import type { Capabilities } from '@/lib/capabilities';
import { packageClient } from '@/lib/package-client-test-dom';
import { waitUntil } from '@/lib/test-wait';

type State = { triggers: boolean; routines: boolean; surfaces?: { pages: string[]; nav: string[] }; hidden?: string[] };

function caps({ triggers, routines, surfaces, hidden = [] }: State): Capabilities {
  const module = (id: string, active: boolean) => ({ id, tier: 'opt' as const, active, reason: null, missing: [] });
  return {
    edition: 'free', profile: 'default', capabilities: [], kernel: true, developer: { unsignedPlugins: false },
    ui: { hidden, home: '/' }, modules: [module('@timon/triggers', triggers), module('@timon/routines', routines)],
    ...(surfaces ? { surfaces: { ...surfaces, widgets: [], plugins: [], themes: [], layouts: [] } } : {}),
  };
}

/** Both packages as the loader mounts them: only the ones that run. */
async function browser(t: TestContext, state: State) {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/', pretendToBeVisual: true });
  const install = (key: string, value: unknown) => {
    const before = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
    t.after(() => { if (before) Object.defineProperty(globalThis, key, before); else Reflect.deleteProperty(globalThis, key); });
  };
  for (const key of ['document', 'navigator', 'HTMLElement', 'Node', 'Event', 'CustomEvent', 'MutationObserver', 'getComputedStyle', 'localStorage']) {
    install(key, (dom.window as unknown as Record<string, unknown>)[key]);
  }
  install('window', dom.window);
  install('fetch', async () => Response.json(caps(state)));
  const { fetchCapabilities, resetCapabilitiesCacheForTests } = await import('@/lib/capabilities');
  resetCapabilitiesCacheForTests();
  const slots = await import('@/lib/plugin-host/slots');
  slots.resetSlotsForTests();
  (await import('@/lib/plugin-host/client-plugin-host')).declareLayoutSlots();
  const { mountBundledClients } = await import('@/plugins-client/mount');
  const running = [...(state.triggers ? ['triggers'] : []), ...(state.routines ? ['routines'] : [])];
  const clients = await Promise.all(running.map((name) => packageClient(name)));
  t.after(mountBundledClients(null, clients));
  await fetchCapabilities(true);
  return {
    owner: (route: string) => slots.slotEntry('page', route)?.pluginId ?? null,
    entries: () => slots.slotEntries('nav.item').map((entry) => entry.pluginId),
    reread: async (next: State) => { Object.assign(state, next); await fetchCapabilities(true); },
    /** Long enough for a part loaded on demand to have registered. */
    settle: () => new Promise((resolve) => { setTimeout(resolve, 300); }),
  };
}

const at = (page: Awaited<ReturnType<typeof browser>>) => [page.owner('/triggers'), page.owner('/routines'), page.entries()];

test('the triggers hold the page and its former address, and the routines stay out of the way', async (t) => {
  const page = await browser(t, { triggers: true, routines: true });
  await page.settle();
  assert.deepEqual(at(page), ['triggers', 'triggers', ['triggers']], 'one entry for the renamed page, not two');
});

test('with the triggers off, the routines keep a page, until the triggers are back', async (t) => {
  const page = await browser(t, { triggers: false, routines: true });
  await waitUntil((run) => run(), () => page.owner('/triggers') === 'routines', 'the stand-in');
  assert.deepEqual(at(page), ['routines', 'routines', ['routines']]);
  await page.reread({ triggers: true, routines: true });
  assert.deepEqual(at(page), [null, null, []], 'the address is free for the triggers');
});

test('each entry hides with its own zone', async (t) => {
  const page = await browser(t, { triggers: true, routines: true, hidden: ['nav.triggers'] });
  assert.deepEqual(at(page), ['triggers', 'triggers', []]);
});

test('a grant written for the former Routines page still opens the Triggers page', async (t) => {
  const page = await browser(t, { triggers: true, routines: true, surfaces: { pages: ['/routines'], nav: ['routines'] } });
  assert.deepEqual(at(page), ['triggers', 'triggers', ['triggers']]);
  await page.reread({ triggers: true, routines: true, surfaces: { pages: [], nav: [] } });
  assert.deepEqual(at(page), [null, null, []]);
});
