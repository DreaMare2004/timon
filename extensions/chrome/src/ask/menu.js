// The context menu, and the lasso behind its second item. A click on an item is the person's action: it grants
// activeTab for that page (so the overlay can be injected and the tab captured) and lets the panel open. The panel
// then picks the request up from session storage (store.js).
import { pendingFromMenu, cropPlan, IMAGE_MAX_BYTES } from './core.js';
import { savePending } from './store.js';
import { classifyTabUrl } from '../page.js';
import { drawLasso } from './lasso.js';

export const MENU_ASK = 'timon-ask';
export const MENU_ZONE = 'timon-capture-zone';
// Handled by the background script (task form, "keep this"); created here because removeAll above would otherwise erase it.
export const MENU_TASK = 'timon-create-task';
export const MENU_KEEP = 'timon-keep';
// The two that only open a view of the panel on the page (OPEN_VIEW_KEY); handled below.
export const MENU_ANNOTATE = 'timon-annotate';
export const MENU_WATCH = 'timon-watch';
const VIEW_OF = { [MENU_ANNOTATE]: 'annotate', [MENU_WATCH]: 'watch-form' };
const OPEN_VIEW_KEY = 'timon.openView';
const CONTEXTS = ['selection', 'link', 'image'];

export function createMenus(c = chrome) {
  c.contextMenus.removeAll(() => {
    c.contextMenus.create({ id: MENU_ASK, title: c.i18n.getMessage('menuAsk'), contexts: CONTEXTS });
    c.contextMenus.create({ id: MENU_ZONE, title: c.i18n.getMessage('menuCaptureZone'), contexts: ['page', ...CONTEXTS] });
    c.contextMenus.create({ id: MENU_TASK, title: c.i18n.getMessage('taskMenu'), contexts: ['page', 'selection'] });
    c.contextMenus.create({ id: MENU_KEEP, title: c.i18n.getMessage('keepMenu'), contexts: ['page', 'selection'] });
    c.contextMenus.create({ id: MENU_ANNOTATE, title: c.i18n.getMessage('menuAnnotate'), contexts: ['page'] });
    c.contextMenus.create({ id: MENU_WATCH, title: c.i18n.getMessage('menuWatch'), contexts: ['page'] });
  });
}

const toBase64 = (bytes) => {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
};

/** The zone of a full-viewport capture, as a PNG (a JPEG when the PNG would pass the daemon's ceiling). */
async function cropToImage(dataUrl, rect, viewport) {
  const blob = await (await fetch(dataUrl)).blob();
  const bitmap = await createImageBitmap(blob);
  const plan = cropPlan(rect, viewport, { width: bitmap.width, height: bitmap.height });
  if (!plan) return null;
  const canvas = new OffscreenCanvas(plan.outW, plan.outH);
  canvas.getContext('2d').drawImage(bitmap, plan.x, plan.y, plan.w, plan.h, 0, 0, plan.outW, plan.outH);
  let out = await canvas.convertToBlob({ type: 'image/png' });
  let media_type = 'image/png';
  if (out.size > IMAGE_MAX_BYTES * 0.7) {
    out = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.85 });
    media_type = 'image/jpeg';
  }
  return out.size > IMAGE_MAX_BYTES ? null : { media_type, data: toBase64(new Uint8Array(await out.arrayBuffer())) };
}

// The tabs where a lasso is being drawn: only their answer is taken.
const drawing = new Map();

async function openPanel(tabId, c) {
  try {
    await c.sidePanel.open({ tabId });
  } catch {
    // No click to open the panel from any more: the toolbar button tells the person the zone is waiting.
    c.action.setBadgeText({ text: '1' });
    c.action.setBadgeBackgroundColor({ color: '#1f6feb' });
  }
}

export function registerMenus(c = chrome) {
  c.runtime.onInstalled.addListener(() => createMenus(c));
  c.runtime.onStartup.addListener(() => createMenus(c));

  c.contextMenus.onClicked.addListener((info, tab) => {
    if (!tab?.id) return;
    if (info.menuItemId === MENU_ASK) {
      const pending = pendingFromMenu(info, tab);
      if (!pending) return;
      // Opened first, while the click still counts; the panel reads the request when it is up (or sees it arrive).
      const opened = openPanel(tab.id, c);
      savePending(pending, c).then(() => opened);
      return;
    }
    if (VIEW_OF[info.menuItemId]) {
      // Opened first, while the click still counts; the panel opens the view when it is up (or sees the request arrive).
      const opened = openPanel(tab.id, c);
      c.storage.session.set({ [OPEN_VIEW_KEY]: VIEW_OF[info.menuItemId] }).then(() => opened);
      return;
    }
    if (info.menuItemId === MENU_ZONE) {
      if (!classifyTabUrl(tab.url).ok) return;
      drawing.set(tab.id, { windowId: tab.windowId, pageUrl: tab.url, title: tab.title ?? '' });
      c.scripting.executeScript({ target: { tabId: tab.id }, func: drawLasso, args: [{ hint: c.i18n.getMessage('lassoHint') }] })
        .catch(() => drawing.delete(tab.id));
    }
  });

  c.runtime.onMessage.addListener((message, sender) => {
    if (message?.type !== 'lasso-result' || sender.id !== c.runtime.id || sender.tab?.id === undefined) return false;
    const session = drawing.get(sender.tab.id);
    drawing.delete(sender.tab.id);
    if (!session || !message.rect) return false;
    (async () => {
      try {
        const dataUrl = await c.tabs.captureVisibleTab(session.windowId, { format: 'png' });
        const image = await cropToImage(dataUrl, message.rect, message.viewport);
        if (!image) return;
        await savePending({ kind: 'zone', image, pageUrl: session.pageUrl, title: session.title, at: Date.now() }, c);
        await openPanel(sender.tab.id, c);
      } catch { /* the capture was refused (page closed, no access): nothing to show */ }
    })();
    return false;
  });
}
