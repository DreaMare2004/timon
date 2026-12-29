/**
 * Markdown to the markup of a platform, in pieces that respect its limit.
 *
 * The host writes Markdown; each adapter gives a `Dialect`. Text is parsed to
 * a small tree first, and a long message is cut in the tree, so a piece never
 * ends inside an open tag or code block. Everything runs in time proportional
 * to the text: it comes from a host and may be hostile.
 */
export type Dialect = {
  /** Escapes plain text for the platform. Must not shorten it. */
  text(value: string): string;
  strong(rendered: string): string;
  emphasis(rendered: string): string;
  strike(rendered: string): string;
  /** Raw content: the dialect escapes it. */
  code(value: string): string;
  codeBlock(value: string, language: string): string;
  /** `label` is rendered, `href` is raw and always http, https or mailto. */
  link(label: string, href: string): string;
  heading(rendered: string, level: number): string;
  quote(rendered: string): string;
  item(rendered: string, marker: string, depth: number): string;
};

type Span = { type: 'strong' | 'emphasis' | 'strike'; children: Inline[] };
type Inline =
  | { type: 'text' | 'code'; value: string }
  | { type: 'link'; href: string; children: Inline[] }
  | Span;

type Block =
  | { type: 'code'; value: string; language: string }
  | { type: 'paragraph' | 'quote'; children: Inline[] }
  | { type: 'heading'; children: Inline[]; level: number }
  | { type: 'item'; children: Inline[]; marker: string; depth: number };

const MAX_DEPTH = 6;
const MAX_HREF = 2_050;

/**
 * Renders `markdown` in pieces of `limit` UTF-16 units at most. `limit` must
 * leave room for the dialect's own markup (100 or more is always enough).
 */
export function renderMarkdown(markdown: string, dialect: Dialect, limit: number): string[] {
  const pieces: string[] = [];
  let current = '';
  let previous: Block | undefined;
  for (const block of parseBlocks(markdown)) {
    const separator = previous?.type === 'item' && block.type === 'item' ? '\n' : '\n\n';
    previous = block;
    const [first = '', ...others] = renderBlock(block, dialect, limit);
    if (current && others.length === 0 && current.length + separator.length + first.length <= limit) {
      current += separator + first;
      continue;
    }
    if (current) pieces.push(current);
    pieces.push(first, ...others);
    current = pieces.pop() ?? '';
  }
  if (current) pieces.push(current);
  return pieces.filter((piece) => piece.trim() !== '');
}

/**
 * Puts a zero-width space in every spelling of a mention that would wake a
 * whole place: `@everyone`, `@here`, `@channel`, `<!here>`, a role or a channel.
 */
export function blockMassMentions(value: string): string {
  return value
    .replace(/@(?=(?:everyone|here|channel)\b)/gi, '@\u200b')
    .replace(/<(?=!(?:everyone|here|channel|subteam)|@&|#[0-9CG])/gi, '<\u200b');
}

function render(block: Block, dialect: Dialect): string {
  const raw = (() => {
    switch (block.type) {
      case 'code':
        return dialect.codeBlock(block.value, block.language);
      case 'heading':
        return dialect.heading(renderInline(block.children, dialect), block.level);
      case 'quote':
        return dialect.quote(renderInline(block.children, dialect));
      case 'item':
        return dialect.item(renderInline(block.children, dialect), block.marker, block.depth);
      case 'paragraph':
        return renderInline(block.children, dialect);
    }
  })();
  // On the final markup, so that no formatting can hide a mention from it.
  return blockMassMentions(raw);
}

function renderInline(nodes: Inline[], dialect: Dialect): string {
  return nodes
    .map((node) => {
      switch (node.type) {
        case 'text':
          return dialect.text(node.value);
        case 'code':
          return dialect.code(node.value);
        case 'link':
          return dialect.link(renderInline(node.children, dialect), node.href);
        default:
          return dialect[node.type](renderInline(node.children, dialect));
      }
    })
    .join('');
}

// --- Cutting -------------------------------------------------------------

/** One piece when the block fits, otherwise as many as it takes. */
function renderBlock(whole: Block, dialect: Dialect, limit: number): string[] {
  // Escaping only lengthens: a block longer than the limit is not even rendered.
  let plain = whole.type === 'code' ? whole.value : plainText(whole.children);
  const complete = plain.length <= limit ? render(whole, dialect) : '';
  if (plain.length <= limit && complete.length <= limit) return [complete];

  // An address cannot be cut: one that leaves no room is given up.
  const tight = whole.type !== 'code' && longestHref(whole.children) > limit / 2;
  let block = tight ? { ...whole, children: withoutLinks(whole.children) } : whole;
  const pieces: string[] = [];
  while (plain !== '') {
    let low = 1;
    let high = Math.min(limit, plain.length);
    while (low < high) {
      const middle = Math.ceil((low + high) / 2);
      if (render(headOf(block, middle), dialect).length <= limit) low = middle;
      else high = middle - 1;
    }
    const cut = low === plain.length ? low : goodCut(plain, low);
    pieces.push(render(headOf(block, cut), dialect));
    const skipped = block.type === 'code' && plain[cut] === '\n' ? 1 : 0;
    block = tailOf(block, cut + skipped);
    plain = plain.slice(cut + skipped);
  }
  return pieces;
}

function headOf(block: Block, position: number): Block {
  if (block.type === 'code') return { ...block, value: block.value.slice(0, position) };
  return { ...block, children: takeInline(block.children, position) };
}

function tailOf(block: Block, position: number): Block {
  if (block.type === 'code') return { ...block, value: block.value.slice(position) };
  const children = dropInline(block.children, position);
  return block.type === 'item' ? { ...block, children, marker: '' } : { ...block, children };
}

/** The best place to cut at or before `position`: a line, a word, a character. */
function goodCut(plain: string, position: number): number {
  const window = plain.slice(0, position + 1);
  const line = window.lastIndexOf('\n');
  if (line > position / 2) return line;
  const word = window.lastIndexOf(' ');
  if (word > position / 2) return word;
  const code = plain.charCodeAt(position - 1);
  return position > 1 && code >= 0xd800 && code <= 0xdbff ? position - 1 : position;
}

function longestHref(nodes: Inline[]): number {
  return nodes.reduce((longest, node) => {
    if ('value' in node) return longest;
    return Math.max(longest, node.type === 'link' ? node.href.length : 0, longestHref(node.children));
  }, 0);
}

function withoutLinks(nodes: Inline[]): Inline[] {
  return nodes.flatMap((node) => {
    if ('value' in node) return [node];
    const children = withoutLinks(node.children);
    return node.type === 'link' ? children : [{ ...node, children }];
  });
}

function plainText(nodes: Inline[]): string {
  return nodes.map((node) => ('value' in node ? node.value : plainText(node.children))).join('');
}

function lengthOf(node: Inline): number {
  return 'value' in node ? node.value.length : node.children.reduce((sum, child) => sum + lengthOf(child), 0);
}

/** The first `length` characters. Reads no further. */
function takeInline(nodes: Inline[], length: number): Inline[] {
  const taken: Inline[] = [];
  let left = length;
  for (const node of nodes) {
    if (left <= 0) break;
    if ('value' in node) taken.push(node.value.length <= left ? node : { ...node, value: node.value.slice(0, left) });
    else taken.push({ ...node, children: takeInline(node.children, left) });
    left -= lengthOf(node);
  }
  return taken;
}

/** What `takeInline` leaves. */
function dropInline(nodes: Inline[], length: number): Inline[] {
  let left = length;
  for (const [index, node] of nodes.entries()) {
    const size = lengthOf(node);
    if (size <= left) {
      left -= size;
      continue;
    }
    if (left === 0) return nodes.slice(index);
    const rest = 'value' in node ? { ...node, value: node.value.slice(left) } : { ...node, children: dropInline(node.children, left) };
    return [rest, ...nodes.slice(index + 1)];
  }
  return [];
}

// --- Blocks --------------------------------------------------------------

function parseBlocks(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  const flush = () => {
    if (paragraph.length > 0) blocks.push({ type: 'paragraph', children: parseInline(paragraph.join('\n')) });
    paragraph = [];
  };

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    const fence = /^ {0,3}(`{3,}|~{3,})\s*([\w+#.-]{0,32})[^`]*$/.exec(line);
    if (fence) {
      flush();
      const mark = fence[1] ?? '';
      const body: string[] = [];
      for (index += 1; index < lines.length; index += 1) {
        const inner = lines[index] ?? '';
        const trimmed = inner.trim();
        if (trimmed.length >= mark.length && trimmed === (mark[0] ?? '').repeat(trimmed.length)) break;
        body.push(inner);
      }
      if (body.length > 0) blocks.push({ type: 'code', value: body.join('\n'), language: fence[2] ?? '' });
      continue;
    }
    if (line.startsWith('|') && isTableRule(lines[index + 1] ?? '')) {
      // No platform has tables: keep the columns readable in a fixed font.
      flush();
      const rows: string[] = [];
      for (; lines[index]?.startsWith('|'); index += 1) rows.push(lines[index] ?? '');
      index -= 1;
      blocks.push({ type: 'code', value: rows.join('\n'), language: '' });
      continue;
    }
    const heading = /^(#{1,6})\s+(\S.*)$/.exec(line);
    if (heading) {
      flush();
      blocks.push({ type: 'heading', level: (heading[1] ?? '').length, children: parseInline(heading[2] ?? '') });
      continue;
    }
    if (line.startsWith('>')) {
      flush();
      const quoted: string[] = [];
      for (; lines[index]?.startsWith('>'); index += 1) quoted.push((lines[index] ?? '').replace(/^>+ ?/, ''));
      index -= 1;
      blocks.push({ type: 'quote', children: parseInline(quoted.join('\n')) });
      continue;
    }
    const item = /^(\s{0,32})([-*+]|\d{1,9}[.)])\s+(\S.*)$/.exec(line);
    if (item && !isRule(line)) {
      flush();
      const marker = item[2] ?? '';
      blocks.push({
        type: 'item',
        depth: Math.floor((item[1] ?? '').replaceAll('\t', '    ').length / 2),
        marker: /^\d/.test(marker) ? marker : '•',
        children: parseInline(item[3] ?? ''),
      });
      continue;
    }
    if (line.trim() === '' || isRule(line)) flush();
    else paragraph.push(line);
  }
  flush();
  return blocks;
}

function isTableRule(line: string): boolean {
  return line.startsWith('|') && line.includes('-') && /^[\s:|-]+$/.test(line);
}

function isRule(line: string): boolean {
  const compact = line.replace(/\s/g, '');
  return compact.length >= 3 && /^(?:-+|\*+|_+)$/.test(compact);
}

// --- Inline --------------------------------------------------------------

const MARKS = [
  { mark: '**', type: 'strong' },
  { mark: '__', type: 'strong' },
  { mark: '~~', type: 'strike' },
  { mark: '*', type: 'emphasis' },
  { mark: '_', type: 'emphasis' },
] as const;

const WORD = /[\p{L}\p{N}]/u;

/** `inLabel`: an address in the label of a link is text, links do not nest. */
function parseInline(source: string, depth = 0, inLabel = false): Inline[] {
  const nodes: Inline[] = [];
  /** Marks known to have no closing in the rest: never searched twice. */
  const hopeless = new Set<string>();
  let runs: Map<number, number[]> | undefined;
  let closings: Map<number, number> | undefined;
  let text = '';
  const push = (node: Inline) => {
    if (text) nodes.push({ type: 'text', value: text });
    text = '';
    nodes.push(node);
  };

  let index = 0;
  while (index < source.length) {
    const char = source[index] ?? '';
    if (char === '\\' && /[\\`*_~[\]()<>#+.!|{}-]/.test(source[index + 1] ?? '')) {
      text += source[index + 1];
      index += 2;
      continue;
    }
    if (char === '`') {
      const ticks = runLength(source, index, '`');
      runs ??= tickRuns(source);
      const end = findTicks(runs, index + ticks, ticks);
      if (end !== -1) {
        const value = source.slice(index + ticks, end);
        const padded = value.startsWith(' ') && value.endsWith(' ') && value.trim() !== '';
        push({ type: 'code', value: padded ? value.slice(1, -1) : value });
        index = end + ticks;
      } else {
        text += source.slice(index, index + ticks);
        index += ticks;
      }
      continue;
    }
    if (char === '[' && depth < MAX_DEPTH) {
      const link = readLink(source, index, () => (closings ??= closingParentheses(source)));
      if (link) {
        const children = parseInline(link.label, MAX_DEPTH, true);
        if (link.href) push({ type: 'link', href: link.href, children });
        else for (const child of children) push(child);
        index = link.end;
        continue;
      }
    }
    if (!inLabel && (char === '<' || char === 'h')) {
      const url = readUrl(source, index);
      if (url?.href === null) {
        // Not an address: plain text, which is not read again.
        text += source.slice(index, url.end);
        index = url.end;
        continue;
      }
      if (url) {
        push({ type: 'link', href: url.href, children: [{ type: 'text', value: url.href }] });
        index = url.end;
        continue;
      }
    }
    const span = depth < MAX_DEPTH ? MARKS.find(({ mark }) => source.startsWith(mark, index)) : undefined;
    if (span) {
      const { mark, type } = span;
      const start = index + mark.length;
      const opens =
        /\S/.test(source[start] ?? '') && (mark[0] !== '_' || !WORD.test(source[index - 1] ?? ''));
      const end = opens && !hopeless.has(mark) ? findClosing(source, start, mark) : -1;
      if (end !== -1) {
        push({ type, children: parseInline(source.slice(start, end), depth + 1) });
        index = end + mark.length;
      } else {
        if (opens) hopeless.add(mark);
        text += mark;
        index = start;
      }
      continue;
    }
    text += char;
    index += 1;
  }
  if (text) nodes.push({ type: 'text', value: text });
  return nodes;
}

function runLength(source: string, from: number, char: string): number {
  let end = from;
  while (source[end] === char) end += 1;
  return end - from;
}

/** Starts of the runs of backticks, by length, the last one first. */
function tickRuns(source: string): Map<number, number[]> {
  const runs = new Map<number, number[]>();
  let end = source.length;
  for (let at = source.lastIndexOf('`'); at !== -1; at = end > 0 ? source.lastIndexOf('`', end - 1) : -1) {
    end = at;
    while (end > 0 && source[end - 1] === '`') end -= 1;
    const length = at - end + 1;
    const starts = runs.get(length);
    if (starts) starts.push(end);
    else runs.set(length, [end]);
  }
  return runs;
}

/** Drops the runs already passed: each one is looked at once per text. */
function findTicks(runs: Map<number, number[]>, from: number, ticks: number): number {
  const starts = runs.get(ticks) ?? [];
  while (starts.length > 0 && (starts.at(-1) ?? 0) < from) starts.pop();
  return starts.at(-1) ?? -1;
}

/**
 * Where the parenthesis opened at each position closes, blanks being fatal:
 * one pass for the whole text, however many links it seems to hold.
 */
function closingParentheses(source: string): Map<number, number> {
  const closings = new Map<number, number>();
  let open: number[] = [];
  for (let at = 0; at < source.length; at += 1) {
    const char = source[at] ?? '';
    if (char === '(') open.push(at);
    else if (char === ')') {
      const start = open.pop();
      if (start !== undefined) closings.set(start, at);
    } else if (open.length > 0 && /\s/.test(char)) open = [];
  }
  return closings;
}

function findClosing(source: string, from: number, mark: string): number {
  const char = mark[0] ?? '';
  for (let at = source.indexOf(char, from); at !== -1; at = source.indexOf(char, at)) {
    const length = runLength(source, at, char);
    // The end of the run closes, so that `**a *b***` nests the right way.
    const close = at + length - mark.length;
    const fits = mark.length === 1 ? length !== 2 : length >= 2;
    const closes =
      fits &&
      close > from &&
      /\S/.test(source[at - 1] ?? '') &&
      source[at - 1] !== '\\' &&
      (char !== '_' || !WORD.test(source[at + length] ?? ''));
    if (closes) return close;
    at += length;
  }
  return -1;
}

/** `[label](address)`, with an unsafe address reduced to its label. */
function readLink(
  source: string,
  from: number,
  closings: () => Map<number, number>,
): { label: string; href: string | null; end: number } | null {
  let close = from + 1;
  while (close < source.length && source[close] !== ']' && source[close] !== '[' && source[close] !== '\n') close += 1;
  if (source[close] !== ']' || source[close + 1] !== '(' || close === from + 1) return null;
  const end = closings().get(close + 1);
  if (end === undefined || end - close > MAX_HREF) return null;
  return { label: source.slice(from + 1, close), href: safeHref(source.slice(close + 2, end)), end: end + 1 };
}

/** `<https://…>` or a bare address, whose underscores are not emphasis. */
function readUrl(source: string, from: number): { href: string | null; end: number } | null {
  const bracket = source[from] === '<';
  if (!bracket && WORD.test(source[from - 1] ?? '')) return null;
  const window = source.slice(from, from + MAX_HREF);
  const match = (bracket ? /^<(https?:\/\/[^\s<>]+)>/ : /^https?:\/\/[^\s<>*`"')\]|]+/).exec(window);
  if (!match) return null;
  const address = bracket ? (match[1] ?? '') : match[0].replace(/[.,;:!?]{1,8}$/, '');
  return { href: safeHref(address), end: from + (bracket ? match[0].length : address.length) };
}

function safeHref(value: string): string | null {
  if (!URL.canParse(value)) return null;
  const { href, protocol } = new URL(value);
  return ['http:', 'https:', 'mailto:'].includes(protocol) ? href : null;
}

// --- Markdown kept as Markdown -------------------------------------------

/**
 * Cuts Markdown that somebody else renders in pieces of about `limit`
 * characters: between two blocks when it can, and a code block that does not
 * fit is closed at the end of a piece and opened again in the next.
 */
export function splitMarkdown(markdown: string, limit: number): string[] {
  const pieces: string[] = [];
  let lines: string[] = [];
  let size = 0;
  /** Where the last block ended, in `lines`. */
  let gap = 0;
  let fence: { opening: string; mark: string } | null = null;
  const keep = (rest: string[]) => {
    lines = rest;
    size = rest.reduce((sum, line) => sum + line.length + 1, 0);
    gap = 0;
  };
  for (const line of markdown.replace(/\r\n?/g, '\n').split('\n').flatMap((whole) => slices(whole, Math.ceil(limit / 2)))) {
    if (lines.length > 0 && size + line.length + 1 + (fence?.mark.length ?? 0) > limit) {
      const rest = lines.slice(gap);
      if (gap > 0 && rest.reduce((sum, item) => sum + item.length + 1, 0) <= limit / 2) {
        pieces.push(lines.slice(0, gap).join('\n'));
        keep(rest);
      } else if (fence) {
        pieces.push([...lines, fence.mark].join('\n'));
        keep([fence.opening]);
      } else {
        pieces.push(lines.join('\n'));
        keep([]);
      }
    }
    lines.push(line);
    size += line.length + 1;
    const mark: string | undefined = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (!fence && mark) fence = { opening: line, mark };
    else if (fence && mark && mark.length >= fence.mark.length && line.trim() === mark && mark[0] === fence.mark[0]) fence = null;
    if (!fence && line.trim() === '') gap = lines.length;
  }
  pieces.push(lines.join('\n'));
  return pieces.map((piece) => piece.replace(/^\n+|\s+$/g, '')).filter((piece) => piece !== '');
}

function slices(line: string, limit: number): string[] {
  const parts: string[] = [];
  let rest = line;
  while (rest.length > limit) {
    const cut = goodCut(rest, limit);
    parts.push(rest.slice(0, cut));
    rest = rest.slice(cut);
  }
  return [...parts, rest];
}
