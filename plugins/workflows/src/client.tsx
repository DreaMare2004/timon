/**
 * Browser half of the workflows: the gallery, the builder, a run, the trace of
 * a mission, and the two cards (latest runs in the cockpit, trace in a chat).
 */
import { createElement, lazy, Suspense, type ComponentType } from 'react';
import { Workflow } from 'lucide-react';
import {
  installPackageStyles, registerCockpitCard, registerProductPage, scopedToPackage, usePathname, type ClientContext, type WidgetProps,
} from '@timon/system';
import css from 'timon:styles';
import { PLUGIN } from './scope.js';
import { t } from './strings.js';

const RUNS_PICTO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M10.2 8.6v6.8l5.3-3.4z"/></svg>';
const TRACE_PICTO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l2.5-6.5 5 13 2.5-6.5h4"/></svg>';

/** Read when it is shown. The gallery and the builder are two loads: opening the list does not fetch the builder's canvas. */
function onDemand<P extends object = Record<string, never>>(load: () => Promise<{ default: ComponentType<P> }>): ComponentType<P> {
  const Screen = lazy(load) as unknown as ComponentType<P>;
  return (props) => <Suspense fallback={null}><Screen {...props} /></Suspense>;
}

const WorkflowsPage = onDemand<object>(() => import('./page.js').then((m) => ({ default: m.WorkflowsPage })));
const WorkflowBuilder = onDemand<{ slug: string }>(() => import('./builder.js').then((m) => ({ default: m.WorkflowBuilder })));
const WorkflowRunPage = onDemand<{ slug: string; runId: string }>(() => import('./run-page.js').then((m) => ({ default: m.WorkflowRunPage })));
const TracePage = onDemand<{ traceId: string }>(() => import('./trace-page.js').then((m) => ({ default: m.TracePage })));
const WorkflowRunsWidget = onDemand<WidgetProps>(() => import('./widget.js').then((m) => ({ default: m.WorkflowRunsWidget })));
const ChatTraceWidget = onDemand<object>(() => import('./chat-trace-widget.js').then((m) => ({ default: m.ChatTraceWidget })));

function pathSegments(pathname: string | null): string[] {
  return (pathname ?? '').split('/').filter(Boolean).map(decodeURIComponent);
}

function WorkflowRoutePage() {
  const parts = pathSegments(usePathname());
  if (parts[1] === 'runs' && parts[2]) return <WorkflowRunPage slug="" runId={parts[2]} />;
  if (parts[2] === 'runs' && parts[3]) return <WorkflowRunPage slug={parts[1] ?? ''} runId={parts[3]} />;
  return <WorkflowBuilder key={parts[1] ?? ''} slug={parts[1] ?? ''} />;
}

function TraceRoutePage() {
  return <TracePage traceId={pathSegments(usePathname())[1] ?? ''} />;
}

export function apply(ctx: ClientContext): void {
  ctx.effect(() => installPackageStyles(PLUGIN, css));
  registerProductPage(ctx, {
    route: '/workflows',
    Component: scopedToPackage(PLUGIN, WorkflowsPage),
    nav: { label: () => t('nav.workflows'), icon: Workflow, order: 90, zone: 'nav.workflows' },
  });
  registerProductPage(ctx, { route: '/workflows/*', Component: scopedToPackage(PLUGIN, WorkflowRoutePage) });
  registerProductPage(ctx, { route: '/trace/*', Component: scopedToPackage(PLUGIN, TraceRoutePage) });
  registerCockpitCard(ctx, {
    key: 'workflow-runs',
    zone: 'cockpit.workflow-runs',
    widget: {
      title: t('runsCard.title'), description: t('runsCard.description'), icon: RUNS_PICTO, height: 240, minHeight: 140, frame: 'none',
      // The place a person gave the cards while the workflows were a module.
      formerIds: ['plugin:@timon/workflows:workflow-runs'],
    },
    Component: scopedToPackage(PLUGIN, WorkflowRunsWidget),
  });
  ctx.slots.register({
    slot: 'chat.right.widget',
    key: 'trace',
    widget: {
      title: t('traceCard.title'), description: t('traceCard.description'), icon: TRACE_PICTO, height: 300, minHeight: 160,
      formerIds: ['plugin:@timon/workflows:trace'],
    },
  }, scopedToPackage(PLUGIN, ChatTraceWidget));
}
