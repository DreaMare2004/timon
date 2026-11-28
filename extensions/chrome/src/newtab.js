// Entry point of the Timon tab. The first paint comes from the cache kept by the previous tab (one storage read, no
// network), then the daemon is read and the page repainted; it is read again while the tab is in view.
import { CONNECTION_KEY } from './config.js';
import * as api from './api.js';
import { t } from './i18n.js';
import { state, releaseMascots, OPEN_THREAD_KEY, OPEN_CONTROL_KEY } from './views/state.js';
import { liveAvatar } from './views/frame.js';
import { el } from './views/dom.js';
import { createNewTab } from './views/newtab.js';
import { startAppearance } from './appearance.js';
import { CACHE_KEY, cacheEntry, fetchModel, readCache } from './newtab/model.js';

const REFRESH_MS = 15_000;
const app = document.getElementById('app');
document.documentElement.lang = chrome.i18n.getUILanguage();

// The panel opens on the conversation (or the control room) the person picked here.
async function openPanel() {
  const win = await chrome.windows.getCurrent();
  await chrome.sidePanel.open({ windowId: win.id });
}
const toPanel = async (key, value) => {
  await chrome.storage.session.set({ [key]: value });
  await openPanel().catch(() => {});
};

const look = startAppearance(() => (state.conn ? api.getScheme(state.conn) : null));
document.addEventListener('visibilitychange', () => { if (!document.hidden) look.then((l) => l.refresh()); });

async function start() {
  await look;
  const stored = await chrome.storage.local.get([CONNECTION_KEY, CACHE_KEY]);
  const conn = stored[CONNECTION_KEY]?.token && stored[CONNECTION_KEY]?.baseUrl ? stored[CONNECTION_KEY] : null;
  if (!conn) {
    app.replaceChildren(el('div', { class: 'nt nt-center' }, el('img', { class: 'logo', src: '../icons/icon48.png', alt: '' }), el('h1', { class: 'nt-greeting' }, t('ntNotPaired')), el('p', { class: 'nt-summary' }, t('ntNotPairedHelp')),
      el('button', { type: 'button', class: 'btn primary', onclick: () => openPanel().catch(() => {}) }, t('ntOpenPanel'))));
    // Pairing finished in the panel: this tab comes alive without a reload.
    chrome.storage.onChanged.addListener((changes, area) => { if (area === 'local' && changes[CONNECTION_KEY]?.newValue) start(); });
    return;
  }
  state.conn = conn;
  look.then((l) => l.refresh());
  const view = createNewTab({
    t, locale: chrome.i18n.getUILanguage(), now: Date.now, hour: () => new Date().getHours(),
    avatarOf: (agent, size, s) => liveAvatar(agent, size, { live: true, state: s }).node,
    releaseAvatars: releaseMascots,
    onAsk: (agent, text) => api.sendMessage(conn, { agent, text }),
    onOpenConversation: (agent, id) => toPanel(OPEN_THREAD_KEY, { agent: agent.name, ...(id ? { id } : {}) }),
    onOpenControl: () => toPanel(OPEN_CONTROL_KEY, true),
    onOpenApp: () => chrome.tabs.create({ url: conn.baseUrl }),
  });
  app.replaceChildren(view.node);

  const cached = readCache(stored[CACHE_KEY], conn);
  if (cached) view.update(cached);
  view.focusAsk();

  let shown = cached;
  async function refresh() {
    try {
      const model = await fetchModel(api, conn);
      shown = model;
      view.update(model);
      chrome.storage.local.set({ [CACHE_KEY]: cacheEntry(conn, model) }).catch(() => {});
    } catch (err) {
      if (err?.kind === 'unauthorized') return view.showBanner(t('sessionExpired'), 'nt-error');
      // Nothing to show yet and nobody answers: say so; with a cache, the page stays and only warns.
      if (shown) view.update(shown, { offline: true });
      else view.showBanner(t('daemonUnreachable'), 'nt-error');
    }
  }
  await refresh();
  const timer = setInterval(() => { if (!document.hidden) refresh(); }, REFRESH_MS);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  window.addEventListener('pagehide', () => clearInterval(timer));
}

start();
