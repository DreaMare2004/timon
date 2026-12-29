/** The browser half of the Company package: its page, and the same chart as a view of the Agents page. */
import { createElement, lazy, Suspense } from 'react';
import { registerProductPage, whilePageAllowed, type ClientContext } from '@timon/system';

const Chart = lazy(() => import('./company-view.js').then((m) => ({ default: m.CompanyView })));
const CompanyView = () => <Suspense fallback={null}><Chart /></Suspense>;

export function apply(ctx: ClientContext): void {
  registerProductPage(ctx, { route: '/company', Component: CompanyView });
  ctx.effect(() => whilePageAllowed('/agents', () => ctx.slots.register({ slot: 'agents.view', key: 'company' }, CompanyView)));
}
