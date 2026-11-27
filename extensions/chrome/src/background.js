import { parseExternalPairing, canReplaceConnection } from './pairing.js';
import { pendingClipOf, PENDING_KEY } from './clips.js';
import { saveConnection, clearConnection, loadConnection } from './config.js';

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
      if (await chrome.offscreen.hasDocument()) await chrome.offscreen.closeDocument();
      sendResponse({ ok: true });
    });
    return true;
  }
  if (message?.type === 'daemon-status') {
    chrome.storage.session.set({ 'timon.daemonStatus': message.status });
  }
  return false;
});

// "Keep this" in the page's context menu: the panel opens on the form, with the page and what was selected.
const KEEP_MENU = 'timon-keep';
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: KEEP_MENU, title: chrome.i18n.getMessage('keepMenu'), contexts: ['page', 'selection'] }, () => void chrome.runtime.lastError);
});
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== KEEP_MENU || !tab?.id) return;
  // Open first: the panel may only be opened while the click still counts as the person's gesture.
  chrome.sidePanel.open({ tabId: tab.id }).catch(() => {});
  const pending = pendingClipOf(info, tab);
  if (pending) chrome.storage.session.set({ [PENDING_KEY]: pending }).catch(() => {});
});
