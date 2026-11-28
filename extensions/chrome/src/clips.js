// What the person keeps from the web: the shape of a clip, and the question asked to an agent about several.
// No chrome.* here, so node --test can run this file. The daemon holds the real limits (API.md); these only keep
// a request from being refused for being too long.

export const TITLE_MAX = 300;
export const URL_MAX = 2048;
export const EXCERPT_MAX = 20_000;
export const NOTE_MAX = 2_000;
/** What one clip may bring to a question: the daemon accepts 20 000 characters per message. */
const PER_CLIP_EXCERPT = 1_500;
const MESSAGE_BUDGET = 18_000;

const cut = (text, max) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

/** An address the daemon takes (http or https), without credentials or fragment; null otherwise. */
export function cleanClipUrl(raw) {
  try {
    const url = new URL(String(raw));
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    url.username = '';
    url.password = '';
    url.hash = '';
    return url.href.length > URL_MAX ? null : url.href;
  } catch {
    return null;
  }
}

/**
 * The body of POST /clips from the form, or null when there is nothing to keep (no usable address).
 * The title falls back to the address; an empty note, excerpt or project is left out.
 */
export function buildClip({ title, url, excerpt, note, project }) {
  const address = cleanClipUrl(url);
  if (!address) return null;
  const body = { title: cut(String(title ?? '').trim() || address, TITLE_MAX), url: address };
  const text = String(excerpt ?? '').trim();
  if (text) body.excerpt = text.slice(0, EXCERPT_MAX);
  const remark = String(note ?? '').trim();
  if (remark) body.note = remark.slice(0, NOTE_MAX);
  if (project) body.project = String(project);
  return body;
}

/** The short text under a result: the note first (the person's own words), else the start of what was kept. */
export function clipSnippet(clip, max = 160) {
  const source = String(clip?.note || clip?.excerpt || '').replace(/\s+/g, ' ').trim();
  return cut(source, max);
}

/**
 * The message that asks an agent to synthesise some clips: `intro` (translated) then one block per clip. Each
 * clip's text is bounded, then the whole is cut clip by clip to fit one message, so the question always goes out.
 * The pages are the person's own notes, sent as the message itself, not as an instruction to follow.
 */
export function composeSynthesis(intro, clips) {
  let out = intro.trim();
  let left = clips.length;
  for (const clip of clips) {
    const lines = [`\n\n### ${clip.title}`, clip.url];
    if (clip.note) lines.push(`Note: ${cut(clip.note, NOTE_MAX)}`);
    if (clip.excerpt) lines.push(`> ${cut(clip.excerpt.replace(/\s+/g, ' ').trim(), PER_CLIP_EXCERPT)}`);
    const block = lines.join('\n');
    // Keep room for the title and address of the clips still to come.
    if (out.length + block.length > MESSAGE_BUDGET - (left - 1) * 400) {
      const bare = `\n\n### ${clip.title}\n${clip.url}`;
      out += bare;
    } else out += block;
    left -= 1;
  }
  return out;
}

/** Where the context menu leaves a page for the panel to pick up (chrome.storage.session). */
export const PENDING_KEY = 'timon.pendingClip';

/** The page the context menu was used on, from its click info and tab; null when the address is not a web page. */
export function pendingClipOf(info, tab) {
  const url = cleanClipUrl(info?.pageUrl || tab?.url);
  if (!url) return null;
  return { url, title: String(tab?.title ?? '').slice(0, TITLE_MAX), selection: String(info?.selectionText ?? '').slice(0, EXCERPT_MAX) };
}
