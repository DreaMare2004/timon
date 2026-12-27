/**
 * Whether a voice call is on, for whatever makes a sound. The state is a lock
 * of the browser, which every tab, window and worker of this origin reads, and
 * which the browser drops with the tab that holds it: a crash cannot leave
 * Timon silent, as a flag in the storage would.
 *
 * Another browser of the same computer, the desktop app beside one and each
 * standalone app of the desktop have locks of their own: the `call` package hears of a call held there from the daemon, and
 * holds this lock here for as long as the daemon says so (`client/elsewhere.ts`).
 */

/** `public/sw.js` and nothing else outside this file reads it by name. */
export const CALL_QUIET_LOCK = 'timon.call.quiet';

/** Calls of this window, for a browser without locks: it still keeps quiet for itself. */
let here = 0;

const lockManager = (): LockManager | undefined =>
  typeof navigator === 'undefined' ? undefined : navigator.locks as LockManager | undefined;

/**
 * Tells the other tabs that a call begins, so that they cut a sound already
 * playing. A passing message and never a state: whether a call is on is read
 * from the lock alone, so a lost message cannot leave a tab silent.
 */
const CALL_START_CHANNEL = 'timon.call.start';

const listeners = new Set<() => void>();
/** Open while this window listens. A channel does not hear itself, so this window posts through it. */
let channel: BroadcastChannel | null = null;

function openChannel(): BroadcastChannel | null {
  try {
    return typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(CALL_START_CHANNEL);
  } catch {
    return null;
  }
}

function callStarted(): void {
  for (const listener of [...listeners]) {
    // A plugin's listener must not keep the call from opening.
    try { listener(); } catch (error) { console.error('[voice] a call start listener failed', error); }
  }
}

function tellOtherTabs(): void {
  const through = channel ?? openChannel();
  if (!through) return;
  try { through.postMessage(null); } catch { /* the lock still holds the sounds to come */ }
  if (through !== channel) through.close();
}

/**
 * Calls `listener` when a voice call begins to connect, in any tab or window of
 * this browser: the moment to stop a sound already playing. Returns the unsubscribe.
 */
export function onCallStart(listener: () => void): () => void {
  // One entry per subscription, even for a function given twice.
  const entry = () => listener();
  listeners.add(entry);
  if (!channel) {
    channel = openChannel();
    channel?.addEventListener('message', callStarted);
  }
  return () => {
    if (!listeners.delete(entry) || listeners.size > 0) return;
    channel?.close();
    channel = null;
  };
}

/** From here a call is connecting. The returned function says it is over; calling it twice is harmless. */
export function beginCallQuiet(): () => void {
  let free = () => {};
  let ended = false;
  const over = new Promise<void>((resolve) => { free = resolve; });
  here += 1;
  callStarted();
  const locks = lockManager();
  if (!locks) tellOtherTabs();
  // Shared: a call that replaces another one begins before the first is over.
  // The others are told once the lock is held: a tab that starts a sound just after the message reads it.
  else void locks.request(CALL_QUIET_LOCK, { mode: 'shared' }, () => {
    if (!ended) tellOtherTabs();
    return over;
  }).catch(() => { if (!ended) tellOtherTabs(); }); // Refused: this window keeps its own count.
  return () => {
    if (ended) return;
    ended = true;
    here -= 1;
    free();
  };
}

/** A voice call is connecting or on, in any tab or window of this browser. Never rejects: in doubt, the sound plays. */
export async function callInProgress(): Promise<boolean> {
  if (here > 0) return true;
  try {
    const { held } = await lockManager()?.query() ?? {};
    return held?.some((lock) => lock.name === CALL_QUIET_LOCK) ?? false;
  } catch {
    return false;
  }
}
