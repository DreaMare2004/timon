import { createElement, lazy, Suspense } from 'react';
import { Zap } from 'lucide-react';
import { registerProductPage, scopedToPackage, type ClientContext } from '@timon/system';
import { LEGACY_ROUTINES_ROUTE, TRIGGERS_ROUTE } from './model.js';
import { RoutinesRedirect } from './redirect.js';
import { paintedBy } from './scope.js';
import { t } from './strings.js';

const Page = lazy(() => import('./triggers-page.js').then((m) => ({ default: m.TriggersPage })));

function TriggersPage() {
  return <Suspense fallback={null}><Page /></Suspense>;
}

/**
 * Nav entry, page and the `/routines` redirect of the Triggers page. A grant
 * written for the former Routines page (`page:/routines`, `nav:routines`)
 * still opens it: the page is that one, renamed.
 */
export function registerTriggersSurfaces(ctx: ClientContext, plugin: string, zone: string): void {
  paintedBy(plugin);
  registerProductPage(ctx, {
    route: TRIGGERS_ROUTE,
    formerRoutes: [LEGACY_ROUTINES_ROUTE],
    Component: scopedToPackage(plugin, TriggersPage),
    nav: { label: () => t('nav.triggers'), icon: Zap, order: 80, zone },
  });
  registerProductPage(ctx, { route: LEGACY_ROUTINES_ROUTE, formerRoutes: [TRIGGERS_ROUTE], Component: scopedToPackage(plugin, RoutinesRedirect) });
}
