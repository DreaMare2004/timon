/** The browser half: what a messaging plugin imports in its `src/client.tsx`. */
import { createElement, lazy, Suspense } from 'react';
import { installPackageStyles, scopedToPackage, type ClientContext } from '@timon/system';
import type { MessagingScreens } from './api.js';

export type { MessagingScreens };

// Only the settings show them.
const Settings = lazy(() => import('./settings.js').then((m) => ({ default: m.MessagingSettings })));

/**
 * The settings of the plugin. `screens` is read when they are drawn, so that its
 * words follow the language of the reader; `css` is the plugin's `timon:styles`,
 * which hold those of the kit.
 */
export function registerMessagingSettings(ctx: ClientContext, css: string, screens: () => MessagingScreens): void {
  const { pluginId } = screens();
  ctx.effect(() => installPackageStyles(pluginId, css));
  ctx.effect(() => ctx.slots.register({ slot: 'settings.section' }, scopedToPackage(pluginId, () => <Suspense fallback={null}><Settings {...screens()} /></Suspense>)));
}
