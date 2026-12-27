/**
 * Browser half of the machines: Settings → Machines and the switcher at the
 * foot of the nav.
 *
 * What it shows and does goes through the daemon of THIS computer. While
 * another machine is driven, the app mounts this computer's copy whatever that
 * machine has (`remote-plugins.ts`): the way back must not depend on it.
 */
import { createElement, lazy, Suspense } from 'react';
import { installPackageStyles, scopedToPackage, type ClientContext } from '@timon/system';
import css from 'timon:styles';
import { PLUGIN } from './scope.js';
import { MachineSwitcher } from './switcher.js';

// Read when the pane opens: every page of the app loads the switcher.
const Settings = lazy(() => import('./settings.js').then((m) => ({ default: m.MachinesSettings })));

export function apply(ctx: ClientContext): void {
  ctx.effect(() => installPackageStyles(PLUGIN, css));
  ctx.effect(() => ctx.slots.register({ slot: 'settings.section' }, scopedToPackage(PLUGIN, () => <Suspense fallback={null}><Settings /></Suspense>)));
  ctx.effect(() => ctx.slots.register({ slot: 'nav.footer' }, scopedToPackage(PLUGIN, MachineSwitcher)));
}
