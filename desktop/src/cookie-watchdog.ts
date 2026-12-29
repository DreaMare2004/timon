import { withDeadline } from './native-browser-cookies.js';

/**
 * Watches the cookie store of the app's own session (TODO #1435, GitHub issue 399).
 *
 * On Windows the network service sometimes stops answering while a signed-in
 * embedded tab settles: every cookie store hangs, the shell freezes, and only
 * a new process recovers. The watchdog asks the store a cheap question now and
 * then; after two answers missed in a row it relaunches the shell once. The
 * relaunched shell may do so again only after a stretch of healthy probes.
 */
export const COOKIE_WATCHDOG_INTERVAL_MS = 30_000;
export const COOKIE_WATCHDOG_TIMEOUT_MS = 5_000;
export const COOKIE_WATCHDOG_FAILURES = 2;
/** Healthy probes without a miss for this long after a relaunch: the next fault is a new one, not the same boot looping. */
export const COOKIE_WATCHDOG_COOLDOWN_MS = 10 * 60_000;
/** Inherited by the relaunched process: a store that is still stuck there is reported, not relaunched again, so no loop. */
export const COOKIE_WATCHDOG_RELAUNCHED_ENV = 'TIMON_COOKIE_WATCHDOG_RELAUNCHED';

export interface CookieWatchdogDeps {
  /** One cheap read of the store (`session.defaultSession.cookies.get` on a name nothing uses). */
  probe: () => Promise<unknown>;
  /** Restarts the shell. Called at most once. */
  relaunch: () => void;
  log: (line: string) => void;
  /** True while a quit, an update or an uninstall is under way: nothing is probed then. */
  paused?: () => boolean;
  /** This process comes from a relaunch: failures are only reported until the store has stayed healthy for `cooldownMs`. */
  alreadyRelaunched?: boolean;
  intervalMs?: number;
  timeoutMs?: number;
  failures?: number;
  cooldownMs?: number;
  /** The clock the cooldown is measured with; tests drive it. */
  now?: () => number;
}

export type WatchdogTick = 'ok' | 'failed' | 'relaunched' | 'reported' | 'skipped';

export interface CookieWatchdog {
  /** One probe; the timer calls it, and so do the tests. */
  tick: () => Promise<WatchdogTick>;
  stop: () => void;
}

export function startCookieWatchdog(deps: CookieWatchdogDeps): CookieWatchdog {
  const timeoutMs = deps.timeoutMs ?? COOKIE_WATCHDOG_TIMEOUT_MS;
  const limit = deps.failures ?? COOKIE_WATCHDOG_FAILURES;
  const cooldownMs = deps.cooldownMs ?? COOKIE_WATCHDOG_COOLDOWN_MS;
  const now = deps.now ?? Date.now;
  let relaunchedRecently = deps.alreadyRelaunched === true;
  let healthySince: number | null = null;
  let missed = 0;
  let busy = false;
  let done = false;

  const tick = async (): Promise<WatchdogTick> => {
    if (done || busy || deps.paused?.()) return 'skipped';
    busy = true;
    const begun = Date.now();
    try {
      await withDeadline(deps.probe(), timeoutMs, 'the cookie store');
      if (missed > 0) deps.log(`[cookie-watchdog] the cookie store answers again after ${missed} missed probe(s)`);
      missed = 0;
      if (relaunchedRecently) {
        healthySince ??= now();
        if (now() - healthySince >= cooldownMs) {
          relaunchedRecently = false;
          healthySince = null;
          deps.log('[cookie-watchdog] the cookie store has stayed healthy since the relaunch: a new fault may relaunch the shell again');
        }
      }
      return 'ok';
    } catch (error) {
      // One miss restarts the cooldown: a store that comes and goes must not earn another relaunch.
      healthySince = null;
      missed += 1;
      deps.log(`[cookie-watchdog] probe ${missed}/${limit} failed after ${Date.now() - begun} ms: ${(error as Error).message}`);
      if (missed < limit) return 'failed';
      done = true;
      if (relaunchedRecently) {
        deps.log('[cookie-watchdog] the store is still stuck after a relaunch: not relaunching again');
        return 'reported';
      }
      deps.log('[cookie-watchdog] the cookie store does not answer: relaunching the shell');
      deps.relaunch();
      return 'relaunched';
    } finally { busy = false; }
  };

  const timer = setInterval(() => { void tick(); }, deps.intervalMs ?? COOKIE_WATCHDOG_INTERVAL_MS);
  timer.unref();
  return { tick, stop: () => { done = true; clearInterval(timer); } };
}
