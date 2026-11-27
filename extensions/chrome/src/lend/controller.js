// Wires the lend to the browser: the tab group, the halo, the downloads guard, the notification, and the
// approval store. The panel owns one controller per open conversation; leaving the conversation ends it.
import { createLendState } from './presence.js';
import { createApprovals, siteOf } from './policy.js';
import { createExecutor } from './executor.js';
import { createCdp } from './cdp.js';

const SITES_KEY = 'timon.siteDecisions';
/** A download that starts this soon after an agent action is the agent's. */
export const DOWNLOAD_WINDOW_MS = 30_000;

const siteStore = {
  async get(site) { return ((await chrome.storage.local.get(SITES_KEY))[SITES_KEY] ?? {})[site]; },
  async set(site, decision) {
    const all = (await chrome.storage.local.get(SITES_KEY))[SITES_KEY] ?? {};
    all[site] = decision;
    await chrome.storage.local.set({ [SITES_KEY]: all });
  },
};

/**
 * `ui`: { ask(site, reason, { always }) -> 'once'|'always'|'deny', changed(ids) }.
 * `api`: { presence(body), result(body) } bound to the paired daemon.
 * `mascot` (optional): the agent's small mascot as data, drawn in the halo of the lent tab near where it acts.
 */
export function createLendController({ agent, api, ui, mascot }) {
  const cdp = createCdp();
  const approvals = createApprovals({
    store: siteStore,
    ask: (site, reason, opts) => {
      // The panel may be hidden while an agent works in another tab: a notification brings the person back.
      if (document.visibilityState === 'hidden') {
        chrome.notifications.create(`timon-approval-${Date.now()}`, {
          type: 'basic', iconUrl: chrome.runtime.getURL('icons/icon128.png'),
          title: chrome.i18n.getMessage('approvalTitle', [agent]), message: new URL(site).host,
        }).catch?.(() => {});
      }
      return ui.ask(site, reason, opts);
    },
  });
  const groups = new Map(); // tabId -> group id this controller created
  let lastAction = 0;

  const lend = createLendState({
    post: (body) => api.presence(body),
    onChange: (ids) => ui.changed(ids),
  });

  const executor = createExecutor({
    isLent: (id) => lend.has(id),
    getTab: (id) => chrome.tabs.get(id),
    approvals, cdp,
    label: () => chrome.i18n.getMessage('haloLabel', [agent]),
    mascot: () => mascot,
    post: (body) => api.result(body),
    closeTab: async (id) => { await chrome.tabs.remove(id); },
  });

  async function group(tabId) {
    try {
      const groupId = await chrome.tabs.group({ tabIds: [tabId] });
      await chrome.tabGroups.update(groupId, { title: `Timon · ${agent}`, color: 'purple' });
      groups.set(tabId, groupId);
    } catch { /* grouping is cosmetic: the lend does not depend on it */ }
  }

  async function release(tabId) {
    await cdp.clearHalo(tabId);
    await cdp.detach(tabId);
    if (groups.delete(tabId)) await chrome.tabs.ungroup(tabId).catch(() => {});
  }

  // The tab closed or left for a page we cannot drive: the lend ends at once, not at the next heartbeat.
  const onRemoved = (tabId) => { if (lend.has(tabId)) { lend.revoke(tabId); groups.delete(tabId); } };
  const onUpdated = (tabId, change, tab) => {
    if (!lend.has(tabId)) return;
    if (change.url || change.title) lend.update(tabId, { url: tab.url, title: tab.title });
  };
  // A download the agent's click started is asked about every time.
  const onDownload = async (item) => {
    if (Date.now() - lastAction > DOWNLOAD_WINDOW_MS || !lend.ids().length) return;
    await chrome.downloads.pause(item.id).catch(() => {});
    const ok = await approvals.check(siteOf(item.finalUrl || item.url) ?? 'about:blank', { mustAsk: true, reason: 'download' });
    if (ok) await chrome.downloads.resume(item.id).catch(() => {});
    else await chrome.downloads.cancel(item.id).catch(() => {});
  };
  chrome.tabs.onRemoved.addListener(onRemoved);
  chrome.tabs.onUpdated.addListener(onUpdated);
  chrome.downloads.onCreated.addListener(onDownload);

  return {
    setMission: (id) => lend.setMission(id),
    ids: () => lend.ids(),
    info: (id) => lend.info(id),
    async lend(tab) {
      lend.lend(tab.id, { url: tab.url, title: tab.title });
      await group(tab.id);
      await cdp.showHalo(tab.id, chrome.i18n.getMessage('haloLabel', [agent]), mascot).catch(() => {});
    },
    async revoke(tabId) { await lend.revoke(tabId); await release(tabId); },
    onCommand(command) { lastAction = Date.now(); return executor.handle(command); },
    /** The turn ended: "once" answers stop counting. */
    endTurn: () => approvals.endTurn(),
    async end() {
      chrome.tabs.onRemoved.removeListener(onRemoved);
      chrome.tabs.onUpdated.removeListener(onUpdated);
      chrome.downloads.onCreated.removeListener(onDownload);
      const ids = lend.ids();
      await lend.endAll();
      await Promise.all(ids.map(release));
    },
  };
}
