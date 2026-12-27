/**
 * Browser half of the Google connector: the agents' Google accounts. Its page
 * holds every setting (accounts, access per service, agents, plugins,
 * disconnect); the Connectors space only gets a card that opens it, after the
 * official connectors.
 */
import { createElement, lazy, Suspense } from 'react';
import { installPackageStyles, registerProductPage, scopedToPackage, type ClientContext } from '@timon/system';
import css from 'timon:styles';
import { GOOGLE_CONNECTOR_ROUTE } from './model.js';

const PLUGIN = 'google-connector';

// Loaded on demand: only the Connectors space and the page pay for them.
const Row = lazy(() => import('./connector-row.js').then((m) => ({ default: m.GoogleConnectorRow })));
const Page = lazy(() => import('./google-page.js').then((m) => ({ default: m.GoogleConnectorPage })));

const RowWhenRead = () => <Suspense fallback={null}><Row /></Suspense>;
const PageWhenRead = () => <Suspense fallback={null}><Page /></Suspense>;

export function apply(ctx: ClientContext): void {
  ctx.effect(() => installPackageStyles(PLUGIN, css));
  ctx.effect(() => ctx.slots.register({ slot: 'mcp.featured', order: 20 }, scopedToPackage(PLUGIN, RowWhenRead)));
  registerProductPage(ctx, { route: GOOGLE_CONNECTOR_ROUTE, Component: scopedToPackage(PLUGIN, PageWhenRead) });
}
