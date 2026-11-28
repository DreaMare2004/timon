// The data of the Timon tab, with no DOM and no network of its own: what is built from the daemon's answers, the
// local cache that lets the page paint at once, and the greeting. `fetchModel` takes the api module as an argument so
// a test can hand it fakes.
import { groupTasks } from '../control.js';

export const LIMITS = { agents: 60, working: 6, cards: 4, tasks: 6, recent: 6, projects: 8 };
/** Where the last model is kept (chrome.storage.local), so the next tab paints before the daemon has answered. */
export const CACHE_KEY = 'timon.newtab.cache';
/** The person's choice: whether Timon replaces Chrome's new tab page. Off until they switch it on. */
export const ENABLED_KEY = 'timon.newtab.enabled';
/** A cache older than this is not shown: stale numbers are worse than a short wait. */
export const CACHE_MAX_AGE_MS = 24 * 3600_000;

/** The message key of the greeting for an hour of the day (0-23). */
export const greetingKey = (hour) => (hour >= 5 && hour < 12 ? 'ntGreetMorning' : hour >= 12 && hour < 18 ? 'ntGreetAfternoon' : 'ntGreetEvening');

const str = (v, max = 200) => (typeof v === 'string' ? v.slice(0, max) : '');
const strOrNull = (v, max = 200) => (typeof v === 'string' && v ? v.slice(0, max) : null);
const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

const shapeAgent = (a) => (a && typeof a.name === 'string' && a.name
  ? { name: a.name.slice(0, 80), emoji: strOrNull(a.emoji, 16), color: strOrNull(a.color, 16), iconUrl: strOrNull(a.iconUrl, 300), role: strOrNull(a.role, 40), look: a.look && typeof a.look === 'object' ? a.look : null, avatar: strOrNull(a.avatar, 20) }
  : null);

/** What a waiting card says in one line: the first question, or what the tool or command acts on. */
export function cardText(card) {
  if (card.kind === 'question') return str(card.questions?.[0]?.question ?? card.message);
  if (card.kind === 'plan') return str(card.message);
  return str(card.detail || card.tool_name);
}

/** The model of the page from the daemon's answers. `groups` is api.listAgents's result. */
export function buildModel({ groups = [], control = {}, cards = [], conversations = [], now = Date.now() }) {
  const agents = groups.flatMap((g) => (g.agents ?? []).map((a) => ({ ...a, project: g.id })));
  const agentOf = (name) => shapeAgent(agents.find((a) => a.name === name)) ?? { name: String(name ?? '?'), emoji: null, color: null, iconUrl: null, role: null, look: null, avatar: null };
  // One mascot per agent, whatever the number of missions it runs: the busiest title stands for it.
  const byAgent = new Map();
  for (const m of [...(control.missions ?? [])].sort((a, b) => (b.started_at ?? 0) - (a.started_at ?? 0))) {
    const known = byAgent.get(m.agent);
    if (known) { known.count += 1; known.waiting ||= m.waiting === true; continue; }
    byAgent.set(m.agent, { agent: agentOf(m.agent), title: str(m.title) || String(m.agent), kind: str(m.kind, 20), since: num(m.started_at), waiting: m.waiting === true, count: 1 });
  }
  const working = [...byAgent.values()].sort((a, b) => Number(b.waiting) - Number(a.waiting)).slice(0, LIMITS.working);
  const busy = new Set(byAgent.keys());
  const tasks = groupTasks(control.tasks ?? []).flatMap((g) => g.tasks).slice(0, LIMITS.tasks)
    .map((t) => ({ id: str(t.id, 80), title: str(t.title), agent: str(t.agent, 80), project: strOrNull(t.project, 80), blocked: t.status === 'BLOCKED', reason: strOrNull(t.blocked_reason, 300) }));
  const waiting = cards.map((c) => ({ id: str(c.id, 80), agent: agentOf(c.agent), kind: str(c.kind, 20), text: cardText(c) }));
  const recent = conversations.slice(0, LIMITS.recent).map((c) => ({ id: str(c.id, 80), agent: agentOf(c.agent), title: str(c.title || c.preview), at: num(c.ended_at ?? c.started_at), running: c.status === 'running' }));
  const projects = groups.filter((g) => g.name).slice(0, LIMITS.projects)
    .map((g) => ({ id: str(g.id, 80), name: str(g.name, 80), color: strOrNull(g.workspace?.color ?? null, 16), agents: (g.agents ?? []).length, busy: (g.agents ?? []).filter((a) => busy.has(a.name)).length }));
  return {
    at: now,
    agents: agents.slice(0, LIMITS.agents).map(shapeAgent).filter(Boolean),
    working, cards: waiting.slice(0, LIMITS.cards), waitingCount: waiting.length, tasks, recent, projects,
  };
}

/** The agents to offer in the Ask field: the ones the person talked to last first, then the main one, then the rest. */
export function askAgents(model) {
  const seen = new Set();
  const out = [];
  const add = (a) => { if (a && !seen.has(a.name)) { seen.add(a.name); out.push(a); } };
  const byName = (name) => model.agents.find((a) => a.name === name);
  for (const c of model.recent) add(byName(c.agent.name));
  add(model.agents.find((a) => a.role === 'main'));
  for (const a of model.agents) add(a);
  return out;
}

/** A model read back from the cache, or null when it is not one (wrong shape, wrong daemon, too old). */
export function readCache(raw, conn, now = Date.now()) {
  if (!raw || raw.base !== conn?.baseUrl || typeof raw.model !== 'object' || raw.model === null) return null;
  const m = raw.model;
  const at = num(m.at);
  if (at === null || now - at > CACHE_MAX_AGE_MS || at - now > 60_000) return null;
  const list = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
  const agents = list(m.agents, LIMITS.agents).map(shapeAgent).filter(Boolean);
  const withAgent = (x) => (x && typeof x === 'object' && shapeAgent(x.agent) ? { ...x, agent: shapeAgent(x.agent) } : null);
  return {
    at, agents,
    working: list(m.working, LIMITS.working).map(withAgent).filter(Boolean),
    cards: list(m.cards, LIMITS.cards).map(withAgent).filter(Boolean),
    waitingCount: num(m.waitingCount) ?? 0,
    tasks: list(m.tasks, LIMITS.tasks).filter((t) => t && typeof t.title === 'string'),
    recent: list(m.recent, LIMITS.recent).map(withAgent).filter(Boolean),
    projects: list(m.projects, LIMITS.projects).filter((p) => p && typeof p.name === 'string'),
  };
}

/** What is stored: the model, tied to the daemon it came from. */
export const cacheEntry = (conn, model) => ({ base: conn.baseUrl, model });

/**
 * Reads the daemon and builds the model. Each read can fail alone (the page still shows the rest); an expired token
 * or a daemon that answers nothing at all is thrown, so the page can say so.
 */
export async function fetchModel(api, conn, now = Date.now()) {
  const results = await Promise.allSettled([
    api.listAgents(conn), api.getControl(conn), api.getPending(conn), api.listConversations(conn, undefined, LIMITS.recent),
  ]);
  const failed = results.filter((r) => r.status === 'rejected');
  const unauthorized = failed.find((r) => r.reason?.kind === 'unauthorized');
  if (unauthorized) throw unauthorized.reason;
  if (failed.length === results.length) throw failed[0].reason;
  const [groups, control, cards, conversations] = results.map((r) => (r.status === 'fulfilled' ? r.value : undefined));
  return buildModel({ groups, control, cards, conversations, now });
}

/** Whether a tab that was just created is Chrome's own new tab page (the address it is about to load). */
const NEW_TAB = new Set(['chrome://newtab/', 'chrome://new-tab-page/', 'chrome://new-tab-page-third-party/', 'chrome-search://local-ntp/local-ntp.html']);
export const isNewTabPage = (tab) => !tab?.incognito && NEW_TAB.has(tab?.pendingUrl || tab?.url || '');
