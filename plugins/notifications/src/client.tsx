/**
 * The browser half of the notification centre: the bell, the archive page, the
 * sounds and their settings.
 *
 * The bell is ONE widget that takes the shape of its zone: the icon and its
 * badge in a compact zone (the top bar's line, a sidebar), the dropdown's list
 * as a card in a wide one (cockpit, chat column). It starts in the top bar
 * (`placedByDefault`), and Edit Layout moves it into a rail and back.
 */
import { createElement, lazy, Suspense } from 'react';
import { installPackageStyles, registerCockpitCard, registerProductPage, scopedToPackage, whilePageAllowed, type ClientContext } from '@timon/system';
import css from 'timon:styles';
import { BellWidget } from './bell-widget.js';
import { PLUGIN } from './scope.js';
import { playNotificationSounds } from './sounds.js';
import { t } from './strings.js';

const ROUTE = '/notifications';
const PICTO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg>';

const Page = lazy(() => import('./notifications-page.js').then((m) => ({ default: m.NotificationsPage })));
const Sounds = lazy(() => import('./notification-sound-settings.js').then((m) => ({ default: m.NotificationSoundSettings })));
const NotificationsPage = () => <Suspense fallback={null}><Page /></Suspense>;
const SoundSettings = () => <Suspense fallback={null}><Sounds /></Suspense>;

export function apply(ctx: ClientContext): void {
  ctx.effect(() => installPackageStyles(PLUGIN, css));
  registerProductPage(ctx, { route: ROUTE, Component: scopedToPackage(PLUGIN, NotificationsPage) });
  // A viewer who cannot open the centre gets no bell either: its list leads to a page that would refuse them.
  ctx.effect(() => whilePageAllowed(ROUTE, () => {
    const leaves: Array<() => void> = [];
    registerCockpitCard({ ...ctx, effect: (setup) => { const leave = setup(); if (leave) leaves.push(leave); } }, {
      key: 'bell',
      widget: {
        title: t('widgetCatalog.bell.title'),
        icon: PICTO,
        description: t('widgetCatalog.bell.description'),
        zone: 'topbar.widget',
        height: 320,
        minHeight: 160,
        frame: 'none',
        bar: true,
        placedByDefault: true,
        // `inbox` was the dropdown as a card of its own: two widgets for one feed.
        formerIds: ['plugin:@timon/notifications:bell', 'plugin:@timon/notifications:inbox'],
      },
      Component: scopedToPackage(PLUGIN, BellWidget),
    });
    return () => { for (const leave of leaves.reverse()) leave(); };
  }));
  ctx.effect(() => whilePageAllowed('/settings', () => ctx.slots.register(
    { slot: 'settings.notifications', key: 'sounds' }, scopedToPackage(PLUGIN, SoundSettings),
  )));
  ctx.effect(playNotificationSounds);
}
