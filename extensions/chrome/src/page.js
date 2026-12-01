// Attaching the current page: what is read, what is never read, and how it is
// bounded. No chrome.* here, so node --test can run this file.

/** Same cap as the daemon (`PAGE_CONTEXT_MAX_BYTES`, 50 KB of UTF-8). */
export const PAGE_MAX_BYTES = 50 * 1024;
const URL_MAX = 2048;
const TITLE_MAX = 512;

const FORBIDDEN_HOSTS = new Set(['chromewebstore.google.com']);

/**
 * Whether a tab URL can be shared. Only http(s) pages: chrome://, the Web Store,
 * about:, view-source:, other extensions and files are refused, and Chrome would
 * refuse to inject there anyway. `reason`: 'unknown' (no URL: the extension has no
 * access to this tab yet) or 'forbidden'.
 */
export function classifyTabUrl(raw) {
  if (typeof raw !== 'string' || !raw) return { ok: false, reason: 'unknown' };
  let url;
  try {
    url = new URL(raw);
  } catch {
    return { ok: false, reason: 'forbidden' };
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return { ok: false, reason: 'forbidden' };
  if (FORBIDDEN_HOSTS.has(url.hostname)) return { ok: false, reason: 'forbidden' };
  if (url.hostname === 'chrome.google.com' && url.pathname.startsWith('/webstore')) return { ok: false, reason: 'forbidden' };
  return { ok: true, origin: url.origin };
}

/** Same as the daemon (`PAGE_CONTEXT_TOTAL_MAX_BYTES`, `PAGE_CONTEXT_MAX_PAGES`): what several pages may weigh together. */
export const PAGES_TOTAL_MAX_BYTES = 120 * 1024;
export const PAGES_MAX = 10;

/** Cuts a string to `maxBytes` of UTF-8 without splitting a character. */
export function truncateUtf8(text, maxBytes) {
  const bytes = new TextEncoder().encode(text);
  if (bytes.length <= maxBytes) return { text, cut: false };
  let end = maxBytes;
  while (end > 0 && (bytes[end] & 0xc0) === 0x80) end -= 1; // continuation bytes: back up to a boundary
  return { text: new TextDecoder().decode(bytes.subarray(0, end)), cut: true };
}

/** The address without credentials or fragment, bounded. */
function cleanUrl(raw) {
  try {
    const url = new URL(raw);
    url.username = '';
    url.password = '';
    url.hash = '';
    return url.href.slice(0, URL_MAX);
  } catch {
    return String(raw).slice(0, URL_MAX);
  }
}

/**
 * The `page_context` of a message, from what readPage() returned. The selection
 * wins over the page text (it is what the person pointed at); only one of the two
 * is sent. Returns null when the page has nothing to say.
 */
export function buildPageContext(raw, maxBytes = PAGE_MAX_BYTES) {
  const selection = typeof raw?.selection === 'string' ? raw.selection : '';
  const useSelection = selection.trim() !== '';
  const body = useSelection ? selection : typeof raw?.text === 'string' ? raw.text : '';
  if (!body.trim()) return null;
  const { text, cut } = truncateUtf8(body.trim(), Math.min(maxBytes, PAGE_MAX_BYTES));
  return {
    url: cleanUrl(raw.url),
    title: String(raw.title ?? '').slice(0, TITLE_MAX),
    [useSelection ? 'selection' : 'text']: text,
    truncated: cut || raw.truncated === true,
  };
}

/** The daemon refuses a selection above this many characters (`SELECTION_MAX`). */
export const TASK_SELECTION_MAX = 20_000;

/**
 * The page of a task, from what readPage() returned: the address, the title and the selection only. Unlike
 * an attached page, the text of the whole page is never sent: a task carries what the person pointed at.
 */
export function buildTaskPage(raw) {
  if (typeof raw?.url !== 'string' || !raw.url) return null;
  const selection = typeof raw.selection === 'string' ? raw.selection.trim() : '';
  return {
    url: cleanUrl(raw.url),
    title: String(raw.title ?? '').slice(0, TITLE_MAX),
    ...(selection ? { selection: selection.slice(0, TASK_SELECTION_MAX) } : {}),
  };
}

/** The base64 of a `data:` URL (what the daemon takes), or null when it is not one. */
export function base64OfDataUrl(dataUrl) {
  const m = /^data:image\/png;base64,([A-Za-z0-9+/]+={0,2})$/.exec(typeof dataUrl === 'string' ? dataUrl : '');
  return m ? m[1] : null;
}

/** The domain shown on the preview chip. */
export function domainOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

/**
 * Runs INSIDE the tab (chrome.scripting.executeScript), so it must stay
 * self-contained: it uses only the page's own globals. It returns the address,
 * the title and either the current selection or the visible text.
 *
 * Never read: password and payment fields, and no form value at all (inputs,
 * textareas, selects, editable regions are skipped as a whole, and a selection
 * made inside one is dropped), hidden content, scripts and styles, other frames.
 */
export function readPage() {
  const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'SVG', 'CANVAS', 'IFRAME', 'OBJECT', 'EMBED', 'HEAD',
    'INPUT', 'TEXTAREA', 'SELECT', 'OPTION', 'DATALIST', 'OUTPUT']);
  const FIELD = 'input,textarea,select,[contenteditable],[role="textbox"]';
  const SENSITIVE_AUTOCOMPLETE = /(^|\s)(cc-|current-password|new-password|one-time-code)/i;
  // The daemon keeps 50 KB: stop reading well past that instead of walking a huge page.
  const READ_LIMIT = 120000;

  const isEditable = (el) => {
    const attr = el.getAttribute?.('contenteditable');
    return el.isContentEditable === true || (attr !== null && attr !== undefined && attr !== 'false');
  };
  const skipped = (el) => {
    if (SKIP.has(String(el.tagName).toUpperCase())) return true;
    if (el.hidden === true) return true;
    if (isEditable(el) || el.getAttribute?.('role') === 'textbox') return true;
    if (SENSITIVE_AUTOCOMPLETE.test(el.getAttribute?.('autocomplete') ?? '')) return true;
    const style = getComputedStyle(el);
    return style.display === 'none' || style.visibility === 'hidden';
  };

  let out = '';
  let cut = false;
  const walk = (node) => {
    if (cut) return;
    if (node.nodeType === 3) {
      out += String(node.nodeValue ?? '').replace(/\s+/g, ' ');
      if (out.length > READ_LIMIT) cut = true;
      return;
    }
    if (node.nodeType !== 1 || skipped(node)) return;
    const block = !String(getComputedStyle(node).display).startsWith('inline');
    if (block) out += '\n';
    for (const child of node.childNodes) walk(child);
    if (block) out += '\n';
  };

  let selection = '';
  const active = document.activeElement;
  const inField = Boolean(active && (SKIP.has(String(active.tagName).toUpperCase()) || active.isContentEditable));
  const sel = window.getSelection?.();
  if (sel && !sel.isCollapsed && !inField) {
    let clean = true;
    for (let i = 0; i < sel.rangeCount; i += 1) {
      const root = sel.getRangeAt(i).commonAncestorContainer;
      const host = root.nodeType === 1 ? root : root.parentElement;
      if (host?.closest?.(FIELD)) clean = false;
    }
    if (clean) selection = sel.toString();
  }

  let text = '';
  if (!selection.trim() && document.body) {
    walk(document.body);
    text = out.split('\n').map((line) => line.trim()).filter(Boolean).join('\n');
  }
  return { url: location.href, title: document.title, selection, text, truncated: cut };
}
