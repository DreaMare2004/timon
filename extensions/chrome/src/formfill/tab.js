// Reads and fills the active tab on a click. Same access as "Attach this page" (capture.js): scripting + activeTab,
// and, for another page, one optional origin asked on that click. Nothing runs in the background, nothing is submitted.
import { classifyTabUrl } from '../page.js';
import { formTool } from './tool.js';
import { ensureOrigins } from '../all-sites.js';

const run = (c, tabId, op, arg) => c.scripting.executeScript({ target: { tabId }, func: formTool, args: [op, arg ?? null] }).then((r) => r?.[0]?.result ?? null);

async function activeTab(c) {
  const [tab] = await c.tabs.query({ active: true, lastFocusedWindow: true });
  return tab?.id ? tab : null;
}

/** Whether the active tab has a form Timon can fill: 'yes', 'no', or 'unknown' (no access to the tab yet, nothing is asked). */
export async function detectForm(c = chrome) {
  const tab = await activeTab(c).catch(() => null);
  if (!tab) return 'no';
  const kind = classifyTabUrl(tab.url);
  if (!kind.ok) return kind.reason === 'unknown' ? 'unknown' : 'no';
  try {
    const out = await run(c, tab.id, 'detect');
    return out && out.count >= 2 ? 'yes' : 'no';
  } catch {
    return 'unknown';
  }
}

/**
 * Resolves to { ok: true, tabId, origin, form } or { ok: false, reason } with a reason of attachFailed_*
 * ('forbidden', 'unknown', 'denied', 'failed') or 'noForm'.
 */
export async function extractForm(c = chrome) {
  const tab = await activeTab(c).catch(() => null);
  if (!tab) return { ok: false, reason: 'failed' };
  const kind = classifyTabUrl(tab.url);
  if (!kind.ok) return { ok: false, reason: kind.reason };
  let form;
  try {
    form = await run(c, tab.id, 'extract');
  } catch {
    const granted = await ensureOrigins([`${kind.origin}/*`], c);
    if (!granted) return { ok: false, reason: 'denied' };
    try { form = await run(c, tab.id, 'extract'); } catch { return { ok: false, reason: 'failed' }; }
  }
  if (!form) return { ok: false, reason: 'failed' };
  if (!classifyTabUrl(form.url).ok) return { ok: false, reason: 'forbidden' };
  if (!Array.isArray(form.fields) || form.fields.length < 2) return { ok: false, reason: 'noForm' };
  return { ok: true, tabId: tab.id, origin: kind.origin, form };
}

/** Whether the tab is still on the page the form was read from. */
async function stillThere(c, tabId, origin) {
  const tab = await c.tabs.get(tabId).catch(() => null);
  return Boolean(tab) && classifyTabUrl(tab.url).ok && classifyTabUrl(tab.url).origin === origin;
}

/** Puts values in the page: { applied, missing }, or null when the tab changed or cannot be reached. */
export async function applyValues(c, { tabId, origin }, items) {
  if (!(await stillThere(c, tabId, origin))) return null;
  return run(c, tabId, 'apply', items).catch(() => null);
}

/** Restores the original values of these fields (all when `ids` is null). */
export async function restoreValues(c, { tabId, origin }, ids) {
  if (!(await stillThere(c, tabId, origin))) return null;
  return run(c, tabId, 'restore', ids).catch(() => null);
}
