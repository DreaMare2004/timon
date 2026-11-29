// Drives the layer in the active tab, on the person's click: same access as "Attach this page" (scripting +
// activeTab, and for another page one optional origin asked on that click). Nothing runs in the background.
import { classifyTabUrl } from '../page.js';
import { annotateTool } from './page-tool.js';
import { cleanSnapshot } from './model.js';
import { ensureOrigins } from '../all-sites.js';

/** A message a PNG may weigh before the daemon refuses it (`IMAGE_MAX_BYTES`): past it the picture is sent as JPEG. */
export const IMAGE_MAX_BYTES = 4 * 1024 * 1024;

const run = (c, tabId, op, arg) => c.scripting.executeScript({ target: { tabId }, func: annotateTool, args: [op, arg ?? null] }).then((r) => r?.[0]?.result ?? null);

/**
 * Opens the layer on the tab the person is looking at. Resolves to { ok: true, session } (tab, window, origin) or
 * { ok: false, reason } with a reason of attachFailed_* ('forbidden', 'unknown', 'denied', 'failed').
 */
export async function startAnnotating(c, { tool, labels }) {
  const [tab] = await c.tabs.query({ active: true, lastFocusedWindow: true }).catch(() => []);
  if (!tab?.id) return { ok: false, reason: 'failed' };
  const kind = classifyTabUrl(tab.url);
  if (!kind.ok) return { ok: false, reason: kind.reason };
  const open = () => run(c, tab.id, 'start', { tool, labels });
  let started;
  try {
    started = await open();
  } catch {
    const granted = await ensureOrigins([`${kind.origin}/*`], c);
    if (!granted) return { ok: false, reason: 'denied' };
    try { started = await open(); } catch { return { ok: false, reason: 'failed' }; }
  }
  return started?.ok ? { ok: true, session: { tabId: tab.id, windowId: tab.windowId, origin: kind.origin, url: tab.url } } : { ok: false, reason: 'failed' };
}

/** What the tab has now, cleaned; null when the layer is gone (the page was reloaded or navigated) or the tab left its origin. */
export async function readMarks(c, session) {
  const tab = await c.tabs.get(session.tabId).catch(() => null);
  if (!tab || !classifyTabUrl(tab.url).ok || classifyTabUrl(tab.url).origin !== session.origin) return null;
  const raw = await run(c, session.tabId, 'snapshot').catch(() => null);
  return cleanSnapshot(raw);
}

export const setTool = (c, session, tool) => run(c, session.tabId, 'tool', tool).catch(() => null);
export const setComment = (c, session, n, text) => run(c, session.tabId, 'comment', { n, text }).catch(() => null);
export const removeMark = (c, session, n) => run(c, session.tabId, 'remove', n).catch(() => null);
export const clearMarks = (c, session) => run(c, session.tabId, 'clear').catch(() => null);

/** Removes the layer and everything it kept: no trace left in the page. */
export const stopAnnotating = (c, session) => run(c, session.tabId, 'stop').catch(() => null);

/**
 * The page as the person sees it, marks included, as { media_type, data } (base64), or null. The tab must still be
 * the one in front: another tab would be photographed otherwise. The comment box and the hover frame are hidden
 * for the picture and come back after it. `format`: 'png' first; a picture over the limit is taken again as JPEG.
 */
export async function takePicture(c, session, { maxBytes = IMAGE_MAX_BYTES, allowJpeg = true } = {}) {
  const [active] = await c.tabs.query({ active: true, windowId: session.windowId }).catch(() => []);
  if (!active || active.id !== session.tabId) return null;
  try {
    await run(c, session.tabId, 'quiet', true);
    const grab = async (format) => {
      const url = await c.tabs.captureVisibleTab(session.windowId, format === 'jpeg' ? { format, quality: 80 } : { format });
      const m = /^data:(image\/(?:png|jpeg));base64,([A-Za-z0-9+/]+={0,2})$/.exec(url ?? '');
      return m ? { media_type: m[1], data: m[2] } : null;
    };
    let pic = await grab('png');
    if (pic && allowJpeg && pic.data.length * 0.75 > maxBytes) pic = await grab('jpeg');
    return pic && pic.data.length * 0.75 <= maxBytes ? pic : null;
  } catch {
    return null;
  } finally {
    await run(c, session.tabId, 'quiet', false).catch(() => null);
  }
}
