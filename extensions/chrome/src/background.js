import { parseExternalPairing } from './pairing.js';
import { saveConnection, clearConnection } from './config.js';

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
  saveConnection(pairing).then(() => ensureOffscreen()).then(() => sendResponse({ ok: true }));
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
