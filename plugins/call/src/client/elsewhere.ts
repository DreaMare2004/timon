/**
 * A call on another client of the same person. The desktop app, each standalone
 * app installed from it and a browser have a profile of their own and share no
 * lock, so only the daemon can tell one of the other's call. Here it counts as a
 * call of this browser, which then keeps every sound of Timon off.
 */
import { beginCallQuiet } from '@timon/system';
import type { Realtime } from './daemon.js';

/** The daemon repeats that a call is on every 5 s: without a word for this long, it is over. */
export const LIVE_FOR_MS = 20_000;

/** Keeps quiet during the person's calls, wherever they are held. Returns the way to stop. */
export function followCallsElsewhere(realtime: Realtime, begin: () => () => void = beginCallQuiet, liveForMs = LIVE_FOR_MS): () => void {
  let end: (() => void) | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const over = () => {
    clearTimeout(timer);
    end?.();
    end = null;
  };
  const off = realtime.subscribe('live', (payload) => {
    if ((payload as { live?: unknown } | null)?.live !== true) { over(); return; }
    end ??= begin();
    clearTimeout(timer);
    // Lost connection, daemon stopped, another account signed in: never silent for good.
    timer = setTimeout(over, liveForMs);
  });
  return () => { off(); over(); };
}
