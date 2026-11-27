// The journal of what an agent did in a lent tab: one entry per action, kept in memory only (nothing is
// written to disk or sent anywhere), capped and purged. Pure: no chrome.* here, so it is tested alone.
//
// An entry never holds what the agent typed or what a field contained. The text of a `type` is counted, not
// kept; the value a field had before is kept in `undo` (memory, never exported) and only for a field that is
// neither a password nor a payment field.

export const MAX_ENTRIES = 100;
/** One capture is a small JPEG: a bigger one is dropped rather than stored. */
export const MAX_THUMB_CHARS = 40_000;
/** All captures together: the oldest ones are dropped first. */
export const MAX_THUMBS_CHARS = 1_200_000;
export const MAX_AGE_MS = 24 * 60 * 60 * 1000;
/** A field value longer than this is not remembered: the step is then explained, not undone. */
export const MAX_PREV_CHARS = 5_000;

/** Actions that change nothing on the page: they are in the journal, and are never what "undo" targets. */
export const READ_ONLY = new Set(['snapshot', 'screenshot', 'wait_for', 'scroll']);
/** Actions worth a capture of the result. */
export const SHOWN = new Set(['navigate', 'click', 'type', 'press', 'scroll']);

/** An address without its query and fragment (they can carry tokens): what the journal and the report show. */
export function safeUrl(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'http:' || u.protocol === 'https:' ? `${u.origin}${u.pathname}` : '';
  } catch {
    return '';
  }
}
const sameUrl = (a, b) => { try { const x = new URL(a); const y = new URL(b); x.hash = ''; y.hash = ''; return x.href === y.href; } catch { return false; } };

export function createJournal({ now = Date.now, onChange = () => {} } = {}) {
  let list = [];
  let seq = 0;

  const trim = () => {
    const cutoff = now() - MAX_AGE_MS;
    list = list.filter((e) => e.at >= cutoff).slice(-MAX_ENTRIES);
    let total = list.reduce((n, e) => n + (e.thumb?.length ?? 0), 0);
    for (const e of list) {
      if (total <= MAX_THUMBS_CHARS) break;
      if (e.thumb) { total -= e.thumb.length; e.thumb = null; }
    }
  };

  return {
    /**
     * entry: { tab, action, ok, error?, target?, urlBefore, urlAfter, thumb?, undo? }.
     * `undo`: null (nothing changed), { kind: 'back' }, { kind: 'value', key, value } or { kind: 'none', reason }.
     */
    record(entry) {
      const stored = {
        id: `s${++seq}`, at: now(), tab: entry.tab, action: entry.action, ok: entry.ok !== false, error: entry.error ?? null,
        target: entry.target ?? {}, urlBefore: safeUrl(entry.urlBefore), urlAfter: safeUrl(entry.urlAfter),
        rawBefore: entry.urlBefore ?? '', rawAfter: entry.urlAfter ?? '',
        thumb: typeof entry.thumb === 'string' && entry.thumb.length <= MAX_THUMB_CHARS ? entry.thumb : null,
        undo: entry.ok === false || READ_ONLY.has(entry.action) ? null : entry.undo === undefined ? { kind: 'none', reason: 'irreversible' } : entry.undo,
        undone: false,
      };
      list.push(stored);
      trim();
      onChange(stored);
      return stored.id;
    },
    entries: () => list.slice(),
    get: (id) => list.find((e) => e.id === id) ?? null,
    markUndone(id) { const e = list.find((x) => x.id === id); if (e) { e.undone = true; e.undo = null; onChange(e); } },
    /** Empties the journal and its captures. */
    clear() { list = []; onChange(null); },
    purge() { trim(); onChange(null); },
  };
}

/**
 * What "undo the last step" would do: the last step that changed something and was not undone.
 * -> null (nothing to undo) | { entry, blocked: reason } (it cannot be undone) | { entry, undo }.
 */
export function planUndo(entries) {
  for (let i = entries.length - 1; i >= 0; i -= 1) {
    const e = entries[i];
    if (e.undone || !e.undo) continue;
    return e.undo.kind === 'none' ? { entry: e, blocked: e.undo.reason } : { entry: e, undo: e.undo };
  }
  return null;
}

/** Whether the tab is still where the step left it (so that going back means undoing it, not something else). */
export function stillThere(entry, currentUrl) {
  return sameUrl(entry.rawAfter, currentUrl);
}

/** What a navigation or click undo needs: the step moved the tab to another page. */
export const moved = (before, after) => !!before && !!after && !sameUrl(before, after);

// ---- the report: Markdown + captures, as one store-only ZIP, built locally ----

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
export function crc32(bytes) {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** files: [{ name, bytes: Uint8Array }] -> Uint8Array of a ZIP archive (no compression: JPEGs do not shrink). */
export function zip(files, when = new Date()) {
  const enc = new TextEncoder();
  const date = ((Math.max(when.getFullYear(), 1980) - 1980) << 9) | ((when.getMonth() + 1) << 5) | when.getDate();
  const time = (when.getHours() << 11) | (when.getMinutes() << 5) | (when.getSeconds() >> 1);
  const parts = [];
  const central = [];
  let offset = 0;
  const u16 = (v) => [v & 255, (v >>> 8) & 255];
  const u32 = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
  for (const f of files) {
    const name = enc.encode(f.name);
    const crc = crc32(f.bytes);
    // Bit 11: the name is UTF-8.
    const head = Uint8Array.from([0x50, 0x4b, 3, 4, ...u16(20), ...u16(0x800), ...u16(0), ...u16(time), ...u16(date), ...u32(crc), ...u32(f.bytes.length), ...u32(f.bytes.length), ...u16(name.length), ...u16(0)]);
    parts.push(head, name, f.bytes);
    central.push(Uint8Array.from([0x50, 0x4b, 1, 2, ...u16(20), ...u16(20), ...u16(0x800), ...u16(0), ...u16(time), ...u16(date), ...u32(crc), ...u32(f.bytes.length), ...u32(f.bytes.length), ...u16(name.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(offset)]), name);
    offset += head.length + name.length + f.bytes.length;
  }
  const size = central.reduce((n, p) => n + p.length, 0);
  const end = Uint8Array.from([0x50, 0x4b, 5, 6, ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(size), ...u32(offset), ...u16(0)]);
  const all = [...parts, ...central, end];
  const out = new Uint8Array(all.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of all) { out.set(p, at); at += p.length; }
  return out;
}

const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const two = (n) => String(n).padStart(2, '0');
const stamp = (ms) => { const d = new Date(ms); return `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`; };

/**
 * The report of a sequence: `words(entry)` gives the one-line description of a step (already translated),
 * `labels` the few fixed words. Returns { name, files } ready for `zip`. Typed text and field values are not in it.
 */
export function buildReport(entries, { agent, words, labels, now = Date.now }) {
  const enc = new TextEncoder();
  const files = [];
  const day = new Date(now());
  const lines = [`# ${labels.title(agent)}`, '', `${labels.generated}: ${day.getFullYear()}-${two(day.getMonth() + 1)}-${two(day.getDate())} ${stamp(now())}`, `${labels.privacy}`, ''];
  entries.forEach((e, i) => {
    const n = two(i + 1);
    lines.push(`## ${i + 1}. ${words(e)}`, '', `- ${labels.at}: ${stamp(e.at)}`);
    if (!e.ok) lines.push(`- ${labels.failed}: ${e.error ?? ''}`);
    if (e.undone) lines.push(`- ${labels.undone}`);
    if (e.urlBefore) lines.push(`- ${labels.before}: ${e.urlBefore}`);
    if (e.urlAfter && e.urlAfter !== e.urlBefore) lines.push(`- ${labels.after}: ${e.urlAfter}`);
    if (e.thumb) {
      files.push({ name: `captures/step-${n}.jpg`, bytes: b64(e.thumb) });
      lines.push('', `![${labels.capture} ${i + 1}](captures/step-${n}.jpg)`);
    }
    lines.push('');
  });
  files.unshift({ name: 'report.md', bytes: enc.encode(lines.join('\n')) });
  const d = `${day.getFullYear()}${two(day.getMonth() + 1)}${two(day.getDate())}-${two(day.getHours())}${two(day.getMinutes())}`;
  return { name: `timon-${agent.replace(/[^\w-]+/g, '_')}-${d}.zip`, files };
}
