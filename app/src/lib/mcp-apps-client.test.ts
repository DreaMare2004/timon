import assert from 'node:assert/strict';
import test from 'node:test';
import { waitUntil } from './test-wait';

/**
 * The section of the `mcp-apps` package in the Connectors space: one group of
 * the space's own cards per category, in the space's order, read again when a
 * server changes, and gone with the package.
 */
const entry = (slug: string, category: string, connected = false) => ({
  slug, name: slug, publisher: 'Acme Inc.', category,
  tagline: { en: `${slug} line`, fr: `${slug} line` }, description: { en: 'd', fr: 'd' }, examples: { en: ['a', 'b'], fr: ['a', 'b'] },
  mcp: { url: `https://mcp.${slug}.example/mcp` }, auth: { type: 'oauth' },
  links: { website: 'https://acme.example', privacy: 'https://acme.example', terms: 'https://acme.example' },
  icon: { monogram: 'Ac', color: '#5E6AD2' },
  state: { connected, blocked: false, mcp_id: `app-${slug}`, oauth_status: connected ? 'authorized' : null },
});

test('the section paints the catalogue with the cards of the space, and leaves with the package', async () => {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/', pretendToBeVisual: true });
  const install = (key: string, value: unknown) => {
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  };
  for (const key of ['window', 'self', 'document', 'navigator', 'HTMLElement', 'Element', 'Node', 'Event', 'MutationObserver'] as const) {
    install(key, key === 'self' ? dom.window : (dom.window as unknown as Record<string, unknown>)[key]);
  }
  install('IS_REACT_ACT_ENVIRONMENT', true);
  let apps = [entry('zeta', 'business'), entry('alpha', 'code'), entry('beta', 'code', true)];
  install('fetch', async (input: string) => (String(input).endsWith('/api/ui/mcp-apps')
    ? Response.json({ apps, vault: true })
    : Response.json({})));
  const React = await import('react');
  install('React', React);
  const { createRoot } = await import('react-dom/client');
  const { declareSlot, register, slotEntries, slotKind } = await import('./plugin-host/slots');
  const { Slot } = await import('./plugin-host/render');
  const { setLocale } = await import('./i18n');
  const { connectorCategories } = await import('./plugin-host/system-kit');
  const { ConnectorActionsContext } = await import('../components/plugins-area/connectors/actions-context');
  const { appCardApp, appStatus } = await import('../components/plugins-area/connectors/catalogue');
  const { packageClient } = await import('./package-client-test-dom');
  setLocale('en');
  const client = await packageClient('mcp-apps');
  if (slotKind('mcp.featured') === null) declareSlot('mcp.featured', 'list');
  const undo: Array<() => void> = [];
  client.apply({
    register: (o: { slot: string; order?: number }, C: React.ComponentType) => register({ ...o, pluginId: 'mcp-apps' }, C),
    onDispose: (off: () => void) => { undo.push(off); },
  } as never);

  const actions = {
    canManage: true, entry: () => undefined, holders: () => null,
    cardValue: (view: Parameters<typeof appCardApp>[0], vaultOff = false) => ({
      app: appCardApp(view, 'en'), status: appStatus(view, false), consentUrl: null, vaultOff, connect: async () => true, disconnect: async () => true,
    }),
  };
  const root = createRoot(document.getElementById('root')!);
  await React.act(async () => {
    root.render(React.createElement(ConnectorActionsContext, { value: actions as never }, React.createElement(Slot, { name: 'mcp.featured' })));
  });
  const cards = () => Array.from(document.querySelectorAll('[data-app-card-product]')).map((card) => card.getAttribute('data-app-card-product'));
  await waitUntil(React.act, () => cards().length === 3, 'the three cards');
  const names = connectorCategories();
  const expected = names.filter(({ id }) => id === 'code' || id === 'business').map(({ label }) => label);
  assert.deepEqual(Array.from(document.querySelectorAll('[data-connectors-section] section')).map((section) => section.getAttribute('aria-label')), expected);
  assert.ok(cards().indexOf('beta') < cards().indexOf('alpha'), 'a connected one leads its category');

  apps = [entry('alpha', 'code')];
  await React.act(async () => { window.dispatchEvent(new window.Event('timon-connectors-changed')); });
  await waitUntil(React.act, () => cards().length === 1, 'the section to follow a change');

  await React.act(async () => { for (const off of undo) off(); });
  assert.equal(slotEntries('mcp.featured').length, 0);
  assert.equal(cards().length, 0);
  await React.act(async () => { root.unmount(); });
});
