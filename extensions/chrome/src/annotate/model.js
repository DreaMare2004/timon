// "Annotate the page": what the panel does with the marks the page tool returns. No chrome.* and no DOM here, so
// node --test can run it. The format follows the daemon's `annotation-brief.ts`: numbered points, each with a kind,
// the person's comment and the element behind it (selector, tag, text, box), plus the address of the page.
import { suggestProject } from '../task-form.js';

export const KINDS = ['pin', 'box', 'arrow', 'stroke'];
/** Same bounds as the daemon (`ANNOTATIONS_MAX` and the field limits of `AnnotationItemSchema`). */
export const MAX_ITEMS = 40;
export const COMMENT_MAX = 1000;
export const TEXT_MAX = 300;
export const SELECTOR_MAX = 500;
const TAG_MAX = 40;
const URL_MAX = 2048;
const TITLE_MAX = 512;

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');

function cleanRect(raw) {
  const [x, y, width, height] = ['x', 'y', 'width', 'height'].map((k) => num(raw?.[k]));
  return [x, y, width, height].every((v) => v !== null) ? { x, y, width, height } : null;
}

/**
 * What the page tool returned, made safe to use: a page can influence the text and the selector of an element, so
 * every value is typed and bounded, unknown kinds are dropped, and the numbers are 1..n again in the order given.
 * Returns null when it is not a snapshot at all.
 */
export function cleanSnapshot(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.items)) return null;
  const items = raw.items.filter((it) => it && KINDS.includes(it.kind)).slice(0, MAX_ITEMS).map((it, i) => ({
    n: i + 1,
    kind: it.kind,
    comment: str(it.comment, COMMENT_MAX),
    selector: str(it.selector, SELECTOR_MAX),
    tag: str(it.tag, TAG_MAX).toLowerCase(),
    text: str(it.text, TEXT_MAX),
    rect: cleanRect(it.rect),
  }));
  const size = (o, a, b) => (o && num(o[a]) !== null && num(o[b]) !== null ? { [a]: o[a], [b]: o[b] } : undefined);
  return {
    url: str(raw.url, URL_MAX),
    title: str(raw.title, TITLE_MAX),
    viewport: size(raw.viewport, 'width', 'height'),
    scroll: size(raw.scroll, 'x', 'y'),
    items,
  };
}

/** The `annotations` of the daemon's routes. Empty strings and missing boxes are left out. */
export function toAnnotations(snapshot) {
  const items = snapshot.items.map((it) => {
    const out = { n: it.n, kind: it.kind };
    if (it.comment.trim()) out.comment = it.comment.trim();
    if (it.selector) out.selector = it.selector;
    if (it.tag) out.tag = it.tag;
    if (it.text) out.text = it.text;
    if (it.rect) out.rect = it.rect;
    return out;
  });
  const out = { url: snapshot.url, items };
  if (snapshot.title) out.title = snapshot.title;
  if (snapshot.viewport) out.viewport = snapshot.viewport;
  if (snapshot.scroll) out.scroll = snapshot.scroll;
  return out;
}

/** Whether there is something to send: at least one mark, and an address. */
export const canSend = (snapshot) => Boolean(snapshot && snapshot.url && snapshot.items.length);

/** How many marks carry no word: the panel says so, they are still sent (the picture shows them). */
export const uncommented = (snapshot) => snapshot.items.filter((it) => !it.comment.trim()).length;

// ── Where the points go ────────────────────────────────────────────────────

/** The key a mapping is stored under: `localhost:5173`, or a domain (`example.com`). */
export function mappingKey(url) {
  try {
    const u = new URL(url);
    return u.port ? `${u.hostname}:${u.port}` : u.hostname;
  } catch {
    return '';
  }
}

/**
 * The project the person configured for this address: the exact `host:port`, then the host, then each parent domain
 * (`app.example.com` -> `example.com`). Only a project that still exists counts. Returns a slug or null.
 */
export function projectFromMapping(url, mappings, projects) {
  const key = mappingKey(url);
  if (!key || !mappings || typeof mappings !== 'object') return null;
  const host = key.split(':')[0];
  const candidates = [key, host];
  const labels = host.split('.');
  for (let i = 1; i < labels.length - 1; i += 1) candidates.push(labels.slice(i).join('.'));
  for (const c of candidates) {
    const slug = Object.hasOwn(mappings, c) ? mappings[c] : null;
    if (typeof slug === 'string' && projects.some((p) => p.slug === slug)) return { slug, why: 'mapped' };
  }
  return null;
}

/** The project to preselect: the configured mapping, else the name heuristic of the task form (address, last used). */
export function projectFor(url, projects, { mappings, lastUsed } = {}) {
  return projectFromMapping(url, mappings, projects) ?? suggestProject(url, projects, lastUsed);
}

/** `mappings` with this address now pointing at `slug` (a new object; the stored one is never edited in place). */
export function withMapping(mappings, url, slug) {
  const key = mappingKey(url);
  return key && slug ? { ...(mappings && typeof mappings === 'object' ? mappings : {}), [key]: slug } : { ...(mappings ?? {}) };
}

/** The agent that fixes code in a project: its coder, else its first agent. `groups` is api.listAgents(). */
export function coderOf(groups, slug) {
  const agents = groups.find((g) => g.id === slug)?.agents ?? [];
  return agents.find((a) => a.role === 'coder') ?? agents[0] ?? null;
}

// ── What is sent ───────────────────────────────────────────────────────────

/** (a) a message to the project's coder: arguments of api.sendMessage. `image`: { media_type, data } or null. */
export function composeMessage({ agent, text, snapshot, image }) {
  return { agent, text: text.trim(), annotations: toAnnotations(snapshot), ...(image ? { image } : {}) };
}

/** (b) a Kanban task of type code: arguments of api.createTask. `screenshot`: base64 PNG or null. */
export function composeTask({ project, title, note, snapshot, screenshot }) {
  const cleanTitle = String(title ?? '').trim().slice(0, 200);
  if (!project || !cleanTitle) return null;
  return {
    project,
    title: cleanTitle,
    note: String(note ?? '').trim() || undefined,
    type: 'code',
    ideaOnly: false,
    page: { url: snapshot.url, ...(snapshot.title ? { title: snapshot.title } : {}) },
    annotations: toAnnotations(snapshot),
    screenshot: screenshot || undefined,
  };
}

/** A title to start from: the first comment, else the page. The person edits it before sending. */
export function defaultTitle(snapshot, fallback) {
  const first = snapshot.items.map((it) => it.comment.trim()).find(Boolean);
  const text = (first ?? snapshot.title ?? '').replace(/\s+/g, ' ').trim() || fallback;
  return (snapshot.items.length > 1 && first ? `${text.slice(0, 90)} (+${snapshot.items.length - 1})` : text).slice(0, 200);
}
