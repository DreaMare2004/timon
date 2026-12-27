/**
 * Paints a plugin's page for the tests of the catalog's surfaces, never
 * imported by the app. Apart from `marketplace-fixture.ts`, whose values are
 * also read by tests that load no page.
 */
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import type { MarketplacePageValue } from './marketplace-context';
import { MarketplacePageHost } from './plugin-page';

const router = { push: () => {}, replace: () => {}, back: () => {}, forward: () => {}, refresh: () => {}, prefetch: () => {} } as never;

/** The page as the app paints it: under the router its way back needs. */
export function paintPage(value: MarketplacePageValue, frame: (page: ReactElement) => ReactElement = (page) => page): string {
  return renderToStaticMarkup(createElement(AppRouterContext.Provider, { value: router },
    frame(createElement(MarketplacePageHost, { value }))));
}
