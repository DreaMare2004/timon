// The sampling logic of the live thumbnail of a lent tab in the background. Pure: no chrome.*, no DOM, the
// clock and the timers are injected, so the rate, the back-off and the automatic stops are tested alone.
//
// Privacy and cost: it runs only while a lent tab is live, it takes one small capture at a time, slows down when
// the page does not change, and stops by itself (tab no longer lent, taken over, too long, no action for a while,
// repeated failures). Frames go to the panel, never anywhere else.

/** Fastest rate while the agent acts (about 2 frames per second) and slowest when nothing moves. */
export const FAST_GAP_MS = 500;
export const SLOW_GAP_MS = 4_000;
/** The gap grows by this factor each time a frame is identical to the last one. */
export const BACKOFF = 1.5;
/** A capture that takes longer is given up (a hidden tab may never answer). */
export const CAPTURE_TIMEOUT_MS = 3_000;
/** After this many failures in a row the view stops instead of hammering the tab. */
export const MAX_FAILURES = 4;
/** A frame bigger than this (base64 characters) is dropped, not shown. */
export const MAX_FRAME_CHARS = 90_000;
/** No action for this long: the view pauses (the next action wakes it). */
export const IDLE_STOP_MS = 2 * 60_000;
/** One live session never lasts longer than this: the person starts it again if they still want it. */
export const MAX_SESSION_MS = 20 * 60_000;

/** The gap before the next capture, from how many identical frames came in a row. */
export function nextGap(unchanged) {
  return Math.min(SLOW_GAP_MS, Math.round(FAST_GAP_MS * BACKOFF ** Math.max(0, unchanged)));
}

/**
 * `capture()` -> a base64 JPEG or null. `isLive()` tells whether the tab is still lent and with the agent.
 * `canCapture()` (optional) is false while nobody looks at the view (panel hidden): nothing is captured then.
 * `onFrame(data)`; `onStop(reason)` with reason: ended | limit | idle | failed.
 */
export function createSampler({ capture, isLive, canCapture = () => true, onFrame, onStop = () => {}, now = Date.now, setTimer = setTimeout, clearTimer = clearTimeout }) {
  let timer = null;
  let running = false;
  let inflight = false;
  let stoppedFor = null;
  let startedAt = 0;
  let lastAction = 0;
  let lastCapture = -Infinity;
  let last = null;
  let unchanged = 0;
  let failures = 0;

  const schedule = (ms) => { clearTimer(timer); timer = setTimer(tick, Math.max(0, ms)); };

  function stop(reason) {
    if (!running) return;
    running = false;
    stoppedFor = reason;
    clearTimer(timer);
    timer = null;
    onStop(reason);
  }

  async function tick() {
    timer = null;
    if (!running || inflight) return;
    if (!isLive()) return stop('ended');
    const t = now();
    if (t - startedAt >= MAX_SESSION_MS) return stop('limit');
    if (t - lastAction >= IDLE_STOP_MS) return stop('idle');
    if (!canCapture()) return schedule(SLOW_GAP_MS);
    inflight = true;
    let data = null;
    try {
      let late;
      const timeout = new Promise((resolve) => { late = setTimer(() => resolve(null), CAPTURE_TIMEOUT_MS); });
      data = await Promise.race([Promise.resolve().then(capture), timeout]);
      clearTimer(late);
    } catch { data = null; }
    inflight = false;
    lastCapture = now();
    if (!running) return;
    if (typeof data !== 'string' || !data || data.length > MAX_FRAME_CHARS) {
      failures += 1;
      if (failures >= MAX_FAILURES) return stop('failed');
      return schedule(nextGap(failures));
    }
    failures = 0;
    if (data === last) unchanged += 1;
    else { unchanged = 0; last = data; if (isLive()) onFrame(data); }
    schedule(nextGap(unchanged));
  }

  return {
    start() {
      if (running) return;
      running = true;
      stoppedFor = null;
      startedAt = lastAction = now();
      unchanged = 0;
      failures = 0;
      last = null;
      schedule(0);
    },
    /** The agent just acted: look soon and often again; wakes a view that paused for lack of action. */
    poke() {
      lastAction = now();
      if (!running) {
        if (stoppedFor === 'idle') this.start();
        return;
      }
      unchanged = 0;
      if (!inflight) schedule(Math.max(0, lastCapture + FAST_GAP_MS - now()));
    },
    stop: () => stop('ended'),
    isRunning: () => running,
    stoppedFor: () => stoppedFor,
  };
}
