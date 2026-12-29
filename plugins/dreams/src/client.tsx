/** Browser half of the dreams: the page with its menu entry, and the cockpit card. */
import { createElement, lazy, Suspense } from 'react';
import { Sparkles } from 'lucide-react';
import {
  installPackageStyles, registerCockpitCard, registerProductPage, scopedToPackage, whileModuleOption, type ClientContext, type WidgetProps,
} from '@timon/system';
import css from 'timon:styles';
import { t } from './strings.js';

const PLUGIN = 'dreams';
const PICTO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/><path d="M16.5 3.5v3M15 5h3M20.2 8.5v2.4M19 9.7h2.4"/></svg>';

const DreamsPage = lazy(() => import('./page.js'));
const DreamsTile = lazy(() => import('./cockpit-dreams-tile.js'));

function Page() {
  return <Suspense fallback={null}><DreamsPage /></Suspense>;
}

function Card(props: WidgetProps) {
  return <Suspense fallback={null}><DreamsTile {...props} /></Suspense>;
}

export function apply(ctx: ClientContext): void {
  ctx.effect(() => installPackageStyles(PLUGIN, css));
  // The surfaces are held back as long as the `ui` option is not explicitly
  // true. The data and the routes stay; the nightly pass is cut on the same key
  // on the daemon side (otherwise we would burn credits every night for
  // proposals nobody can read).
  whileModuleOption(ctx, '@timon/dreams', 'ui', (held) => {
    registerProductPage(held, {
      route: '/dreams',
      Component: scopedToPackage(PLUGIN, Page),
      nav: { label: () => t('nav'), icon: Sparkles, order: 100, zone: 'nav.dreams' },
    });
    registerCockpitCard(held, {
      key: 'dreams',
      zone: 'cockpit.dreams',
      widget: {
        title: t('widget.title'), description: t('widget.description'), icon: PICTO, height: 220, minHeight: 120, frame: 'none',
        // The place a person gave the card while the dreams were a module.
        formerIds: ['plugin:@timon/dreams:dreams'],
      },
      Component: scopedToPackage(PLUGIN, Card),
    });
  });
}
