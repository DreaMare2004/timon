import { parseExternalPairing, canReplaceConnection } from './pairing.js';
import { saveConnection, clearConnection, loadConnection } from './config.js';
import * as api from './api.js';
import { t } from './i18n.js';
import { runWatchTick } from './watch/runner.js';
import { registerAsk } from './ask/index.js';
import { CACHE_KEY as NEWTAB_CACHE_KEY } from './newtab/model.js';
import { registerNewTab } from './newtab/takeover.js';

registerAsk();
registerNewTab();
import { badgeText, newCards, notificationOf } from './control.js';

// Clicking the toolbar icon opens the side panel.
chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
});
chrome.runtime.onStartup.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
});

// Pairing from the Timon web app. Origin is checked in parseExternalPairing.
chrome.runtime.onMessageExternal.addListener((message, sender, sendResponse) => {
  const pairing = parseExternalPairing(message, sender);
  if (!pairing) {
    sendResponse({ ok: false });
    return false;
  }
  // A page may refresh the token of the daemon we already trust, but never repoint
  // an existing pairing to another origin: the user must disconnect first.
  loadConnection()
    .then(async (existing) => {
      if (!canReplaceConnection(existing, pairing)) return sendResponse({ ok: false });
      await saveConnection(pairing);
      await ensureOffscreen();
      sendResponse({ ok: true });
    })
    .catch(() => sendResponse({ ok: false }));
  return true;
});

// The offscreen document keeps a link to the daemon while the panel is closed.
async function ensureOffscreen() {
  if (await chrome.offscreen.hasDocument()) return;
  await chrome.offscreen.createDocument({
    url: 'src/offscreen.html',
    reasons: ['WORKERS'],
    justification: 'Keeps the connection to the local Timon daemon while the side panel is closed.',
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id) return false;
  if (message?.type === 'ensure-offscreen') {
    ensureOffscreen().then(() => sendResponse({ ok: true }));
    return true;
  }
  if (message?.type === 'get-connection') {
    loadConnection().then((connection) => sendResponse({ connection })).catch(() => sendResponse({ connection: null }));
    return true;
  }
  if (message?.type === 'sign-out') {
    clearConnection().then(async () => {
      chrome.action.setBadgeText({ text: '' }).catch(() => {});
      chrome.storage.session.remove(CARDS_KEY).catch(() => {});
      chrome.storage.local.remove(NEWTAB_CACHE_KEY).catch(() => {});
      if (await chrome.offscreen.hasDocument()) await chrome.offscreen.closeDocument();
      sendResponse({ ok: true });
    });
    return true;
  }
  // Every tick of the offscreen document: the alerts of the page watches, and the ones only this Chrome can read.
  if (message?.type === 'watch-tick') {
    loadConnection().then((conn) => conn && runWatchTick({ conn, api, translate: t })).catch(() => {});
    return false;
  }
  if (message?.type === 'daemon-status') {
    chrome.storage.session.set({ 'timon.daemonStatus': message.status });
  }
  return false;
});

// ── Control room: badge and notifications ───────────────────────────────────
// The offscreen document reads the cards waiting for the person; here they become the badge and, while the
// panel is closed, a notification for each new one.
const CARDS_KEY = 'timon.pending';
const OPEN_CONTROL_KEY = 'timon.openControl';
const panels = new Set();
chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== 'panel' || port.sender?.id !== chrome.runtime.id) return;
  panels.add(port);
  port.onDisconnect.addListener(() => panels.delete(port));
});

async function onPendingCards(cards) {
  const stored = (await chrome.storage.session.get(CARDS_KEY))[CARDS_KEY];
  const fresh = stored ? newCards(stored.ids, cards) : [];
  await chrome.storage.session.set({ [CARDS_KEY]: { ids: cards.map((c) => c.id), count: cards.length } });
  chrome.action.setBadgeText({ text: badgeText(cards.length) }).catch(() => {});
  if (cards.length) chrome.action.setBadgeBackgroundColor({ color: '#d4572e' }).catch(() => {});
  // The panel being open is the person looking at it: no notification then.
  if (panels.size) return;
  for (const card of fresh) {
    const { title, message } = notificationOf(card, (key, ...subs) => chrome.i18n.getMessage(key, subs) || key);
    chrome.notifications.create(`card:${card.id}`, { type: 'basic', iconUrl: chrome.runtime.getURL('icons/icon128.png'), title, message, priority: 2 });
  }
}

chrome.notifications.onClicked.addListener(async (id) => {
  chrome.notifications.clear(id);
  if (!id.startsWith('card:')) return;
  // The panel opens on the control room; when Chrome refuses to open it from here, the next click on the icon does.
  await chrome.storage.session.set({ [OPEN_CONTROL_KEY]: true });
  const win = await chrome.windows.getLastFocused().catch(() => null);
  if (win?.id !== undefined) chrome.sidePanel.open({ windowId: win.id }).catch(() => {});
});

chrome.runtime.onMessage.addListener((message, sender) => {
  if (sender.id !== chrome.runtime.id || message?.type !== 'pending-cards' || !Array.isArray(message.cards)) return false;
  onPendingCards(message.cards).catch(() => {});
  return false;
});
