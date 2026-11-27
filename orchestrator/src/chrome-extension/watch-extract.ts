/**
 * What a page watch reads and how it compares: pure functions, no network, no
 * database.
 *
 *  - `readFromHtml` finds the watched value in a page the daemon fetched itself
 *    (a small tolerant HTML reader and a small selector matcher: the daemon has
 *    no browser, and the project takes no dependency for it);
 *  - `parsePrice` turns "1 299,99 €" or "$1,299.99" into a number;
 *  - `evaluate` decides, from the previous and the new reading, whether the
 *    condition the person chose has just come true.
 *
 * A page that builds itself with JavaScript, or sits behind a login, cannot be
 * read here: the watch is then checked in the person's own Chrome (see
 * `extensions/chrome/src/watch/`), which posts the same kind of reading.
 */
import { createHash } from 'node:crypto';

export const WATCH_TARGETS = ['page', 'element', 'price'] as const;
export type WatchTarget = (typeof WATCH_TARGETS)[number];
export const WATCH_CONDITIONS = ['change', 'below', 'contains', 'not_contains'] as const;
export type WatchCondition = (typeof WATCH_CONDITIONS)[number];

/** Most characters of a page's text kept for a comparison (the rest is ignored, never stored). */
export const TEXT_MAX = 200_000;
/** Most characters of a reading kept in the history. */
export const EXCERPT_MAX = 300;
/** Most bytes the daemon reads from a page. */
export const HTML_MAX_BYTES = 2 * 1024 * 1024;
const NODES_MAX = 60_000;

// ── HTML ──────────────────────────────────────────────────────────────────

type HtmlNode = { tag: string; attrs: Record<string, string>; parent: HtmlNode | null; children: Array<HtmlNode | string> };

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
/** Content that is never text on screen. */
const RAW = new Set(['script', 'style', 'noscript', 'template', 'svg', 'head']);
const TOKEN_RE = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<(\/?)([a-zA-Z][\w:-]*)((?:\s+[^\s"'<>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'<>=`]+))?)*)\s*(\/?)>|<[!?][^>]*>|[^<]+|</g;
const ATTR_RE = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>=`]+)))?/g;

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', euro: '€', pound: '£', yen: '¥', dollar: '$' };
export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, name: string) => {
    if (name[0] === '#') {
      const code = name[1]!.toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    }
    return ENTITIES[name.toLowerCase()] ?? whole;
  });
}

function parseAttrs(source: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  for (const m of source.matchAll(ATTR_RE)) {
    const name = m[1]!.toLowerCase();
    if (!(name in attrs)) attrs[name] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? '');
  }
  return attrs;
}

/** A tolerant tree of the page: unclosed and stray tags never throw, a closing tag pops to its opener or is dropped. */
export function parseHtml(html: string): HtmlNode {
  const root: HtmlNode = { tag: '#root', attrs: {}, parent: null, children: [] };
  let current = root;
  let count = 0;
  let rawUntil: string | null = null;
  for (const match of html.matchAll(TOKEN_RE)) {
    const [token, closing, rawTag, attrSource, selfClosing] = match;
    if (++count > NODES_MAX) break;
    if (rawUntil) {
      // Inside a script or style: only its own closing tag ends it.
      if (closing && rawTag!.toLowerCase() === rawUntil) { rawUntil = null; current = current.parent ?? root; }
      continue;
    }
    if (!rawTag) {
      if (token.startsWith('<!--') || token.startsWith('<!') || token.startsWith('<?') || token === '<') continue;
      current.children.push(token);
      continue;
    }
    const tag = rawTag.toLowerCase();
    if (closing) {
      for (let node: HtmlNode | null = current; node && node !== root; node = node.parent) {
        if (node.tag === tag) { current = node.parent ?? root; break; }
      }
      continue;
    }
    const node: HtmlNode = { tag, attrs: parseAttrs(attrSource ?? ''), parent: current, children: [] };
    current.children.push(node);
    if (VOID.has(tag) || selfClosing) continue;
    current = node;
    if (RAW.has(tag) && tag !== 'head') rawUntil = tag;
  }
  return root;
}

/** The text a person would read in this node, whitespace collapsed. */
export function textOf(node: HtmlNode | string): string {
  const parts: string[] = [];
  const walk = (n: HtmlNode | string): void => {
    if (typeof n === 'string') { parts.push(decodeEntities(n)); return; }
    if (RAW.has(n.tag) && n.tag !== 'head') return;
    if (n.tag === 'head') return;
    for (const child of n.children) walk(child);
    // A block ends a word: "a</div><div>b" is not "ab".
    parts.push(' ');
  };
  walk(node);
  return parts.join('').replace(/\s+/g, ' ').trim();
}

// ── Selectors ─────────────────────────────────────────────────────────────

type Compound = { tag?: string; id?: string; classes: string[]; attrs: Array<{ name: string; value?: string }>; nth?: number };
type Step = { compound: Compound; combinator: ' ' | '>' };

const IDENT = '[\\w-]+';
const COMPOUND_RE = new RegExp(`^(?:(${IDENT}|\\*))?((?:#${IDENT}|\\.${IDENT}|\\[[^\\]]+\\]|:nth-of-type\\(\\d+\\))*)$`);
const PART_RE = new RegExp(`#(${IDENT})|\\.(${IDENT})|\\[\\s*([\\w:-]+)\\s*(?:=\\s*(?:"([^"]*)"|'([^']*)'|([^\\]\\s]+)))?\\s*\\]|:nth-of-type\\((\\d+)\\)`, 'g');

export const SELECTOR_MAX = 400;

/** Splits on spaces outside brackets and quotes; '>' stands alone. */
function splitSelector(text: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let quote = '';
  let depth = 0;
  for (const ch of text) {
    if (quote) { if (ch === quote) quote = ''; current += ch; continue; }
    if (ch === '"' || ch === "'") { quote = ch; current += ch; continue; }
    if (ch === '[') depth++;
    if (ch === ']') depth = Math.max(0, depth - 1);
    if (depth === 0 && (/\s/.test(ch) || ch === '>')) {
      if (current) tokens.push(current);
      current = '';
      if (ch === '>') tokens.push('>');
      continue;
    }
    current += ch;
  }
  if (current) tokens.push(current);
  return tokens;
}

/** Null when the selector is outside the supported subset: tag, #id, .class, [attr], [attr=value], :nth-of-type(n), with ' ' and '>'. */
export function parseSelector(selector: string): Step[] | null {
  const text = selector.trim();
  if (!text || text.length > SELECTOR_MAX) return null;
  const tokens = splitSelector(text);
  const steps: Step[] = [];
  let combinator: ' ' | '>' = ' ';
  for (const token of tokens) {
    if (token === '>') { combinator = '>'; continue; }
    const m = COMPOUND_RE.exec(token);
    if (!m) return null;
    const compound: Compound = { classes: [], attrs: [] };
    if (m[1] && m[1] !== '*') compound.tag = m[1].toLowerCase();
    for (const p of (m[2] ?? '').matchAll(PART_RE)) {
      if (p[1]) compound.id = p[1];
      else if (p[2]) compound.classes.push(p[2]);
      else if (p[3]) compound.attrs.push({ name: p[3].toLowerCase(), ...(p[4] ?? p[5] ?? p[6] ? { value: p[4] ?? p[5] ?? p[6]! } : {}) });
      else if (p[7]) compound.nth = Number(p[7]);
    }
    steps.push({ compound, combinator });
    combinator = ' ';
  }
  return steps.length ? steps : null;
}

function matchesCompound(node: HtmlNode, c: Compound): boolean {
  if (c.tag && node.tag !== c.tag) return false;
  if (c.id && node.attrs.id !== c.id) return false;
  if (c.classes.length) {
    const have = (node.attrs.class ?? '').split(/\s+/);
    if (!c.classes.every((k) => have.includes(k))) return false;
  }
  for (const a of c.attrs) {
    if (!(a.name in node.attrs)) return false;
    if (a.value !== undefined && node.attrs[a.name] !== a.value) return false;
  }
  if (c.nth !== undefined) {
    const siblings = (node.parent?.children ?? []).filter((n): n is HtmlNode => typeof n !== 'string' && n.tag === node.tag);
    if (siblings.indexOf(node) + 1 !== c.nth) return false;
  }
  return true;
}

function matchesFrom(node: HtmlNode, steps: Step[], index: number): boolean {
  const step = steps[index]!;
  if (!matchesCompound(node, step.compound)) return false;
  if (index === 0) return true;
  if (step.combinator === '>') return node.parent !== null && node.parent.tag !== '#root' && matchesFrom(node.parent, steps, index - 1);
  for (let up = node.parent; up && up.tag !== '#root'; up = up.parent) if (matchesFrom(up, steps, index - 1)) return true;
  return false;
}

/** The first element, in document order, the selector matches. */
export function queryFirst(root: HtmlNode, selector: string): HtmlNode | null {
  const steps = parseSelector(selector);
  if (!steps) return null;
  const last = steps.length - 1;
  const walk = (node: HtmlNode): HtmlNode | null => {
    for (const child of node.children) {
      if (typeof child === 'string') continue;
      if (matchesFrom(child, steps, last)) return child;
      const found = walk(child);
      if (found) return found;
    }
    return null;
  };
  return walk(root);
}

/** What an element shows: its text, or its `content` for a `<meta>` (a price is often only there). */
export function valueOfElement(node: HtmlNode): string {
  if (node.tag === 'meta') return (node.attrs.content ?? '').replace(/\s+/g, ' ').trim();
  return textOf(node);
}

// ── Reading ───────────────────────────────────────────────────────────────

export type Reading = { found: true; text: string } | { found: false };

/** The watched text of a fetched page: the whole page, or the element the selector points at. Null: the selector is not supported. */
export function readFromHtml(html: string, target: WatchTarget, selector: string | null): Reading | null {
  const root = parseHtml(html);
  if (target === 'page' || !selector) {
    const body = (function find(n: HtmlNode): HtmlNode | null {
      for (const c of n.children) {
        if (typeof c === 'string') continue;
        if (c.tag === 'body') return c;
        const inner = find(c);
        if (inner) return inner;
      }
      return null;
    })(root);
    const text = textOf(body ?? root).slice(0, TEXT_MAX);
    return { found: true, text };
  }
  if (!parseSelector(selector)) return null;
  const node = queryFirst(root, selector);
  return node ? { found: true, text: valueOfElement(node).slice(0, TEXT_MAX) } : { found: false };
}

// ── Prices ────────────────────────────────────────────────────────────────

/**
 * The first amount in a text, as a number. Handles "1 299,99 €", "$1,299.99", "1.299,99", "12,5": the LAST
 * separator is the decimal one, unless it is the only kind, appears once and is followed by exactly three digits.
 */
export function parsePrice(text: string): number | null {
  const m = /\d[\d\s  .,']*/.exec(text);
  if (!m) return null;
  let raw = m[0].replace(/[\s  ']/g, '').replace(/[.,]+$/, '');
  if (!raw) return null;
  const last = Math.max(raw.lastIndexOf('.'), raw.lastIndexOf(','));
  if (last !== -1) {
    const decimals = raw.length - last - 1;
    const sep = raw[last]!;
    const kinds = new Set(raw.match(/[.,]/g));
    // Both kinds present: the last one is the decimal point. One kind: repeated or followed by three digits it groups thousands ("1,299", "1.299.000").
    const isDecimal = kinds.size > 1 || (raw.split(sep).length === 2 && decimals !== 3);
    raw = isDecimal ? `${raw.slice(0, last).replace(/[.,]/g, '')}.${raw.slice(last + 1)}` : raw.replace(/[.,]/g, '');
  }
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

// ── Comparison ────────────────────────────────────────────────────────────

export const normalize = (text: string): string => text.replace(/\s+/g, ' ').trim();
export const fingerprint = (text: string): string => createHash('sha256').update(normalize(text)).digest('hex').slice(0, 16);
export const excerptOf = (text: string): string => {
  const flat = normalize(text);
  return flat.length > EXCERPT_MAX ? `${flat.slice(0, EXCERPT_MAX - 1)}…` : flat;
};

export type WatchSpec = { target: WatchTarget; condition: WatchCondition; value: string | null };
export type Previous = { fingerprint: string | null; met: boolean | null };
export type Verdict = {
  /** The condition is true now (always false for a `change`, which compares). */
  met: boolean;
  /** The person must be told: a change, or a condition that just became true. */
  triggered: boolean;
  /** The amount read, for a price or a `below` condition. */
  number: number | null;
};

/**
 * Whether this reading must alert. A `change` fires on every different reading after the first (the first is the baseline).
 * The other conditions fire when they BECOME true, so a price that stays low does not alert every fifteen minutes;
 * a condition already true at the first reading fires at once.
 */
export function evaluate(spec: WatchSpec, text: string, previous: Previous): Verdict {
  const number = spec.target === 'price' || spec.condition === 'below' ? parsePrice(text) : null;
  if (spec.condition === 'change') {
    const now = fingerprint(text);
    return { met: false, triggered: previous.fingerprint !== null && previous.fingerprint !== now, number };
  }
  let met: boolean;
  if (spec.condition === 'below') {
    const limit = Number((spec.value ?? '').replace(',', '.'));
    met = number !== null && Number.isFinite(limit) && number < limit;
  } else {
    const needle = normalize(spec.value ?? '').toLowerCase();
    const has = needle !== '' && normalize(text).toLowerCase().includes(needle);
    met = spec.condition === 'contains' ? has : !has;
  }
  return { met, triggered: met && previous.met !== true, number };
}
