/**
 * The Connectors space with a catalogue of 250 entries: the home paints a few
 * of each category and leads to the rest, a category paints all of its own,
 * and the search and the side column still answer.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import type { ReactElement } from 'react';
import { searchTerms } from '@/lib/plugin-search';
import { domainCounts } from '@/lib/plugin-browse';
import { packagePart } from '@/lib/package-client-test-dom';
import { CONNECTOR_CATEGORIES } from '@/lib/plugins-routes';
import { HOME_PER_CATEGORY } from '../../../../../plugins/mcp-apps/src/order';
import type { AppView } from './catalogue';

/** 60 in `code`, the other seven categories sharing the rest. */
const CODE = 60;
const TOTAL = 250;
const APPS: AppView[] = Array.from({ length: TOTAL }, (_, i) => {
  const number = String(i).padStart(3, '0');
  return {
    slug: `synthetic-${number}`,
    name: `Synthetic ${number}`,
    publisher: `Publisher ${number}`,
    category: i < CODE ? 'code' : CONNECTOR_CATEGORIES[1 + (i % (CONNECTOR_CATEGORIES.length - 1))]!,
    tagline: { en: `Tagline ${number}`, fr: `Accroche ${number}` },
    description: { en: `Description ${number}`, fr: `Description ${number}` },
    examples: { en: ['Ask', 'Read'], fr: ['Demander', 'Lire'] },
    mcp: { url: `https://mcp.synthetic-${number}.example/mcp` },
    auth: { type: 'oauth' },
    links: { website: 'https://example.com', privacy: 'https://example.com/privacy', terms: 'https://example.com/terms' },
    icon: { monogram: 'Sy', color: '#111111' },
    state: { connected: false, blocked: false, mcp_id: `app-synthetic-${number}`, oauth_status: null },
  };
});

async function mount(path: string) {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: `http://localhost${path}`, pretendToBeVisual: true });
  const saved = new Map<string, PropertyDescriptor | undefined>();
  const install = (key: string, value: unknown) => {
    saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  };
  const win = dom.window as unknown as Record<string, unknown>;
  install('window', dom.window);
  install('self', dom.window);
  for (const key of ['document', 'navigator', 'HTMLElement', 'Element', 'Node', 'DocumentFragment', 'MutationObserver', 'Event', 'CustomEvent', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame']) {
    install(key, win[key]);
  }
  install('IS_REACT_ACT_ENVIRONMENT', true);
  install('fetch', async (input: string) => {
    if (input === '/api/ui/auth/me') {
      return Response.json({ user: { id: 'u', email: 'a@example.com', name: 'A' }, needsSetup: false, can: { 'mcp:manage': true } });
    }
    if (input === '/api/ui/mcp-apps') return Response.json({ apps: APPS, vault: true });
    return Response.json({ servers: [], agents: [] });
  });

  const React = await import('react');
  install('React', React);
  const { createRoot } = await import('react-dom/client');
  const { AppRouterContext } = await import('next/dist/shared/lib/app-router-context.shared-runtime');
  const { PathnameContext, SearchParamsContext } = await import('next/dist/shared/lib/hooks-client-context.shared-runtime');
  const { declareSlot, register, resetSlotsForTests } = await import('@/lib/plugin-host/slots');
  const { MCP_FEATURED_SLOT } = await import('@/lib/mcp-tab-context');
  const { ConnectorsSection } = await packagePart<{ ConnectorsSection: () => ReactElement | null }>('mcp-apps', ['connectors-section']);
  const { AreaSourcesProvider } = await import('../sources');
  const { ConnectorActionsProvider } = await import('./actions');
  const { connectorEntries } = await import('./source');
  resetSlotsForTests();
  declareSlot(MCP_FEATURED_SLOT, 'list');
  const dispose = register({ slot: MCP_FEATURED_SLOT, pluginId: '@timon/mcp-apps' }, ConnectorsSection);

  const root = createRoot(document.getElementById('root')!);
  const router = { bfcacheId: 'test', push: () => {}, replace: () => {}, back: () => {}, forward: () => {}, refresh: () => {}, prefetch: () => {} };
  const source = <T,>(items: T[]) => ({ items, partial: false, status: 'ready' as const, slow: false, retry: () => {} });
  const url = new URL(`http://localhost${path}`);
  const entries = connectorEntries(APPS, [], 'en', []);
  const render = async (screen: () => ReactElement | null) => {
    await React.act(async () => {
      root.render(
        React.createElement(AppRouterContext.Provider, { value: router },
          React.createElement(PathnameContext.Provider, { value: url.pathname },
            React.createElement(SearchParamsContext.Provider, { value: url.searchParams },
              React.createElement(AreaSourcesProvider, {
                value: { offered: ['connectors'], connectors: source(entries), skills: source([]) },
              } as never, React.createElement(ConnectorActionsProvider, null, React.createElement(screen)))))),
      );
    });
    // The cards of the space are loaded on demand, after the section itself.
    for (let i = 0; i < 100 && !document.querySelector('[data-connectors-section] article'); i += 1) {
      await React.act(async () => { await new Promise((resolve) => setTimeout(resolve, 5)); });
    }
  };
  const unmount = async () => {
    await React.act(async () => { root.unmount(); });
    dispose();
    resetSlotsForTests();
    dom.window.close();
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete (globalThis as Record<string, unknown>)[key];
    }
  };
  const cards = (section: Element): number => section.querySelectorAll('article').length;
  const sections = (): Element[] => Array.from(document.querySelectorAll('[data-connectors-section] > section'));
  return { render, unmount, cards, sections };
}

test('the home paints a few cards of each category and leads to the rest', async () => {
  const m = await mount('/plugins/connectors');
  try {
    const { ConnectorsHomeScreen } = await import('./screens/home-screen');
    await m.render(ConnectorsHomeScreen);
    const sections = m.sections();
    assert.equal(sections.length, CONNECTOR_CATEGORIES.length);
    for (const section of sections) assert.equal(m.cards(section), HOME_PER_CATEGORY);
    const all = document.querySelector('a[href="/plugins/connectors/category/code"]');
    assert.equal(all?.textContent, 'See all');
    assert.match(sections[0]!.querySelector('h2')!.textContent!, new RegExp(`${CODE}$`), 'the heading still counts them all');
  } finally {
    await m.unmount();
  }
});

test('a category paints all of its connectors', async () => {
  const m = await mount('/plugins/connectors/category/code');
  try {
    const { ConnectorsCategoryScreen } = await import('./screens/category-screen');
    await m.render(ConnectorsCategoryScreen);
    assert.equal(m.sections().length, 1);
    assert.equal(m.cards(m.sections()[0]!), CODE);
    assert.ok(!document.querySelector('a[href="/plugins/connectors/category/code"]'));
  } finally {
    await m.unmount();
  }
});

test('the search and the side column answer over the whole catalogue', async () => {
  const { connectorEntries, searchConnectors } = await import('./source');
  const { connectorBrowseEntry } = await import('../browse');
  const entries = connectorEntries(APPS, [], 'en', []);
  assert.deepEqual(searchConnectors(entries, searchTerms('synthetic 249')).map((entry) => entry.item.id), ['app-synthetic-249']);
  assert.equal(searchConnectors(entries, searchTerms('synthetic')).length, TOTAL);
  const counts = domainCounts(entries.map(connectorBrowseEntry));
  assert.equal(counts.length, CONNECTOR_CATEGORIES.length);
  assert.equal(counts.reduce((sum, { count }) => sum + count, 0), TOTAL);
});
