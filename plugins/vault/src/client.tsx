/**
 * Browser half of the vault: the Brain page with its menu entry, and the graph
 * card of the cockpit. What draws (the disc, the 3D graph and their libraries)
 * is loaded when it is shown, never with a page that does not.
 */
import { createElement, lazy, Suspense } from 'react';
import { installPackageStyles, registerCockpitCard, registerProductPage, scopedToPackage, type ClientContext, type WidgetProps } from '@timon/system';
import { Brain } from 'lucide-react';
import css from 'timon:styles';
import { BrainPage } from './page.js';
import { PLUGIN } from './scope.js';
import { t } from './strings.js';

const PICTO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5.5a3 3 0 0 0-5.5-1A3 3 0 0 0 4 9a3 3 0 0 0 0 5 3 3 0 0 0 2.5 4.5A3 3 0 0 0 12 19.5z"/><path d="M12 5.5a3 3 0 0 1 5.5-1A3 3 0 0 1 20 9a3 3 0 0 1 0 5 3 3 0 0 1-2.5 4.5A3 3 0 0 1 12 19.5z"/><path d="M12 5.5v14"/><path d="M8 10.5c1 0 2 .7 2 2M16 10.5c-1 0-2 .7-2 2"/></svg>';

const GraphTile = lazy(() => import('./cockpit-vault-graph-tile.js'));

function GraphCard(props: WidgetProps) {
  return <Suspense fallback={null}><GraphTile {...props} /></Suspense>;
}

export function apply(ctx: ClientContext): void {
  ctx.effect(() => installPackageStyles(PLUGIN, css));
  registerProductPage(ctx, {
    route: '/brain',
    Component: scopedToPackage(PLUGIN, BrainPage),
    nav: { label: () => t('nav'), icon: Brain, order: 20, zone: 'nav.brain' },
  });
  registerCockpitCard(ctx, {
    key: 'vault-graph',
    zone: 'cockpit.vault-graph',
    widget: {
      title: t('widget.title'), description: t('widget.description'), icon: PICTO, height: 420, minHeight: 200, frame: 'none',
      // Both cockpit rails share one slot: the card says it starts in the right one, for its first placement only.
      zone: 'droite',
      // The place a person gave the card while the vault was a module.
      formerIds: ['plugin:@timon/vault:vault-graph'],
    },
    Component: scopedToPackage(PLUGIN, GraphCard),
  });
}
