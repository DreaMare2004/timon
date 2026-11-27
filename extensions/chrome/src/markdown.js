// A small, safe subset of Markdown for the agents' answers: headings, paragraphs, bold, italic, inline code,
// fenced code, lists, quotes and http(s) links. It parses to plain data; the panel turns that data into DOM
// nodes with createElement and text nodes, so an answer can never inject markup (no innerHTML anywhere).
// Anything it does not know (tables, images, raw HTML) stays visible as the text it is.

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
const startsBlock = (line) => FENCE.test(line) || HEADING.test(line) || RULE.test(line) || BULLET.test(line) || NUMBERED.test(line) || QUOTE.test(line);

/**
 * Blocks: { t: 'heading', level, c } | { t: 'p', c } | { t: 'ul'|'ol', items: [nodes] } | { t: 'quote', c } |
 * { t: 'code', v } | { t: 'rule' }. A code fence still open (an answer being written) runs to the end.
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
    while (i < lines.length && lines[i].trim() && !(body.length && startsBlock(lines[i]))) { body.push(lines[i]); i += 1; }
    blocks.push({ t: 'p', c: parseInline(body.join('\n')) });
  }
  return blocks;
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
    if (b.t === 'rule') { const r = make('div'); r.className = 'md-gap'; r.setAttribute('aria-hidden', 'true'); return r; }
    return make(b.t, ...b.items.map((item) => make('li', ...inline(item))));
  });
}
