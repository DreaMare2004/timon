/** Browser half of the memory: its page, which the Activity page also shows in a tab. */
import { createElement, lazy, Suspense } from 'react';
import { installPackageStyles, registerProductPage, scopedToPackage, type ClientContext } from '@timon/system';
import css from 'timon:styles';

const PLUGIN = 'memory';

const MemoryPage = lazy(() => import('./page.js'));

function Page() {
  return <Suspense fallback={null}><MemoryPage /></Suspense>;
}

export function apply(ctx: ClientContext): void {
  ctx.effect(() => installPackageStyles(PLUGIN, css));
  registerProductPage(ctx, { route: '/memory', Component: scopedToPackage(PLUGIN, Page) });
}
