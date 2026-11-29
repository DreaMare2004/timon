// The selection bubble is a content script, and the extension declares none: it is registered per site, at the
// person's request, after Chrome has asked them for that one site (optional_host_permissions). Turning it off
// unregisters the script and gives the permission back.
import { classifyTabUrl } from '../page.js';
import { loadBubbleSites, saveBubbleSites } from './store.js';
import { ensureOrigins } from '../all-sites.js';

export const BUBBLE_SCRIPTS = ['src/selection/logic.js', 'src/selection/content.js'];
const scriptId = (origin) => `timon-bubble:${origin}`;
const pattern = (origin) => `${origin}/*`;

/**
 * The site of a tab address when the bubble can live there (http(s) only), else null. A site is scheme + host: Chrome's
 * match patterns carry no port (`http://localhost/*` covers every port), so neither does the bubble's choice.
 */
export function bubbleOrigin(url) {
  if (!classifyTabUrl(url).ok) return null;
  const { protocol, hostname } = new URL(url);
  return `${protocol}//${hostname}`;
}

/** Resolves to { ok: true } or { ok: false, reason: 'forbidden' | 'denied' | 'failed' }. Must run on a click (the permission prompt). */
export async function enableSite(origin, c = chrome) {
  if (!bubbleOrigin(origin)) return { ok: false, reason: 'forbidden' };
  const granted = await ensureOrigins([pattern(origin)], c);
  if (!granted) return { ok: false, reason: 'denied' };
  const script = { id: scriptId(origin), matches: [pattern(origin)], js: BUBBLE_SCRIPTS, runAt: 'document_idle', allFrames: false, persistAcrossSessions: true };
  try {
    await c.scripting.registerContentScripts([script]);
  } catch {
    // Already registered (a second click, a restored profile): the new definition replaces it.
    await c.scripting.updateContentScripts([script]).catch(() => {});
  }
  const sites = await loadBubbleSites(c);
  if (!sites.includes(origin)) await saveBubbleSites([...sites, origin], c);
  // The tabs already open on this site get the bubble now; the registration only covers the next loads.
  for (const tab of await c.tabs.query({ url: pattern(origin) }).catch(() => [])) {
    if (tab.id !== undefined) await c.scripting.executeScript({ target: { tabId: tab.id }, files: BUBBLE_SCRIPTS }).catch(() => {});
  }
  return { ok: true };
}

export async function disableSite(origin, c = chrome) {
  await c.scripting.unregisterContentScripts({ ids: [scriptId(origin)] }).catch(() => {});
  await c.permissions.remove({ origins: [pattern(origin)] }).catch(() => {});
  await saveBubbleSites((await loadBubbleSites(c)).filter((o) => o !== origin), c);
}
