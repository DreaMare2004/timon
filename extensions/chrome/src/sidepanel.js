// Entry point of the side panel: registers the views, then opens the right one. Each view lives in views/.
import { loadConnection, CONNECTION_KEY } from './config.js';
import * as api from './api.js';
import { register, go } from './views/router.js';
import { state, endLend, LAST_KEY } from './views/state.js';
import { renderFailure } from './views/frame.js';
import { renderSetup } from './views/pairing.js';
import { renderHome } from './views/home.js';
import { renderThread } from './views/thread.js';
import { renderSettings } from './views/settings.js';
import { renderAskSettings } from './views/ask-settings.js';
import { renderWatches } from './views/watch.js';
import { renderTeach, renderReplay } from './views/teach.js';
import { openPending } from './views/ask.js';
import { loadPending, PENDING_KEY } from './ask/store.js';

register('pairing', renderSetup);
register('home', renderHome);
register('thread', renderThread);
register('settings', renderSettings);
register('ask-settings', renderAskSettings);
register('watches', renderWatches);
register('teach', renderTeach);
register('replay', renderReplay);

window.addEventListener('pagehide', endLend);

async function start() {
  state.conn = await loadConnection();
  const conn = state.conn;
  if (!conn) return go('pairing');
  chrome.runtime.sendMessage({ type: 'ensure-offscreen' }).catch(() => {});
  // A question the person just asked from the context menu, the bubble or the lasso comes first.
  const pending = await loadPending();
  if (pending) return openPending(pending);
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

// A request that arrives while the panel is open (a second menu click, a captured zone).
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'session' && changes[PENDING_KEY]?.newValue && state.conn) openPending(changes[PENDING_KEY].newValue);
});

// A pairing received from the web app while the panel is open.
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes[CONNECTION_KEY]?.newValue && !state.conn) start();
});

start();
