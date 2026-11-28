// What the views share: the connection, the running stream, what is lent, and the conversation to come back to.
export const state = {
  conn: null,
  // The stream of the open conversation; aborted when the view changes.
  abort: null,
  // What the person lent from this conversation. It ends with the conversation: leaving, signing out, closing the panel.
  lendCtl: null,
  // How many cards (questions, permissions) wait for the person: the badge of the control room's button.
  pending: 0,
  // The projects the person can name with an @mention ([{ id, name }]); filled when the agents are listed.
  projects: [],
  // Whether the mascot has already saluted since the panel opened (it does so once).
  greeted: false,
};

/** Keeps the projects of a `listAgents` answer, to resolve an @project mention. */
export const rememberProjects = (groups) => { state.projects = groups.filter((g) => g.id).map((g) => ({ id: g.id, name: g.name || g.id })); };

/** Where the count of waiting cards is kept for the panel (the service worker writes it). */
export const CARDS_KEY = 'timon.pending';
/** Set when a notification was clicked: the panel opens on the control room. */
export const OPEN_CONTROL_KEY = 'timon.openControl';

/** Set by the Timon tab: the panel opens this conversation ({ agent, id? }; without an id, the agent's latest one). */
export const OPEN_THREAD_KEY = 'timon.openThread';

/** Set by the browser's right-click menu: the panel opens this view of the page (one of OPEN_VIEWS). */
export const OPEN_VIEW_KEY = 'timon.openView';
export const OPEN_VIEWS = ['annotate', 'watch-form', 'teach'];

// The conversation the person last had open: the panel comes back to it when it is reopened.
export const LAST_KEY = 'timon.lastConversation';
export const remember = (agent, id) => { chrome.storage.session.set({ [LAST_KEY]: { agent, id } }).catch(() => {}); };
export const forget = () => { chrome.storage.session.remove(LAST_KEY).catch(() => {}); };

export function endLend() {
  const ctl = state.lendCtl;
  state.lendCtl = null;
  ctl?.end().catch(() => {});
  // The journal and its captures live only as long as the conversation on screen.
  ctl?.forget?.();
}

// The live mascots of the view on screen: their timers stop when the view is replaced.
const mascots = new Set();
export const trackMascot = (m) => { mascots.add(m); return m; };
export function releaseMascots() {
  for (const m of mascots) m.dispose();
  mascots.clear();
}

// What a view must stop when it is replaced (the microphone, a reading). A view adds its hook AFTER it is shown.
const leaveHooks = new Set();
export const onLeave = (fn) => { leaveHooks.add(fn); };
export function runLeaveHooks() {
  for (const fn of leaveHooks) fn();
  leaveHooks.clear();
}
