// What the ask feature keeps: the request waiting for the panel, the recent agents, the bubble's settings and sites.
import { pushRecent } from './core.js';

export const PENDING_KEY = 'timon.pendingAsk';
const RECENT_KEY = 'timon.recentAgents';
const SETTINGS_KEY = 'timon.bubbleSettings';
const SITES_KEY = 'timon.bubbleSites';

// A request waiting for the panel is a question the person has just asked: after this long it is stale.
const PENDING_TTL_MS = 10 * 60 * 1000;

export async function savePending(pending, c = chrome) {
  await c.storage.session.set({ [PENDING_KEY]: pending });
}

export async function loadPending(c = chrome, now = Date.now()) {
  const pending = (await c.storage.session.get(PENDING_KEY).catch(() => ({})))[PENDING_KEY];
  if (!pending || typeof pending !== 'object') return null;
  if (typeof pending.at === 'number' && now - pending.at > PENDING_TTL_MS) return null;
  return pending;
}

export const clearPending = (c = chrome) => c.storage.session.remove(PENDING_KEY).catch(() => {});

export async function loadRecents(c = chrome) {
  const list = (await c.storage.local.get(RECENT_KEY))[RECENT_KEY];
  return Array.isArray(list) ? list.filter((n) => typeof n === 'string') : [];
}

export async function rememberAgent(name, c = chrome) {
  await c.storage.local.set({ [RECENT_KEY]: pushRecent(await loadRecents(c), name) });
}

/** The bubble's own settings. Off in text fields until the person says otherwise. */
export async function loadBubbleSettings(c = chrome) {
  const stored = (await c.storage.local.get(SETTINGS_KEY))[SETTINGS_KEY];
  return { inputs: stored?.inputs === true };
}

export async function saveBubbleSettings(settings, c = chrome) {
  await c.storage.local.set({ [SETTINGS_KEY]: { inputs: settings.inputs === true } });
}

/** The origins where the person turned the bubble on. */
export async function loadBubbleSites(c = chrome) {
  const list = (await c.storage.local.get(SITES_KEY))[SITES_KEY];
  return Array.isArray(list) ? list.filter((o) => typeof o === 'string') : [];
}

export const saveBubbleSites = (sites, c = chrome) => c.storage.local.set({ [SITES_KEY]: sites });
