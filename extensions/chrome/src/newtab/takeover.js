// Timon in place of Chrome's new tab page, only when the person asked for it. No `chrome_url_overrides`: that manifest
// key cannot be switched off, so the extension would own the new tab for everyone from the first day. A listener on
// created tabs can be on or off at any moment, costs nothing while off, and needs no permission beyond `tabs`.
import { ENABLED_KEY, isNewTabPage } from './model.js';

export const NEWTAB_PAGE = 'src/newtab.html';

/** Registers the listener (call it at the top level of the service worker, as Chrome requires for events). */
export function registerNewTab(c = chrome) {
  c.tabs.onCreated.addListener(async (tab) => {
    if (tab.id === undefined || !isNewTabPage(tab)) return;
    try {
      if ((await c.storage.local.get(ENABLED_KEY))[ENABLED_KEY] !== true) return;
      await c.tabs.update(tab.id, { url: c.runtime.getURL(NEWTAB_PAGE) });
    } catch { /* the tab closed meanwhile: nothing to take over */ }
  });
}
