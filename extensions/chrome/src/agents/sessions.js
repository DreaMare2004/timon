// One window per agent, one tab group "Timon · <agent>" in it, and only those tabs are ever visible to that agent.
// The state lives in chrome.storage.session (it dies with the browser, like the windows), under one key.
// Adapted from "Timon in Chrome" (MIT, Florent BL).
import { siteOf } from './lib.js';

export const SESSIONS_KEY = 'timon.agents.sessions';
export const GROUP_COLOR = 'cyan';
const WINDOW = { width: 1280, height: 900 };

export class SessionError extends Error {}

export function createSessions({ chromeApi = chrome } = {}) {
  const { tabs, windows, tabGroups, storage } = chromeApi;
  const read = async () => (await storage.session.get(SESSIONS_KEY))[SESSIONS_KEY] ?? {};
  const write = (all) => storage.session.set({ [SESSIONS_KEY]: all });

  /** The tabs of an agent that are still open; the state is pruned of the ones that are gone. */
  async function live(agent) {
    const all = await read();
    const entry = all[agent] ?? { tabs: [] };
    const open = [];
    for (const id of entry.tabs) { try { open.push(await tabs.get(id)); } catch { /* closed by the person or the agent */ } }
    if (open.length !== entry.tabs.length) {
      entry.tabs = open.map((t) => t.id);
      all[agent] = entry;
      await write(all);
    }
    return { entry, tabs: open };
  }

  /** The tab an agent means: the one it named, else its current one, else the most recent. Never another agent's. */
  async function resolve(agent, tabId) {
    const { entry, tabs: open } = await live(agent);
    const id = tabId ?? (open.some((t) => t.id === entry.current) ? entry.current : open.at(-1)?.id);
    if (id === undefined || id === null) throw new SessionError('No tab yet: call tabs_create, or navigate with a url, first.');
    const tab = open.find((t) => t.id === Number(id));
    if (!tab) throw new SessionError(`Tab ${id} is closed or does not belong to ${agent}. See tabs_context.`);
    if (entry.current !== tab.id) { const all = await read(); all[agent] = { ...entry, current: tab.id }; await write(all); }
    return tab;
  }

  async function create(agent, url) {
    const all = await read();
    const entry = all[agent] ?? { tabs: [], since: Date.now() };
    let tab;
    try { if (entry.windowId) tab = await tabs.create({ windowId: entry.windowId, url, active: true }); } catch { /* the window was closed */ }
    if (!tab) {
      // Unfocused on purpose: an agent opening a window must not steal the person's typing.
      const win = await windows.create({ url, focused: false, ...WINDOW });
      entry.windowId = win.id; entry.groupId = undefined; entry.since = Date.now(); tab = win.tabs[0];
    }
    try {
      entry.groupId = await tabs.group({ tabIds: [tab.id], ...(entry.groupId ? { groupId: entry.groupId } : { createProperties: { windowId: entry.windowId } }) });
    } catch {
      entry.groupId = await tabs.group({ tabIds: [tab.id], createProperties: { windowId: entry.windowId } });
    }
    await tabGroups.update(entry.groupId, { title: `Timon · ${agent}`, color: GROUP_COLOR });
    entry.tabs = [...entry.tabs, tab.id];
    entry.current = tab.id;
    all[agent] = entry;
    await write(all);
    return tab;
  }

  /** Ends an agent's work: its window and its state go. Safe to call for an agent that has none. */
  async function stop(agent) {
    const all = await read();
    const entry = all[agent];
    if (!entry) return false;
    delete all[agent];
    await write(all);
    if (entry.windowId !== undefined) await windows.remove(entry.windowId).catch(() => {});
    return true;
  }

  /** What the person sees and the daemon is told: who works where, on which site. */
  async function describe() {
    const all = await read();
    const rows = [];
    for (const agent of Object.keys(all)) {
      const { entry, tabs: open } = await live(agent);
      if (!open.length) continue;
      const current = open.find((t) => t.id === entry.current) ?? open.at(-1);
      let site = null;
      try { site = current?.url ? siteOf(current.url) : null; } catch { /* a page that is not a site */ }
      rows.push({ agent, windowId: entry.windowId ?? null, site, title: current?.title || null, tabs: open.length, since: entry.since ?? Date.now() });
    }
    return rows;
  }

  /** A closed tab leaves its agent's state; a closed window ends it. */
  async function forgetTab(tabId) {
    const all = await read();
    let changed = false;
    for (const entry of Object.values(all)) {
      if (entry.tabs.includes(tabId)) { entry.tabs = entry.tabs.filter((id) => id !== tabId); changed = true; }
    }
    if (changed) await write(all);
  }

  /** Every agent's state: the panel reads it, the control room lists it. */
  const all = read;

  return { live, resolve, create, stop, describe, forgetTab, all };
}
