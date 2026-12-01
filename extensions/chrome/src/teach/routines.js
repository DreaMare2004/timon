// The routines of the taught journeys, from the extension's side. The daemon's schedule fires a notification; this brings
// the person to the journey: a Chrome notification, and on click the tab opens at its start with the panel asking for the lend.
// The routine never acts by itself: replaying needs a tab the person lends.
import { savePending } from '../ask/store.js';

const SEEN_KEY = 'timon.routineSeen';
export const NOTIFICATION_PREFIX = 'timon-replay-';

/** Routines whose schedule fired since the last time we looked (the first sight of a routine only records where it stands). */
export function dueRoutines(skills, seen) {
  const next = { ...seen };
  const due = [];
  for (const s of skills) {
    const r = s.routine;
    if (!r || !r.enabled || typeof r.last_run_at !== 'number') continue;
    if (!(s.id in seen)) { next[s.id] = r.last_run_at; continue; }
    if (r.last_run_at > seen[s.id]) { next[s.id] = r.last_run_at; due.push({ ...s, firedAt: r.last_run_at }); }
  }
  return { due, seen: next };
}

/** One pass, on the same tick as the page watches. Never throws. */
export async function runRoutineTick({ conn, api, browser = chrome, translate }) {
  try {
    const skills = await api.listTaughtSkills(conn);
    const stored = (await browser.storage.local.get(SEEN_KEY))[SEEN_KEY] ?? {};
    const { due, seen } = dueRoutines(skills, stored);
    for (const s of due) {
      const agent = s.agents?.[0];
      if (!agent) continue;
      await browser.storage.local.set({ [`${NOTIFICATION_PREFIX}${s.id}`]: { skill: s.id, title: s.title, agent, url: s.start_url } });
      await browser.notifications.create(`${NOTIFICATION_PREFIX}${s.id}-${s.firedAt}`, {
        type: 'basic', iconUrl: browser.runtime.getURL('icons/icon128.png'), priority: 1,
        title: translate('routineNotifTitle', s.title), message: translate('routineNotifMessage', agent),
      });
    }
    await browser.storage.local.set({ [SEEN_KEY]: seen });
  } catch {
    // The daemon is away, or this account may not list skills: the next tick tries again.
  }
}

/** The skill a clicked notification names, or null. */
export const skillOfNotification = (id) => (id.startsWith(NOTIFICATION_PREFIX) ? id.slice(NOTIFICATION_PREFIX.length).replace(/-\d+$/, '') : null);

/**
 * A click on the notification: the journey's first page opens in a tab and the panel asks the person to lend it. Opening the
 * panel needs this very click; when Chrome refuses, a badge says something is waiting and the panel shows it when it opens.
 */
export function registerRoutineClicks(browser = chrome) {
  browser.notifications.onClicked.addListener(async (id) => {
    const skill = skillOfNotification(id);
    if (!skill) return;
    const key = `${NOTIFICATION_PREFIX}${skill}`;
    const info = (await browser.storage.local.get(key))[key];
    browser.notifications.clear(id).catch?.(() => {});
    if (!info?.agent || !info.url) return;
    const tab = await browser.tabs.create({ url: info.url, active: true });
    await savePending({ kind: 'replay', skill: info.skill, title: info.title, agent: info.agent, url: info.url, tabId: tab.id, at: Date.now() }, browser);
    await browser.sidePanel.open({ tabId: tab.id }).catch(() => browser.action.setBadgeText({ text: '1' }));
  });
}
