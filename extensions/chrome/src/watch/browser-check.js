// A watch the daemon cannot read (a page behind a login, or built by scripts) is read here, in the person's own Chrome:
// the page opens in a background tab, the watched text is read, the tab closes. Only while Chrome is open, and only on a site
// the person allowed (optional host permission, asked when they created the watch).
import { watchPageScript } from './page-script.js';

export const LOAD_TIMEOUT_MS = 30_000;
/** Pages that build themselves with scripts get a moment after "complete". */
export const SETTLE_MS = 2_000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Resolves when the tab has finished loading, or after `timeoutMs` (a page that never settles is read as it is). */
function loaded(tabs, tabId, timeoutMs) {
  return new Promise((resolve) => {
    const done = () => { clearTimeout(timer); tabs.onUpdated.removeListener(listener); resolve(); };
    const listener = (id, info) => { if (id === tabId && info.status === 'complete') done(); };
    const timer = setTimeout(done, timeoutMs);
    tabs.onUpdated.addListener(listener);
    // It may have finished before the listener was there.
    tabs.get(tabId).then((tab) => { if (tab?.status === 'complete') done(); }).catch(done);
  });
}

/**
 * Reads one watch. Resolves to { text } or { error } (an error code the daemon knows: element_not_found, fetch_failed…).
 * `api` is the `chrome` object (or a stand-in for the tests).
 */
export async function checkInBrowser(watch, api = chrome, { settleMs = SETTLE_MS, timeoutMs = LOAD_TIMEOUT_MS } = {}) {
  let origin;
  try { origin = `${new URL(watch.url).origin}/*`; } catch { return { error: 'fetch_failed' }; }
  if (!(await api.permissions.contains({ origins: [origin] }).catch(() => false))) return { error: 'fetch_failed' };
  let tab;
  try {
    tab = await api.tabs.create({ url: watch.url, active: false });
    await loaded(api.tabs, tab.id, timeoutMs);
    await sleep(settleMs);
    const [injected] = await api.scripting.executeScript({
      target: { tabId: tab.id }, func: watchPageScript, args: ['read', { target: watch.target, selector: watch.selector }],
    });
    const result = injected?.result;
    if (!result) return { error: 'fetch_failed' };
    return result.found ? { text: result.text } : { error: 'element_not_found' };
  } catch {
    return { error: 'fetch_failed' };
  } finally {
    if (tab?.id !== undefined) await api.tabs.remove(tab.id).catch(() => {});
  }
}
