// Wires the lend to the browser: the tab group, the halo, the downloads guard, the notification, and the
// approval store. The panel owns one controller per open conversation; leaving the conversation ends it.
import { createLendState } from './presence.js';
import { createApprovals, siteOf } from './policy.js';
import { createExecutor } from './executor.js';
import { createCdp } from './cdp.js';
import { createJournal, planUndo, stillThere } from './journal.js';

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
 * `ui`: { ask(site, reason, { always }) -> 'once'|'always'|'deny', changed(ids), journal?(entry|null), activity?(command) }.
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
  // What the agent did, in memory only; it is emptied with `forget()` and when the panel closes.
  const journal = createJournal({ onChange: (entry) => ui.journal?.(entry) });
  const groups = new Map(); // tabId -> group id this controller created
  const background = new Set(); // lent tabs the agent works in away from the person's eyes
  const paused = new Set(); // lent tabs the person took back: the agent's commands are refused until resumed
  let lastAction = 0;

  const lend = createLendState({
    post: (body) => api.presence(body),
    onChange: (ids) => ui.changed(ids),
  });

  const executor = createExecutor({
    isLent: (id) => lend.has(id),
    getTab: (id) => chrome.tabs.get(id),
    approvals, cdp, journal,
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
  const forgetTab = (tabId) => { background.delete(tabId); paused.delete(tabId); };
  const onRemoved = (tabId) => { if (lend.has(tabId)) { lend.revoke(tabId); groups.delete(tabId); forgetTab(tabId); } };
  const onUpdated = (tabId, change, tab) => {
    if (!lend.has(tabId)) return;
    if (change.url || change.title) lend.update(tabId, { url: tab.url, title: tab.title });
  };
  // A download the agent's click started is asked about every time.
  const onDownload = async (item) => {
    // The report the person asks for is a download of this extension, not the agent's.
    if (item.url?.startsWith(`blob:chrome-extension://${chrome.runtime.id}/`)) return;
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
    async revoke(tabId) { forgetTab(tabId); await lend.revoke(tabId); await release(tabId); },
    /**
     * "Works in the background": the agent gets a copy of the person's page in a tab that is NOT the active one, so the
     * person keeps their own tab. -> the new tab, or null when it could not be opened.
     */
    async lendBackground(tab) {
      const copy = await chrome.tabs.create({ url: tab.url, active: false, windowId: tab.windowId, index: (tab.index ?? 0) + 1 }).catch(() => null);
      if (!copy?.id) return null;
      background.add(copy.id);
      await this.lend({ id: copy.id, url: tab.url, title: tab.title });
      return copy;
    },
    isBackground: (tabId) => background.has(tabId),
    isPaused: (tabId) => paused.has(tabId),
    /** "Take over": the tab comes to the front and the agent's commands are refused until `resume`. */
    async takeOver(tabId) {
      paused.add(tabId);
      const tab = await chrome.tabs.update(tabId, { active: true }).catch(() => null);
      if (tab?.windowId !== undefined) await chrome.windows.update(tab.windowId, { focused: true }).catch(() => {});
    },
    resume(tabId) { paused.delete(tabId); },
    /** One small frame of the tab for the live view; null when it cannot be captured. */
    frame: (tabId) => cdp.frame(tabId),
    journal: () => journal.entries(),
    /** The step "undo" would target, for the button: null | { entry, blocked } | { entry, undo }. */
    undoPlan: () => planUndo(journal.entries()),
    /**
     * Undoes the last step that changed something: goes back a page, or puts a typed field's value back.
     * -> { ok: true } | { ok: false, reason } (reason: nothing, a key of `undo_*`).
     */
    async undoLast() {
      const plan = planUndo(journal.entries());
      if (!plan) return { ok: false, reason: 'nothing' };
      const { entry } = plan;
      if (plan.blocked) return { ok: false, reason: plan.blocked, entry };
      if (!lend.has(entry.tab)) return { ok: false, reason: 'tab_gone', entry };
      const done = (kind) => { journal.markUndone(entry.id); journal.record({ tab: entry.tab, action: 'undo', ok: true, target: { of: entry.action }, urlBefore: entry.rawAfter, urlAfter: entry.rawBefore, undo: null }); return { ok: true, kind, entry }; };
      try {
        const tab = await chrome.tabs.get(entry.tab);
        if (plan.undo.kind === 'back') {
          // Only if the tab is still where the step left it: otherwise "back" would undo something else.
          if (!stillThere(entry, tab.url)) return { ok: false, reason: 'moved', entry };
          await chrome.tabs.goBack(entry.tab);
          return done('back');
        }
        if (!siteOf(tab.url) || !stillThere(entry, tab.url)) return { ok: false, reason: 'moved', entry };
        const res = await cdp.restoreField(entry.tab, plan.undo.key, plan.undo.value);
        return res?.found ? done('value') : { ok: false, reason: 'field_gone', entry };
      } catch {
        return { ok: false, reason: 'failed', entry };
      }
    },
    /** "Stop everything": takes every tab back. The journal stays, so the report can still be made. */
    async stopAll() { await Promise.all(lend.ids().map((id) => this.revoke(id))); },
    forget: () => journal.clear(),
    onCommand(command) {
      lastAction = Date.now();
      ui.activity?.(command);
      // The person took the tab back: the agent is told so, and nothing touches the page.
      if (paused.has(command.tab)) return api.result({ command_id: command.id, ok: false, error: 'paused', message: 'The person took this tab back and paused the agent.' }).catch(() => {});
      return executor.handle(command);
    },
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
