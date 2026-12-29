/**
 * Browser half of the Chrome side panel: the pane that connects the Chrome
 * profiles and lists their tokens, and the home's card, shown while no profile
 * is connected.
 */
import { createElement, lazy, Suspense } from 'react';
import { installPackageStyles, registerCockpitCard, scopedToPackage, type ClientContext } from '@timon/system';
import css from 'timon:styles';
import { t } from './strings.js';

const PLUGIN = 'chrome-extension';

// Only the settings dialog and the home show them.
const Settings = lazy(() => import('./settings.js').then((m) => ({ default: m.ChromeExtensionSettings })));
const ConnectCard = lazy(() => import('./connect-chrome.js').then((m) => ({ default: m.ConnectChromeCard })));

export function apply(ctx: ClientContext): void {
  ctx.effect(() => installPackageStyles(PLUGIN, css));
  ctx.effect(() => ctx.slots.register({ slot: 'settings.section' }, scopedToPackage(PLUGIN, () => <Suspense fallback={null}><Settings /></Suspense>)));
  registerCockpitCard(ctx, {
    key: 'connect',
    widget: {
      title: t('connect.card.title'), description: t('connect.card.body'), zone: 'gauche', height: 220, minHeight: 150,
      // The place a person gave the card while the panel was a module.
      formerIds: ['plugin:@timon/chrome-extension:connect'],
    },
    Component: scopedToPackage(PLUGIN, () => <Suspense fallback={null}><ConnectCard /></Suspense>),
  });
}
