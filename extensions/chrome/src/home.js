// Pure helpers of the home screen (no DOM, no network): grouping, search, relative dates.

/** Groups of projects (see api.groupAgents) gathered by pole: named poles first (A→Z), the projects with no pole last. */
export function groupByWorkspace(groups) {
  const poles = new Map();
  const loose = [];
  for (const g of groups) {
    if (!g.workspace) { loose.push(g); continue; }
    const pole = poles.get(g.workspace.slug) ?? { workspace: g.workspace, projects: [] };
    pole.projects.push(g);
    poles.set(g.workspace.slug, pole);
  }
  const named = [...poles.values()].sort((a, b) => a.workspace.name.localeCompare(b.workspace.name));
  return loose.length ? [...named, { workspace: null, projects: loose }] : named;
}

/** The groups narrowed to the agents whose name contains `query` (case and accents ignored); empty groups drop out. */
export function filterGroups(groups, query) {
  const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const q = fold(query.trim());
  if (!q) return groups;
  return groups
    .map((g) => ({ ...g, agents: g.agents.filter((a) => fold(a.name).includes(q)) }))
    .filter((g) => g.agents.length);
}

/** "2 hours ago" in the given language; `then` and `now` are epoch ms. */
export function relativeTime(then, now, locale) {
  if (typeof then !== 'number') return '';
  const seconds = Math.round((then - now) / 1000);
  const fmt = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  for (const [unit, size] of [['day', 86400], ['hour', 3600], ['minute', 60]]) {
    if (Math.abs(seconds) >= size) return fmt.format(Math.trunc(seconds / size), unit);
  }
  return fmt.format(0, 'second');
}

/** Whether a conversation's reply is still being written. */
export const isRunning = (conversation) => conversation?.status === 'running';

/** The colour of a pole or project when it is a plain hex value, else null (never an arbitrary CSS string). */
export const safeColor = (value) => (typeof value === 'string' && /^#[0-9a-f]{3,8}$/i.test(value) ? value : null);
