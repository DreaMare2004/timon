/**
 * Browser half of the usage statistics: its row in Settings, System, Privacy,
 * and the reporter of the opening and the page changes. Both leave with the
 * package.
 */
import { createElement, Suspense, lazy } from 'react';
import { installPackageStyles, reportUsage, scopedToPackage, usageSurface, type ClientContext } from '@timon/system';
import css from 'timon:styles';
import { startUsageReporting, windowReporterHost } from './reporter.js';

const PLUGIN = 'telemetry';

// Only the settings dialog shows it.
const Row = lazy(() => import('./settings.js').then((m) => ({ default: m.TelemetrySettings })));

function Settings() {
  return <Suspense fallback={null}><Row /></Suspense>;
}

export function apply(ctx: ClientContext): void {
  ctx.effect(() => installPackageStyles(PLUGIN, css));
  ctx.slots.register({ slot: 'settings.section' }, scopedToPackage(PLUGIN, Settings));
  if (typeof window !== 'undefined') ctx.effect(() => startUsageReporting(windowReporterHost(window), usageSurface(), reportUsage));
}
