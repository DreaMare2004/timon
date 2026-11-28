// The only module of the autonomous agents that talks to chrome.debugger (CDP 1.3): real mouse and keyboard
// events, screenshots, and javascript_exec. Attached on demand, detached after 30 s without a command.
// Adapted from "Timon in Chrome" (MIT, Florent BL); javascript_exec runs in an ISOLATED WORLD here (see below).

export const IDLE_DETACH_MS = 30_000;

export function createAgentCdp({ api = chrome.debugger, setTimer = setTimeout, clearTimer = clearTimeout } = {}) {
  const attached = new Map(); // tabId -> idle timer
  const worlds = new Map(); // tabId -> execution context id of the isolated world

  const idle = (tabId) => {
    clearTimer(attached.get(tabId));
    const timer = setTimer(() => detach(tabId), IDLE_DETACH_MS);
    timer?.unref?.(); // Node (the tests) must not wait for it; in the service worker the timer is a number
    attached.set(tabId, timer);
  };
  async function detach(tabId) {
    clearTimer(attached.get(tabId));
    attached.delete(tabId);
    worlds.delete(tabId);
    await api.detach({ tabId }).catch(() => {});
  }
  async function ensure(tabId) {
    if (!attached.has(tabId)) {
      try { await api.attach({ tabId }, '1.3'); } catch (e) { if (!/already attached/i.test(String(e?.message))) throw e; }
      attached.set(tabId, null);
    }
    idle(tabId);
  }
  const send = async (tabId, method, params = {}) => { await ensure(tabId); return api.sendCommand({ tabId }, method, params); };

  // DevTools closed the session, or the tab went: what was cached is stale.
  const onDetach = (source) => { clearTimer(attached.get(source.tabId)); attached.delete(source.tabId); worlds.delete(source.tabId); };

  /**
   * Runs code in an isolated world of the page: it sees the DOM, but not the page's own JavaScript variables, and the
   * page's scripts cannot see or alter it. Inspection, not a way to drive the page's code. The world is gone after
   * a navigation: it is made again once.
   */
  async function evaluate(tabId, expression) {
    for (let attempt = 0; ; attempt += 1) {
      let contextId = worlds.get(tabId);
      if (contextId === undefined) {
        const { frameTree } = await send(tabId, 'Page.getFrameTree');
        ({ executionContextId: contextId } = await send(tabId, 'Page.createIsolatedWorld', { frameId: frameTree.frame.id, worldName: 'timon-agent', grantUniveralAccess: false /* sic: CDP spells it this way */ }));
        worlds.set(tabId, contextId);
      }
      try {
        return await send(tabId, 'Runtime.evaluate', { expression, contextId, awaitPromise: true, returnByValue: true, replMode: true, timeout: 15000 });
      } catch (err) {
        worlds.delete(tabId);
        if (attempt === 1 || !/context|world|not found/i.test(String(err?.message))) throw err;
      }
    }
  }

  return { send, detach, onDetach, evaluate, attached: () => [...attached.keys()] };
}
