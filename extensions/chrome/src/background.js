import { parseExternalPairing, canReplaceConnection } from './pairing.js';
import { saveConnection, clearConnection, loadConnection } from './config.js';
import { buildTaskPage, base64OfDataUrl, classifyTabUrl } from './page.js';
import { PENDING_KEY } from './task-form.js';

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

// Right-click, "Create a Timon task": what was read on that click goes to the side panel, which shows the form.
const TASK_MENU = 'timon-create-task';
// A picture past this size would crowd the session storage: the task is made without it.
const SHOT_MAX_CHARS = 4_000_000;

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: TASK_MENU, title: chrome.i18n.getMessage('taskMenu'), contexts: ['page', 'selection'] }, () => void chrome.runtime.lastError);
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== TASK_MENU || !tab?.id) return;
  // Opening the panel needs the user gesture this click is: first, before anything is awaited.
  const opened = chrome.sidePanel.open({ tabId: tab.id }).catch(() => {});
  const url = info.pageUrl ?? tab.url;
  if (!classifyTabUrl(url).ok) { await opened; return; }
  let screenshot = null;
  try {
    // The click grants activeTab for this tab: the picture can be taken now, not later from the panel.
    screenshot = base64OfDataUrl(await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' }));
    if (screenshot && screenshot.length > SHOT_MAX_CHARS) screenshot = null;
  } catch { /* a tab that cannot be captured: no picture */ }
  const page = buildTaskPage({ url, title: tab.title, selection: info.selectionText ?? '' });
  await chrome.storage.session.set({ [PENDING_KEY]: { page, screenshot } });
  await opened;
});
