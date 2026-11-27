// A small, safe subset of Markdown for the agents' answers: headings, paragraphs, bold, italic, inline code,
// fenced code, lists, quotes and http(s) links. It parses to plain data; the panel turns that data into DOM
// nodes with createElement and text nodes, so an answer can never inject markup (no innerHTML anywhere).
// Tables are drawn as a scrollable table. Anything it does not know (images, raw HTML) stays visible as the text it is.

/** An http(s) address, or null: a `javascript:` or `data:` link is shown as plain text. */
export const safeHref = (value) => {
  if (typeof value !== 'string' || !/^https?:\/\//i.test(value)) return null;
  try { return new URL(value).href; } catch { return null; }
};

const INLINE = /`([^`\n]+)`|\*\*([^*\n]+?)\*\*|(?<![\w*])\*([^*\s][^*\n]*?)\*(?![\w*])|(?<!\w)_([^_\s][^_\n]*?)_(?!\w)|\[([^\]\n]+)\]\(([^)\s]+)\)|(https?:\/\/[^\s<>]*[^\s<>.,;:!?)"'])/g;

/** Inline nodes: { t: 'text', v } | { t: 'code', v } | { t: 'strong'|'em', c: nodes } | { t: 'link', href, c: nodes }. */
export function parseInline(src) {
  const nodes = [];
  let last = 0;
  for (const m of src.matchAll(INLINE)) {
    if (m.index > last) nodes.push({ t: 'text', v: src.slice(last, m.index) });
    last = m.index + m[0].length;
    if (m[1] !== undefined) nodes.push({ t: 'code', v: m[1] });
    else if (m[2] !== undefined) nodes.push({ t: 'strong', c: parseInline(m[2]) });
    else if (m[3] !== undefined) nodes.push({ t: 'em', c: parseInline(m[3]) });
    else if (m[4] !== undefined) nodes.push({ t: 'em', c: parseInline(m[4]) });
    else if (m[5] !== undefined) {
      const href = safeHref(m[6]);
      nodes.push(href ? { t: 'link', href, c: parseInline(m[5]) } : { t: 'text', v: m[0] });
    } else {
      const href = safeHref(m[7]);
      nodes.push(href ? { t: 'link', href, c: [{ t: 'text', v: m[7] }] } : { t: 'text', v: m[7] });
    }
  }
  if (last < src.length) nodes.push({ t: 'text', v: src.slice(last) });
  return nodes;
}

const FENCE = /^\s*```/;
const HEADING = /^(#{1,4})\s+(.*)$/;
const RULE = /^\s*([-*_])(\s*\1){2,}\s*$/;
const BULLET = /^\s*[-*+]\s+(.*)$/;
const NUMBERED = /^\s*\d+[.)]\s+(.*)$/;
const QUOTE = /^\s*>\s?(.*)$/;
const SEPARATOR = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;

/** Cells of one table row: the edge pipes dropped, `\|` kept inside a cell, `<br>` read as a line break. */
export function splitRow(line) {
  const cells = [];
  let cur = '';
  const body = line.trim();
  for (let i = 0; i < body.length; i += 1) {
    if (body[i] === '\\' && body[i + 1] === '|') { cur += '|'; i += 1; } else if (body[i] === '|') { cells.push(cur); cur = ''; } else cur += body[i];
  }
  cells.push(cur);
  if (body.startsWith('|')) cells.shift();
  if (body.endsWith('|') && !body.endsWith('\\|') && cells.length) cells.pop();
  return cells.map((c) => c.trim().replace(/<br\s*\/?>/gi, '\n'));
}

// A table starts at a header row that has a pipe, followed by a separator row (---|---).
const isTableStart = (lines, i) => lines[i].includes('|') && i + 1 < lines.length && lines[i + 1].includes('-') && SEPARATOR.test(lines[i + 1]) && lines[i + 1].includes('|');
const startsBlock = (line) => FENCE.test(line) || HEADING.test(line) || RULE.test(line) || BULLET.test(line) || NUMBERED.test(line) || QUOTE.test(line);

/**
 * Blocks: { t: 'heading', level, c } | { t: 'p', c } | { t: 'ul'|'ol', items: [nodes] } | { t: 'quote', c } |
 * { t: 'code', v } | { t: 'rule' } | { t: 'table', head: [string], rows: [[string]], align: ['left'|'center'|'right'|''] }
 * (cells stay raw text here: `inlineText` and `renderMarkdown` read them). A code fence still open (an answer being written) runs to the end.
 */
export function parseMarkdown(text) {
  const lines = String(text ?? '').replace(/\r\n?/g, '\n').split('\n');
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i += 1; continue; }
    if (FENCE.test(line)) {
      const body = [];
      i += 1;
      while (i < lines.length && !FENCE.test(lines[i])) { body.push(lines[i]); i += 1; }
      i += 1;
      blocks.push({ t: 'code', v: body.join('\n') });
      continue;
    }
    if (isTableStart(lines, i)) {
      const head = splitRow(line);
      const align = splitRow(lines[i + 1]).map((c) => (c.startsWith(':') && c.endsWith(':') ? 'center' : c.endsWith(':') ? 'right' : c.startsWith(':') ? 'left' : ''));
      const rows = [];
      i += 2;
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
        const cells = splitRow(lines[i]);
        // A row is as wide as the header: short rows are padded, long ones cut.
        rows.push(head.map((_, c) => cells[c] ?? ''));
        i += 1;
      }
      blocks.push({ t: 'table', head, rows, align });
      continue;
    }
    const heading = HEADING.exec(line);
    if (heading) { blocks.push({ t: 'heading', level: heading[1].length, c: parseInline(heading[2].trim()) }); i += 1; continue; }
    if (RULE.test(line)) { blocks.push({ t: 'rule' }); i += 1; continue; }
    const list = BULLET.test(line) ? BULLET : NUMBERED.test(line) ? NUMBERED : null;
    if (list) {
      const items = [];
      while (i < lines.length && list.test(lines[i])) { items.push(parseInline(list.exec(lines[i])[1])); i += 1; }
      blocks.push({ t: list === BULLET ? 'ul' : 'ol', items });
      continue;
    }
    if (QUOTE.test(line)) {
      const body = [];
      while (i < lines.length && QUOTE.test(lines[i])) { body.push(QUOTE.exec(lines[i])[1]); i += 1; }
      blocks.push({ t: 'quote', c: parseInline(body.join('\n')) });
      continue;
    }
    const body = [];
    while (i < lines.length && lines[i].trim() && !(body.length && (startsBlock(lines[i]) || isTableStart(lines, i)))) { body.push(lines[i]); i += 1; }
    blocks.push({ t: 'p', c: parseInline(body.join('\n')) });
  }
  return blocks;
}

/** The text of inline nodes without their markup (for the exports). */
export function inlineText(nodes) {
  return nodes.map((n) => (n.t === 'text' || n.t === 'code' ? n.v : inlineText(n.c))).join('');
}

/**
 * Builds the DOM nodes of an answer. `doc` is the document (injected so the tree is testable); only
 * createElement, createTextNode and setAttribute are used: no string ever becomes markup.
 */
export function renderMarkdown(text, doc = document) {
  const make = (tag, ...kids) => { const n = doc.createElement(tag); n.append(...kids); return n; };
  const inline = (nodes) => nodes.map((n) => {
    if (n.t === 'text') return doc.createTextNode(n.v);
    if (n.t === 'code') return make('code', doc.createTextNode(n.v));
    if (n.t === 'link') {
      const a = make('a', ...inline(n.c));
      a.setAttribute('href', n.href);
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener noreferrer');
      return a;
    }
    return make(n.t, ...inline(n.c));
  });
  return parseMarkdown(text).map((b) => {
    if (b.t === 'heading') return make(`h${Math.min(b.level + 2, 6)}`, ...inline(b.c));
    if (b.t === 'p') return make('p', ...inline(b.c));
    if (b.t === 'quote') return make('blockquote', ...inline(b.c));
    if (b.t === 'code') return make('pre', make('code', doc.createTextNode(b.v)));
    if (b.t === 'table') {
      const cell = (tag, raw, c) => {
        const n = make(tag, ...inline(parseInline(raw)));
        if (b.align[c]) n.style.setProperty('text-align', b.align[c]);
        return n;
      };
      const table = make('table', make('thead', make('tr', ...b.head.map((h, c) => cell('th', h, c)))),
        make('tbody', ...b.rows.map((r) => make('tr', ...r.map((v, c) => cell('td', v, c))))));
      // A wide table scrolls sideways inside its box instead of widening the panel.
      const wrap = make('div', table);
      wrap.className = 'md-table';
      wrap.setAttribute('tabindex', '0');
      wrap.setAttribute('role', 'region');
      return wrap;
    }
    if (b.t === 'rule') { const r = make('div'); r.className = 'md-gap'; r.setAttribute('aria-hidden', 'true'); return r; }
    return make(b.t, ...b.items.map((item) => make('li', ...inline(item))));
  });
}
