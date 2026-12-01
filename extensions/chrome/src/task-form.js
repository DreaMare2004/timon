// What the "create a task" form decides before anything is sent. No chrome.* here, so node --test can run it.

/** Where the context menu leaves what it read on the page (chrome.storage.session), for the panel to pick up. */
export const PENDING_KEY = 'timon.pendingTask';
/** The project the person last made a task in (chrome.storage.local): the form suggests it again. */
export const LAST_PROJECT_KEY = 'timon.lastTaskProject';

/** The kinds of task the panel offers, in the order the form lists them. */
export const TASK_KINDS = ['research', 'code', 'chore'];

const TITLE_MAX = 200;
const TITLE_FROM_SELECTION = 120;
/** Words of an address that name a service or a page kind, not a project. */
const COMMON = new Set(['www', 'com', 'org', 'net', 'io', 'dev', 'app', 'https', 'http', 'github', 'gitlab', 'issues', 'issue', 'pull', 'pulls', 'blob', 'tree', 'commit', 'commits', 'wiki', 'docs', 'html', 'index']);

const words = (text) => String(text ?? '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

/**
 * The title the form opens with: the first line of what is selected, else the title of the page.
 * The person edits it before sending, so it only has to be a good start.
 */
export function defaultTitle({ selection, title } = {}) {
  const first = String(selection ?? '').split('\n').map((l) => l.trim()).find(Boolean);
  const text = (first ? first.slice(0, TITLE_FROM_SELECTION) : String(title ?? '').trim()).replace(/\s+/g, ' ');
  return text.slice(0, TITLE_MAX);
}

/**
 * The project to preselect. A project whose slug or name is a word of the address (github.com/acme/web/issues/3
 * -> "web") comes first, the longest name winning; else the one used last, if it still exists; else none.
 * Returns { slug, why: 'url' | 'last' } or null.
 */
export function suggestProject(url, projects, lastUsed) {
  let parts;
  try {
    const u = new URL(url);
    parts = new Set([...words(u.hostname), ...words(decodeURIComponent(u.pathname))].filter((w) => w.length >= 3 && !COMMON.has(w)));
  } catch {
    parts = new Set();
  }
  let best = null;
  for (const p of projects ?? []) {
    const names = [p.slug, p.name].filter(Boolean);
    for (const name of names) {
      const tokens = words(name);
      // Every word of the name is in the address ("timon-team" needs both), and a name is never a single letter or two.
      if (tokens.length && tokens.join('').length >= 3 && tokens.every((w) => parts.has(w)) && (!best || tokens.join('').length > best.size)) {
        best = { slug: p.slug, why: 'url', size: tokens.join('').length };
      }
    }
  }
  if (best) return { slug: best.slug, why: 'url' };
  if (lastUsed && (projects ?? []).some((p) => p.slug === lastUsed)) return { slug: lastUsed, why: 'last' };
  return null;
}

/** The fields the form sends, or null when it cannot be sent yet (no project, no title). */
export function buildTaskRequest({ project, title, note, type, ideaOnly, page, screenshot }) {
  const cleanTitle = String(title ?? '').trim().slice(0, TITLE_MAX);
  if (!project || !cleanTitle) return null;
  return {
    project,
    title: cleanTitle,
    note: String(note ?? '').trim() || undefined,
    type: TASK_KINDS.includes(type) ? type : 'research',
    ideaOnly: ideaOnly === true,
    page: page ?? undefined,
    screenshot: screenshot || undefined,
  };
}

/** Where the task can be followed: the Timon app at the daemon's own address. */
export function appLink(baseUrl, appPath) {
  const path = typeof appPath === 'string' && /^\/(?!\/)/.test(appPath) ? appPath : '/kanban';
  return new URL(path, baseUrl).href;
}
