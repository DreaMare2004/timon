// Reads the active tab on a click. Why scripting + activeTab, and nothing broader:
//  - the page is read ONLY when the person clicks "Attach this page", never in the
//    background, so there is no content script and no standing host permission;
//  - chrome.scripting is how a one-off function runs in the tab (readPage, page.js);
//  - activeTab covers the tab the person opened Timon on (it gives the tab's URL and
//    the right to inject). Chrome does not grant it on a click inside the side
//    panel, so for another page we ask, on that click, for that ONE origin through
//    optional_host_permissions: a prompt the person can refuse.
import { classifyTabUrl, buildPageContext, buildTaskPage, base64OfDataUrl, readPage } from './page.js';
import { ensureOrigins } from './all-sites.js';

async function run(c, tabId) {
  const results = await c.scripting.executeScript({ target: { tabId }, func: readPage });
  return results?.[0]?.result ?? null;
}

/**
 * Resolves to { ok: true, context } or { ok: false, reason }, reason being one of
 * 'forbidden' (chrome://, Web Store…), 'unknown' (no access to this tab yet),
 * 'denied' (the person refused the access), 'empty' (nothing to read), 'failed'.
 */
export async function captureActiveTab(c = chrome) {
  const [tab] = await c.tabs.query({ active: true, lastFocusedWindow: true });
  return captureTab(tab, c);
}

// What the click gave access to: the tab and what readPage() returned in it, or why not.
async function readTab(tab, c, { asked = false } = {}) {
  if (!tab?.id) return { ok: false, reason: 'failed' };
  const kind = classifyTabUrl(tab.url);
  if (!kind.ok) return { ok: false, reason: kind.reason };

  let raw;
  try {
    raw = await run(c, tab.id);
  } catch {
    // `asked`: the caller already put the question for this tab's origin, so it is not asked twice.
    const granted = asked ? false : await ensureOrigins([`${kind.origin}/*`], c);
    if (!granted) return { ok: false, reason: 'denied' };
    try {
      raw = await run(c, tab.id);
    } catch {
      return { ok: false, reason: 'failed' };
    }
  }
  if (!raw) return { ok: false, reason: 'failed' };
  // The tab may have navigated since the query: judge the address that was actually read.
  if (!classifyTabUrl(raw.url).ok) return { ok: false, reason: 'forbidden' };
  return { ok: true, tab, raw };
}

/** Same as captureActiveTab for a given tab ({ id, url }); `maxBytes` bounds the text kept (several tabs share a budget). */
export async function captureTab(tab, c = chrome, { maxBytes, asked = false } = {}) {
  const read = await readTab(tab, c, { asked });
  if (!read.ok) return read;
  const context = buildPageContext(read.raw, maxBytes);
  return context ? { ok: true, context } : { ok: false, reason: 'empty' };
}

/**
 * The page of a task, on a click: { ok: true, page: { url, title, selection? }, windowId } or { ok: false, reason } (same
 * reasons as above). The page reading needs no text, only what is selected.
 */
export async function captureTaskPage(c = chrome) {
  const [active] = await c.tabs.query({ active: true, lastFocusedWindow: true });
  const read = await readTab(active, c);
  if (!read.ok) return read;
  const page = buildTaskPage(read.raw);
  return page ? { ok: true, page, windowId: read.tab.windowId } : { ok: false, reason: 'failed' };
}

/** The visible part of the tab as base64 PNG, or null (no access, a tab that cannot be captured). */
export async function captureScreenshot(c = chrome, windowId) {
  try {
    return base64OfDataUrl(await c.tabs.captureVisibleTab(windowId, { format: 'png' }));
  } catch {
    return null;
  }
}
