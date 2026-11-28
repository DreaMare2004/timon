// Entry point of the side panel: registers the views, then opens the right one. Each view lives in views/.
import { loadConnection, CONNECTION_KEY } from './config.js';
import * as api from './api.js';
import { register, go } from './views/router.js';
import { state, endLend, rememberProjects, LAST_KEY, CARDS_KEY, OPEN_CONTROL_KEY, OPEN_THREAD_KEY } from './views/state.js';
import { renderFailure, setPending } from './views/frame.js';
import { renderSetup } from './views/pairing.js';
import { renderHome, openAgent } from './views/home.js';
import { renderThread } from './views/thread.js';
import { renderSettings } from './views/settings.js';
import { renderAskSettings } from './views/ask-settings.js';
import { renderWatches } from './views/watch.js';
import { renderTeach, renderReplay } from './views/teach.js';
import { openPending } from './views/ask.js';
import { loadPending, PENDING_KEY } from './ask/store.js';
import { renderControl } from './views/control.js';
import { renderTask } from './views/task.js';
import { renderAnnotate } from './views/annotate.js';
import { PENDING_KEY as TASK_PENDING_KEY } from './task-form.js';
import { renderKept, renderKeep, takePendingClip } from './views/memory.js';
import { PENDING_KEY as CLIP_PENDING_KEY } from './clips.js';
import { renderGroup } from './views/group.js';

register('pairing', renderSetup);
register('home', renderHome);
register('thread', renderThread);
register('settings', renderSettings);
register('ask-settings', renderAskSettings);
register('watches', renderWatches);
register('control', renderControl);
register('task', renderTask);
register('kept', renderKept);
register('keep', renderKeep);
register('group', renderGroup);
register('teach', renderTeach);
register('replay', renderReplay);
register('annotate', renderAnnotate);

window.addEventListener('pagehide', endLend);
// The service worker knows when the panel is open: it sends no notification to someone who is looking.
chrome.runtime.connect({ name: 'panel' });

async function start() {
  state.conn = await loadConnection();
  const conn = state.conn;
  if (!conn) return go('pairing');
  chrome.runtime.sendMessage({ type: 'ensure-offscreen' }).catch(() => {});
  // A question the person just asked from the context menu, the bubble or the lasso comes first.
  const pending = await loadPending();
  if (pending) return openPending(pending);
  const wanted = await chrome.storage.session.get([OPEN_CONTROL_KEY, CARDS_KEY]).catch(() => ({}));
  setPending(wanted[CARDS_KEY]?.count ?? 0);
  // A notification was clicked: the card it announced is in the control room.
  if (wanted[OPEN_CONTROL_KEY]) {
    chrome.storage.session.remove(OPEN_CONTROL_KEY).catch(() => {});
    return go('control');
  }
  // The context menu opened the panel on a page: the task form first.
  if ((await chrome.storage.session.get(TASK_PENDING_KEY).catch(() => ({})))[TASK_PENDING_KEY]) return go('task');
  // A page sent by the context menu opens the "keep" form.
  const clip = await takePendingClip();
  if (clip) return go('keep', clip);
  // The Timon tab asked for a conversation.
  const asked = (await chrome.storage.session.get(OPEN_THREAD_KEY).catch(() => ({})))[OPEN_THREAD_KEY];
  if (asked) {
    chrome.storage.session.remove(OPEN_THREAD_KEY).catch(() => {});
    if (await openThread(conn, asked)) return;
  }
  // Back to the conversation that was open when the panel closed.
  const last = (await chrome.storage.session.get(LAST_KEY).catch(() => ({})))[LAST_KEY];
  if (last?.agent && last?.id && await openThread(conn, last)) return;
  go('home');
}

// Opens a conversation of an agent; false when the agent is unknown, so the caller falls back to the home.
async function openThread(conn, want) {
  try {
    const groups = await api.listAgents(conn);
    rememberProjects(groups);
    const agents = groups.flatMap((p) => p.agents ?? []);
    const agent = agents.find((a) => a.name === want.agent);
    if (!agent) return false;
    if (!want.id) { await openAgent(agent, agents); return true; }
    const known = (await api.listConversations(conn, agent.name, 30).catch(() => [])).find((c) => c.id === want.id);
    go('thread', agent, agents, known ?? { id: want.id });
    return true;
  } catch (err) {
    if (err?.kind === 'unauthorized') { renderFailure(err); return true; }
    return false;
  }
}

// A request that arrives while the panel is open (a second menu click, a captured zone).
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'session') return;
  if (changes[PENDING_KEY]?.newValue && state.conn) openPending(changes[PENDING_KEY].newValue);
  if (changes[CARDS_KEY]) setPending(changes[CARDS_KEY].newValue?.count ?? 0);
  if (changes[OPEN_THREAD_KEY]?.newValue && state.conn) {
    chrome.storage.session.remove(OPEN_THREAD_KEY).catch(() => {});
    openThread(state.conn, changes[OPEN_THREAD_KEY].newValue).then((ok) => { if (!ok) go('home'); });
  }
  if (changes[OPEN_CONTROL_KEY]?.newValue && state.conn) {
    chrome.storage.session.remove(OPEN_CONTROL_KEY).catch(() => {});
    go('control');
  }
  if (changes[CLIP_PENDING_KEY]?.newValue && state.conn) takePendingClip().then((clip) => { if (clip) go('keep', clip); });
});

// A pairing received from the web app while the panel is open.
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes[CONNECTION_KEY]?.newValue && !state.conn) start();
});

// The context menu, with the panel already open.
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'session' && changes[TASK_PENDING_KEY]?.newValue && state.conn) go('task');
});

start();
