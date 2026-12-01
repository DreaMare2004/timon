// Records a journey in one tab: injects the page script, listens to what it reports, follows the tab from page to page
// (the script is lost at every navigation, so it is injected again), and hands each event to `onEvent`.
import { siteOf } from '../lend/policy.js';
import { teachPageScript } from './page-script.js';

/** The tab changing page is a step too: the page script cannot report it, it is gone by then. */
export function navigationEvent(change, tab, lastUrl) {
  if (!change.url || change.url === lastUrl) return null;
  return siteOf(tab.url ?? change.url) ? { kind: 'navigate', url: change.url } : null;
}

/**
 * `browser` is the `chrome` object. `onEvent(event)` gets the events in order; `onEnd(reason)` is told when the recording
 * stops by itself ('closed': the tab is gone). Returns { stop() }.
 */
export async function startRecording({ tabId, browser = chrome, onEvent, onEnd }) {
  let lastUrl = (await browser.tabs.get(tabId)).url;
  let active = true;
  const inject = (op) => browser.scripting.executeScript({ target: { tabId }, func: teachPageScript, args: [op] }).catch(() => {});
  await inject('start');

  const onMessage = (message, sender) => {
    if (!active || message?.type !== 'teach-event' || sender?.id !== browser.runtime.id || sender.tab?.id !== tabId) return false;
    onEvent(message.event);
    return false;
  };
  const onUpdated = (id, change, tab) => {
    if (!active || id !== tabId) return;
    const event = navigationEvent(change, tab, lastUrl);
    if (change.url) lastUrl = change.url;
    if (event) onEvent(event);
    // The page loaded again: listen again.
    if (change.status === 'complete') inject('start');
  };
  const onRemoved = (id) => { if (active && id === tabId) { active = false; cleanup(); onEnd?.('closed'); } };
  function cleanup() {
    browser.runtime.onMessage.removeListener(onMessage);
    browser.tabs.onUpdated.removeListener(onUpdated);
    browser.tabs.onRemoved.removeListener(onRemoved);
  }
  browser.runtime.onMessage.addListener(onMessage);
  browser.tabs.onUpdated.addListener(onUpdated);
  browser.tabs.onRemoved.addListener(onRemoved);

  return {
    async stop() {
      if (!active) return;
      active = false;
      cleanup();
      await inject('stop');
    },
  };
}
