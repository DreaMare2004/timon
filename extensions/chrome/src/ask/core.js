// Asking Timon without opening the panel first: the pure parts (no chrome.*, so node --test runs this file).
import { buildPageContext, classifyTabUrl } from '../page.js';

/** The quick instructions of the bubble and of the ask view, besides the person's own words. */
export const QUICK_ACTIONS = ['explain', 'summarize', 'translate', 'reply'];
const FREE_MAX = 20_000;
const RECENT_MAX = 5;

/** What the person is asking about, as the context menu or the bubble found it. */
export const SUBJECT_KINDS = ['selection', 'link', 'image', 'zone'];

/**
 * The question sent: a quick instruction in the person's language, or their own words. `translate` is
 * chrome.i18n.getMessage. Returns '' when there is nothing to send (a free question left empty).
 */
export function questionFor(action, free, translate) {
  if (action === 'free') return String(free ?? '').trim().slice(0, FREE_MAX);
  if (!QUICK_ACTIONS.includes(action)) return '';
  const instruction = translate(`quick_${action}`);
  const extra = String(free ?? '').trim().slice(0, FREE_MAX);
  return extra ? `${instruction}\n\n${extra}` : instruction;
}

/**
 * The pending request a context-menu click leaves for the panel, or null when the click names nothing the
 * extension may share (a page that is not http(s), no selection, no address).
 * Selection wins over image, image over link: it is what the person pointed at most narrowly.
 */
export function pendingFromMenu(info, tab) {
  const pageUrl = info?.pageUrl ?? tab?.url;
  if (!classifyTabUrl(pageUrl).ok) return null;
  const base = { pageUrl, title: String(tab?.title ?? '').slice(0, 512), at: Date.now() };
  const selection = typeof info.selectionText === 'string' ? info.selectionText.trim() : '';
  if (selection) return { ...base, kind: 'selection', text: selection };
  if (typeof info.srcUrl === 'string' && /^https?:/i.test(info.srcUrl)) return { ...base, kind: 'image', text: info.srcUrl };
  if (typeof info.linkUrl === 'string' && /^https?:/i.test(info.linkUrl)) return { ...base, kind: 'link', text: info.linkUrl };
  return null;
}

/** The `page_context` of a pending request: the text, link or image address as the selection of the page. */
export function pageContextOf(pending) {
  if (!pending?.text) return null;
  return buildPageContext({ url: pending.pageUrl, title: pending.title, selection: pending.text });
}

/** The recent agents with `name` first, no duplicate, at most five. */
export function pushRecent(list, name) {
  const rest = (Array.isArray(list) ? list : []).filter((n) => typeof n === 'string' && n !== name);
  return [name, ...rest].slice(0, RECENT_MAX);
}

/**
 * The agent a request starts with: the most recently used one that still exists, else the only agent there is, else
 * none (the person picks). Shared by the bubble and the ask view, so both open on the same agent.
 */
export function defaultAgent(agents, recents) {
  const list = Array.isArray(agents) ? agents : [];
  for (const name of Array.isArray(recents) ? recents : []) {
    const found = list.find((a) => a.name === name);
    if (found) return found;
  }
  return list.length === 1 ? list[0] : null;
}

/** The agents to offer: the recent ones that still exist (in that order), then the others, narrowed by the search. */
export function offerAgents(agents, recents, query = '') {
  const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const q = fold(query.trim());
  const byName = new Map(agents.map((a) => [a.name, a]));
  const recent = (Array.isArray(recents) ? recents : []).map((n) => byName.get(n)).filter(Boolean);
  const others = agents.filter((a) => !recent.includes(a));
  const keep = (a) => !q || fold(a.name).includes(q);
  return { recent: q ? [] : recent, others: q ? [...recent, ...others].filter(keep) : others };
}

const MIN_SIDE = 8;
export const OUTPUT_MAX_SIDE = 2000;

/**
 * Where the drawn zone lies in the captured picture. `rect` is in CSS pixels of the viewport; the capture is in
 * device pixels, so it is scaled by the ratio of the picture to the viewport, and clamped to the picture.
 * Returns null for a zone too small to mean anything. `outW`/`outH` are the size to draw it at (never above 2000 px).
 */
export function cropPlan(rect, viewport, picture) {
  if (!rect || !viewport?.width || !viewport?.height || !picture?.width || !picture?.height) return null;
  const sx = picture.width / viewport.width;
  const sy = picture.height / viewport.height;
  const x = Math.max(0, Math.round(rect.x * sx));
  const y = Math.max(0, Math.round(rect.y * sy));
  const w = Math.min(picture.width - x, Math.round(rect.w * sx));
  const h = Math.min(picture.height - y, Math.round(rect.h * sy));
  if (!(w >= MIN_SIDE && h >= MIN_SIDE)) return null;
  const shrink = Math.min(1, OUTPUT_MAX_SIDE / Math.max(w, h));
  return { x, y, w, h, outW: Math.max(1, Math.round(w * shrink)), outH: Math.max(1, Math.round(h * shrink)) };
}

/** Same ceiling as the daemon (`IMAGE_MAX_BYTES`): above it the picture is re-encoded smaller before it leaves. */
export const IMAGE_MAX_BYTES = 4 * 1024 * 1024;
