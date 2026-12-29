/**
 * What this package reports about the person using the app: that it was opened,
 * which page they went to, and that an interface error happened, never what it
 * said. The daemon half decides whether anything leaves, reduces a page to its
 * section and counts an opening once a day.
 */
import type { UsageEvent, UsageSurface } from '@timon/system';

/** Pages of a signed-out visitor, or of an invited person who owes the mailed
 *  code (`/verify-email`): the daemon would refuse them anyway. */
const SIGNED_OUT = /^\/(?:login|invite|confirm-email|verify-email)(?:\/|$)/;
/** How often the reporter looks for a client-side navigation. */
export const PAGE_POLL_MS = 1_000;
/** At most one `ui_error` per section in this span: a render loop must not flood. */
export const UI_ERROR_GAP_MS = 60_000;

/** The bits of `window` the reporter reads, injectable for tests. */
export type ReporterHost = {
  location: { pathname: string };
  /** Milliseconds from navigation start to the end of the load, when the browser knows it. */
  loadMs?: () => number | undefined;
  now?: () => number;
  /** `error` and `unhandledrejection`: only that they happened is read, never what they say. */
  onError?: (fn: () => void) => () => void;
  setInterval(fn: () => void, ms: number): unknown;
  clearInterval(handle: unknown): void;
  addEventListener(type: 'popstate', fn: () => void): void;
  removeEventListener(type: 'popstate', fn: () => void): void;
};

/**
 * Reports the opening, then every page change. A client-side navigation
 * changes the path without an event every browser fires, so the path is
 * compared once a second — a string comparison. Returns what stops it.
 */
export function startUsageReporting(host: ReporterHost, surface: UsageSurface, report: (event: UsageEvent) => void): () => void {
  let last: string | null = null;
  const look = (): void => {
    const path = host.location.pathname;
    if (path === last) return;
    last = path;
    if (!SIGNED_OUT.test(path)) report({ name: 'page_viewed', surface, path });
  };
  const first = host.location.pathname;
  if (!SIGNED_OUT.test(first)) {
    const loadMs = host.loadMs?.();
    report({
      name: 'app_opened', surface, setupCompleted: !/^\/setup(?:\/|$)/.test(first),
      ...(typeof loadMs === 'number' && loadMs >= 0 ? { loadMs: Math.round(loadMs) } : {}),
    });
  }
  look();
  const timer = host.setInterval(look, PAGE_POLL_MS);
  // Outside a browser (tests rendering the app under jsdom) the poll must not
  // keep the process alive.
  (timer as { unref?: () => void } | null)?.unref?.();
  host.addEventListener('popstate', look);
  const lastError = new Map<string, number>();
  const stopErrors = host.onError?.(() => {
    const path = host.location.pathname;
    const section = path.split('/')[1] ?? '';
    const now = host.now?.() ?? Date.now();
    if (now - (lastError.get(section) ?? -Infinity) < UI_ERROR_GAP_MS) return;
    lastError.set(section, now);
    report({ name: 'ui_error', surface, path });
  });
  return () => {
    host.clearInterval(timer);
    host.removeEventListener('popstate', look);
    stopErrors?.();
  };
}

/** The reporter's view of the real page: the global timers, which can be unref'd outside a browser. */
export function windowReporterHost(win: Window): ReporterHost {
  return {
    location: win.location,
    setInterval: (fn, ms) => globalThis.setInterval(fn, ms),
    clearInterval: (handle) => globalThis.clearInterval(handle as ReturnType<typeof setInterval>),
    addEventListener: (type, fn) => win.addEventListener(type, fn),
    removeEventListener: (type, fn) => win.removeEventListener(type, fn),
    now: () => Date.now(),
    loadMs: () => {
      const nav = win.performance?.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined;
      return nav && nav.loadEventEnd > 0 ? nav.loadEventEnd : undefined;
    },
    onError: (fn) => {
      win.addEventListener('error', fn);
      win.addEventListener('unhandledrejection', fn);
      return () => {
        win.removeEventListener('error', fn);
        win.removeEventListener('unhandledrejection', fn);
      };
    },
  };
}
