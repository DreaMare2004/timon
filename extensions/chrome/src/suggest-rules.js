// The rules behind "suggested actions": which page is the person on, what is worth doing there, and which agent
// should do it. Pure functions (no DOM, no chrome.*), so node --test can run them. Only the address and the title
// of the tab are ever looked at here; the page itself is read later, on the click, by capture.js.

export const MAX_RULES = 30;
const LIMITS = { name: 60, pattern: 400, prompt: 600, agent: 80, role: 40 };

/**
 * The rules that ship with the extension. Their label and instruction are locale keys (the person sees them in
 * their language); a rule of the person's own carries its text. `role` picks the agent by its role.
 * A pattern is a glob on `host/path` (see matchesPattern); several patterns are separated by a space.
 */
export const DEFAULT_RULES = [
  { id: 'github-pr', nameKey: 'ruleGithubPr', promptKey: 'ruleGithubPrPrompt', pattern: 'github.com/*/*/pull/**', role: 'reviewer', attach: true },
  { id: 'github-issue', nameKey: 'ruleGithubIssue', promptKey: 'ruleGithubIssuePrompt', pattern: 'github.com/*/*/issues/*', role: 'coder', attach: true },
  { id: 'x-post', nameKey: 'ruleXPost', promptKey: 'ruleXPostPrompt', pattern: 'x.com/*/status/* twitter.com/*/status/*', attach: true },
  { id: 'mail', nameKey: 'ruleMail', promptKey: 'ruleMailPrompt', pattern: 'mail.google.com/** outlook.live.com/mail/** outlook.office.com/mail/** outlook.office365.com/mail/**', attach: true },
  { id: 'summary', nameKey: 'ruleSummary', promptKey: 'ruleSummaryPrompt', pattern: '**', attach: true },
];

const escapeRegex = (s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&');

/** The address as the rules see it: host without "www." and path without a trailing slash; scheme, query and fragment ignored. Null when it is not a web page. */
export function normalizeUrl(raw) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  const path = url.pathname.replace(/\/+$/, '');
  return `${url.hostname.replace(/^www\./, '')}${path}`.toLowerCase();
}

/**
 * Whether a glob matches an address (already normalised). `*` stands for any text inside one segment, `**` for
 * anything, slashes included. A scheme and "www." in the pattern are ignored; a pattern with no slash covers the
 * whole site; the match is on the whole address and ignores case.
 */
export function matchesPattern(pattern, normalized) {
  if (typeof pattern !== 'string' || !normalized) return false;
  let p = pattern.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, '');
  if (!p) return false;
  if (!p.includes('/')) p = `${p}/**`;
  const source = p.split('**').map((part) => part.split('*').map(escapeRegex).join('[^/]*')).join('.*');
  // "site/**" also covers the site's own root, whose address has no trailing slash.
  const rooted = source.endsWith('/.*') ? `${source.slice(0, -3)}(?:/.*)?` : source;
  return new RegExp(`^${rooted}$`).test(normalized);
}

const patternsOf = (rule) => String(rule.pattern ?? '').split(/\s+/).filter(Boolean);

/** The rules that apply to this address, in the order they are given. `disabled` is a set of rule ids. */
export function matchRules(url, rules, disabled = new Set()) {
  const normalized = normalizeUrl(url);
  if (!normalized) return [];
  return rules.filter((r) => !disabled.has(r.id) && patternsOf(r).some((p) => matchesPattern(p, normalized)));
}

/** "owner/name" of a GitHub address, else null. */
export function repoOf(url) {
  try {
    const u = new URL(url);
    if (u.hostname !== 'github.com') return null;
    const [owner, name] = u.pathname.split('/').filter(Boolean);
    return owner && name ? { owner: owner.toLowerCase(), name: name.toLowerCase() } : null;
  } catch {
    return null;
  }
}

const fold = (s) => String(s ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const slugify = (s) => fold(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/** Whether a project looks like this repository: its slug or its name is the repository name (or "owner-name"). */
export function projectMatchesRepo(project, repo) {
  if (!repo) return false;
  const names = new Set([repo.name, `${repo.owner}-${repo.name}`, `${repo.owner}/${repo.name}`].map(slugify));
  return [project.id, project.name].some((v) => v && names.has(slugify(v)));
}

/**
 * Who should run a rule on this page. `groups` are the projects with their agents (api.listAgents).
 * - a rule naming an agent gets it, when it exists;
 * - else a rule with a role gets the agents of that role, narrowed to the project matching the GitHub repository
 *   of the address when one does;
 * - else everybody is a candidate.
 * Returns { agent, candidates }: `agent` is set when the choice is unambiguous, else the person picks among
 * `candidates` (each { agent, project }); `fallback` tells the role matched nobody and all agents are offered.
 */
export function pickAgent(rule, groups, url) {
  const all = groups.flatMap((g) => g.agents.map((agent) => ({ agent, project: { id: g.id, name: g.name } })));
  const named = rule.agent ? all.filter((c) => c.agent.name === rule.agent) : [];
  let candidates = named;
  let fallback = false;
  if (!candidates.length && rule.role) candidates = all.filter((c) => fold(c.agent.role) === fold(rule.role));
  if (!candidates.length) { candidates = all; fallback = Boolean(rule.agent || rule.role); }
  if (candidates.length > 1) {
    const repo = repoOf(url);
    const inProject = candidates.filter((c) => projectMatchesRepo(c.project, repo));
    if (inProject.length) candidates = inProject;
  }
  return { agent: candidates.length === 1 ? candidates[0].agent : null, candidates, fallback };
}

/** The suggestions to show for a tab, at most `max`: { rule, name, prompt, attach, agent, candidates }. `text(key)` resolves the locale keys of the default rules. */
export function suggestionsFor(tab, { rules, disabled, groups, text, max = 3 }) {
  if (!tab?.url) return [];
  return matchRules(tab.url, rules, disabled).slice(0, max).map((rule) => {
    const pick = pickAgent(rule, groups, tab.url);
    return {
      rule,
      name: rule.nameKey ? text(rule.nameKey) : rule.name,
      prompt: rule.promptKey ? text(rule.promptKey) : rule.prompt,
      attach: rule.attach !== false,
      ...pick,
    };
  });
}

const clip = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** One rule from untrusted input (storage, an imported file), or null when it is unusable. Always a rule of the person's own (literal text). */
export function sanitizeRule(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const pattern = clip(raw.pattern, LIMITS.pattern).replace(/\s+/g, ' ');
  const prompt = clip(raw.prompt, LIMITS.prompt);
  if (!pattern || !prompt) return null;
  const rule = { id: clip(raw.id, 40).replace(/[^\w-]/g, '') || newRuleId(), name: clip(raw.name, LIMITS.name) || pattern.slice(0, LIMITS.name), pattern, prompt, attach: raw.attach !== false };
  const agent = clip(raw.agent, LIMITS.agent);
  const role = clip(raw.role, LIMITS.role);
  if (agent) rule.agent = agent;
  else if (role) rule.role = role;
  return rule;
}

let counter = 0;
export function newRuleId() {
  counter += 1;
  return `r${Date.now().toString(36)}${counter.toString(36)}`;
}

/** The rules of an imported file, or throws an Error whose message is 'invalid' (not a rule file) or 'empty' (nothing usable). */
export function parseImport(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('invalid');
  }
  const list = Array.isArray(data) ? data : Array.isArray(data?.rules) ? data.rules : null;
  if (!list) throw new Error('invalid');
  const seen = new Set();
  const rules = [];
  for (const raw of list.slice(0, MAX_RULES)) {
    const rule = sanitizeRule(raw);
    if (!rule) continue;
    // An id used twice in the file would overwrite a rule on save.
    if (seen.has(rule.id)) rule.id = newRuleId();
    seen.add(rule.id);
    rules.push(rule);
  }
  if (!rules.length) throw new Error('empty');
  return rules;
}

/** The rules of the person as a JSON file text: what export gives and import takes back. */
export const exportRules = (rules) => JSON.stringify({ format: 'timon-suggested-actions', version: 1, rules }, null, 2);

/** The effective list: the person's rules first (they win), then the default ones. */
export const effectiveRules = (custom) => [...custom, ...DEFAULT_RULES];

/**
 * Whether a suggestion makes sense on this page: an ordinary web page, and never Timon itself (the daemon's own
 * address, which also serves the app), nor a page of the browser, nor a blank one.
 */
export function suggestible(url, appBase) {
  let page;
  try { page = new URL(url); } catch { return false; }
  if (page.protocol !== 'http:' && page.protocol !== 'https:') return false;
  if (!page.hostname) return false;
  try {
    const app = new URL(appBase);
    const loop = (h) => h === 'localhost' || h === '127.0.0.1' || h === '[::1]';
    if (page.port === app.port && (page.hostname === app.hostname || (loop(page.hostname) && loop(app.hostname)))) return false;
  } catch { /* no known address of Timon: nothing to exclude */ }
  return true;
}
