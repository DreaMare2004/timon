// The halo and mascot an autonomous agent shows on the page it acts in: the same page script as a lent tab
// (lend/page-scripts.js haloFn), drawn over the agent's own debugger session. It exists only in the tabs of the agent's
// own window (tools resolve them from the sessions, never from another window), goes away after a while without a
// command, and is hidden while the agent takes a screenshot so it never appears in what the agent sees.
import { haloFn, haloMoveFn, haloVisibleFn } from '../lend/page-scripts.js';

/** Shorter than the debugger's own idle detach (30 s): the halo is taken off while the session is still attached. */
export const HALO_IDLE_MS = 20_000;

/**
 * `cdp`: agents/cdp.js. `label(agent)`: "<agent> is using this tab". `mascotFor(agent)`: the mascot as data or null
 * (optional, never allowed to fail an action).
 */
export function createAgentHalo({ cdp, label, mascotFor = async () => null, setTimer = setTimeout, clearTimer = clearTimeout }) {
  const timers = new Map(); // tabId -> idle timer
  const mascots = new Map(); // agent -> mascot data | null

  async function mascot(agent) {
    if (!mascots.has(agent)) mascots.set(agent, await Promise.resolve(mascotFor(agent)).catch(() => null) ?? null);
    return mascots.get(agent);
  }
  function arm(tabId) {
    clearTimer(timers.get(tabId));
    const timer = setTimer(() => { timers.delete(tabId); cdp.inPage(tabId, haloFn, { on: false, label: '' }).catch(() => {}); }, HALO_IDLE_MS);
    timer?.unref?.(); // Node (the tests) must not wait for it
    timers.set(tabId, timer);
  }

  return {
    /** The agent acts in this tab: the halo is there (kept as it is when already drawn) and its idle timer restarts. */
    async show(agent, tabId) {
      try {
        await cdp.inPage(tabId, haloFn, { on: true, keep: true, label: label(agent), mascot: (await mascot(agent)) ?? undefined });
        arm(tabId);
      } catch { /* a page the debugger cannot script (browser page, tab gone): no halo, the action goes on */ }
    },
    /** The mascot goes next to where the agent acts (viewport pixels). */
    async move(tabId, at) { await cdp.inPage(tabId, haloMoveFn, { x: at.x, y: at.y }).catch(() => {}); },
    /** Runs `fn` with the halo hidden (a screenshot), and shows it again whatever happens. */
    async hidden(tabId, fn) {
      await cdp.inPage(tabId, haloVisibleFn, { visible: false }).catch(() => {});
      try { return await fn(); } finally { await cdp.inPage(tabId, haloVisibleFn, { visible: true }).catch(() => {}); }
    },
    forget(tabId) { clearTimer(timers.get(tabId)); timers.delete(tabId); },
  };
}
