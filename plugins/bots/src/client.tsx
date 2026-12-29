/**
 * The browser half of the TIMs package: `/bots`, the view for someone who will
 * never create a project. Their project-less bots in a left island, grouped by
 * team, and the chat of the one they picked in the route's island.
 */
import { createElement, lazy, Suspense } from 'react';
import { Bot } from 'lucide-react';
import { installPackageStyles, registerCockpitCard, registerProductPage, scopedToPackage, type ClientContext, type WidgetProps } from '@timon/system';
import css from 'timon:styles';
import { BOTS_RAIL_KEY, BOTS_ROUTE, FORMER_BOTS_RAIL_WIDGET } from './bots-islands.js';
import { PLUGIN } from './scope.js';
import { t } from './strings.js';

const PICTO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4" width="17" height="16" rx="2"/><path d="M9 4v16"/><circle cx="6.25" cy="8" r=".9"/><circle cx="6.25" cy="12" r=".9"/><circle cx="6.25" cy="16" r=".9"/><path d="M12 9h5.5M12 12.5h4"/></svg>';

const Page = lazy(() => import('./bots-page.js').then((m) => ({ default: m.BotsPage })));
const Rail = lazy(() => import('./bots-rail-widget.js').then((m) => ({ default: m.BotsRailWidget })));
const BotsPage = () => <Suspense fallback={null}><Page /></Suspense>;
const BotsRail = (props: WidgetProps) => <Suspense fallback={null}><Rail {...props} /></Suspense>;

export function apply(ctx: ClientContext): void {
  ctx.effect(() => installPackageStyles(PLUGIN, css));
  registerProductPage(ctx, {
    route: BOTS_ROUTE,
    Component: scopedToPackage(PLUGIN, BotsPage),
    // A page, not a set of panes: clicking the list or the chat rings neither,
    // and the chat's island has no tab bar.
    options: { focusRing: false, bareRoute: true },
    // Between Agents (30) and Multichat (40): same family, read before them by
    // the audience this view is for.
    nav: { label: () => t('nav.bots'), icon: Bot, order: 35, zone: 'nav.bots' },
  });
  // The rail is a widget: `/bots` shows it in an island of its own, and it can
  // be dropped on any view, where a pick opens the bot's chat there.
  registerCockpitCard(ctx, {
    key: BOTS_RAIL_KEY,
    widget: {
      title: t('widgetCatalog.botsRail.title'),
      icon: PICTO,
      description: t('widgetCatalog.botsRail.description'),
      height: 420,
      heightMode: 'fill',
      minHeight: 200,
      frame: 'none',
      // `/bots` is built around the rail: its island there has no header to
      // move, fold or close it.
      bareIslandOn: [BOTS_ROUTE],
      formerIds: [FORMER_BOTS_RAIL_WIDGET],
    },
    Component: scopedToPackage(PLUGIN, BotsRail),
  });
}
