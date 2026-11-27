// Entry point of the side panel: registers the views, then opens the right one. Each view lives in views/.
import { loadConnection, CONNECTION_KEY } from './config.js';
import * as api from './api.js';
import { register, go } from './views/router.js';
import { state, endLend, LAST_KEY, PENDING_KEY, OPEN_CONTROL_KEY } from './views/state.js';
import { renderFailure, setPending } from './views/frame.js';
import { renderSetup } from './views/pairing.js';
import { renderHome } from './views/home.js';
import { renderThread } from './views/thread.js';
import { renderControl } from './views/control.js';

register('pairing', renderSetup);
register('home', renderHome);
register('thread', renderThread);
register('control', renderControl);

window.addEventListener('pagehide', endLend);
// The service worker knows when the panel is open: it sends no notification to someone who is looking.
chrome.runtime.connect({ name: 'panel' });

async function start() {
  state.conn = await loadConnection();
  const conn = state.conn;
  if (!conn) return go('pairing');
  chrome.runtime.sendMessage({ type: 'ensure-offscreen' }).catch(() => {});
  const wanted = await chrome.storage.session.get([OPEN_CONTROL_KEY, PENDING_KEY]).catch(() => ({}));
  setPending(wanted[PENDING_KEY]?.count ?? 0);
  // A notification was clicked: the card it announced is in the control room.
  if (wanted[OPEN_CONTROL_KEY]) {
    chrome.storage.session.remove(OPEN_CONTROL_KEY).catch(() => {});
    return go('control');
  }
  // Back to the conversation that was open when the panel closed.
  const last = (await chrome.storage.session.get(LAST_KEY).catch(() => ({})))[LAST_KEY];
  if (last?.agent && last?.id) {
    try {
      const agents = (await api.listAgents(conn)).flatMap((p) => p.agents ?? []);
      const agent = agents.find((a) => a.name === last.agent);
      if (agent) {
        const known = (await api.listConversations(conn, agent.name, 30).catch(() => [])).find((c) => c.id === last.id);
        return go('thread', agent, agents, known ?? { id: last.id });
      }
    } catch (err) {
      if (err?.kind === 'unauthorized') return renderFailure(err);
    }
  }
  go('home');
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'session') return;
  if (changes[PENDING_KEY]) setPending(changes[PENDING_KEY].newValue?.count ?? 0);
  if (changes[OPEN_CONTROL_KEY]?.newValue && state.conn) {
    chrome.storage.session.remove(OPEN_CONTROL_KEY).catch(() => {});
    go('control');
  }
});

// A pairing received from the web app while the panel is open.
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes[CONNECTION_KEY]?.newValue && !state.conn) start();
});

start();
