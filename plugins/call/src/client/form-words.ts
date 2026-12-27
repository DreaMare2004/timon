/**
 * The words a person answers a form with, in the languages they may speak: the
 * lists are the `hear` part of each locale file. Pure.
 *
 * Everything is compared once folded: lower case, no accents, single spaces. A
 * script written without spaces is searched as a run of characters.
 */

/**
 * Lists of a language, phrases separated by `|`, variants of one number by `/`.
 * In `risky`, a phrase that ends with `*` is the start of a word: a question
 * conjugates its verb, a label rarely does. `yes` sends a form that was read
 * back; `ok` agrees too, but says too little for that. `refuse` names a choice
 * that does nothing.
 *
 * `allOf` says that a number is all there is ("all three"), `amount` that it is
 * a number of things or the name of one ("the three"). There `#` stands for any
 * number from two on, and `2=both` is a phrase that says its number itself.
 * `tick` is what is done to a choice: it says nothing about which one. `partly`
 * says that "all" is not quite all, beside the words of `not` ("almost"); `but`
 * does so only after it: before it, it only links to what was said earlier.
 */
export type SpokenWords = Readonly<Record<
  | 'yes' | 'no' | 'ok' | 'refuse' | 'repeat' | 'skip' | 'cancel' | 'next' | 'back' | 'change' | 'all' | 'allOf' | 'amount' | 'partly' | 'but' | 'also' | 'own' | 'agent'
  | 'asks' | 'not' | 'filler' | 'tick' | 'ordinals' | 'cardinals' | 'last' | 'recommended' | 'risky',
  string
>>;

const RUN = '\\p{sc=Han}\\p{sc=Hiragana}\\p{sc=Katakana}\\p{sc=Hangul}ー';
const IN_RUN = new RegExp(`[${RUN}]`, 'u');
const RUN_GAP = new RegExp(`(?<=[${RUN}]) (?=[${RUN}])`, 'gu');
const RUN_EDGE = new RegExp(`(?<=[${RUN}])(?=[^${RUN} ])|(?<=[^${RUN} ])(?=[${RUN}])`, 'gu');

export function fold(text: string): string {
  return text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(RUN_GAP, '').replace(RUN_EDGE, ' ');
}

/** Where a folded phrase is in a folded text, whole words only; -1 when it is not. */
export function find(text: string, phrase: string): number {
  if (!phrase) return -1;
  return IN_RUN.test(phrase) ? text.indexOf(phrase) : ` ${text} `.indexOf(` ${phrase} `);
}

/** `text` without every `phrase`; `null` when it has none. */
export function without(text: string, phrase: string): string | null {
  let rest = text;
  let at = find(rest, phrase);
  if (at < 0) return null;
  while (at >= 0) {
    rest = `${rest.slice(0, at)} ${rest.slice(at + phrase.length)}`.replace(/ +/g, ' ').trim();
    at = find(rest, phrase);
  }
  return rest;
}

/** How many words are left, a run counting one word for two characters. */
export function countWords(text: string): number {
  return text.split(' ').filter(Boolean).reduce((sum, word) => sum + (IN_RUN.test(word) ? Math.ceil(word.length / 2) : 1), 0);
}

/** The words of a folded text that can tell two choices apart. */
export function telling(text: string, filler: readonly string[]): string[] {
  const runs = IN_RUN.test(text);
  const words = runs && typeof Intl.Segmenter === 'function'
    ? [...new Intl.Segmenter(undefined, { granularity: 'word' }).segment(text)].map(({ segment }) => segment)
    : text.split(' ');
  return words.filter((word) => (/^\d+$/.test(word) || word.length >= (IN_RUN.test(word) ? 2 : 3)) && !filler.includes(word));
}

type Filler = { readonly filler: readonly string[] };

/** A go-ahead and its refusal, in every language Timon speaks: an agent writes its choices in any, and a "yes" is one in any. */
export type AnyLanguage = Filler & {
  readonly [key in 'yesItself' | 'yes' | 'ok' | 'agrees' | 'no' | 'refuses' | 'not']: readonly string[];
};

/** A phrase that says how many. */
export type Quantity = { readonly phrase: string; readonly count: number };

export type Lexicon = {
  readonly [key in Exclude<keyof SpokenWords, 'ordinals' | 'cardinals' | 'allOf' | 'amount' | 'ok' | 'refuse' | 'tick'>]: readonly string[];
} & {
  readonly ordinals: readonly (readonly string[])[]; readonly cardinals: readonly (readonly string[])[];
  readonly allOf: readonly Quantity[]; readonly amount: readonly Quantity[];
  /** What says nothing in a sentence that names a choice: the filler, and the ticking. */
  readonly choosing: readonly string[];
  readonly any: AnyLanguage;
};

const longestFirst = (phrases: Iterable<string>): string[] => [...new Set(phrases)].filter(Boolean).sort((a, b) => b.length - a.length);

/** The phrases of a language that hold a number, in each number and in digits. */
function quantities(words: SpokenWords, key: 'allOf' | 'amount'): Quantity[] {
  const numbers = words.cardinals.split('|').map((variants, i) => [...variants.split('/'), String(i + 1)]);
  return words[key].split('|').filter(Boolean).flatMap((entry) => {
    const own = /^(\d+)=(.+)$/.exec(entry);
    if (own) return [{ phrase: fold(own[2]!), count: Number(own[1]) }];
    return numbers.flatMap((variants, i) => (i === 0 ? [] : variants.map((number) => ({ phrase: fold(entry.replace('#', number)), count: i + 1 }))));
  });
}

/** One list per kind of word, from every language the person may answer in. */
export function lexicon(languages: readonly SpokenWords[]): Lexicon {
  const list = (key: keyof SpokenWords) => longestFirst(languages.flatMap((words) => words[key].split('|')).map(fold));
  const starts = (key: keyof SpokenWords) => longestFirst(languages.flatMap((words) => words[key].split('|'))
    .map((phrase) => `${fold(phrase)}${phrase.endsWith('*') ? '*' : ''}`));
  const numbers = (key: 'ordinals' | 'cardinals') => {
    const each = languages.map((words) => words[key].split('|').map((variants) => variants.split('/').map(fold)));
    return Array.from({ length: Math.max(0, ...each.map((one) => one.length)) }, (_, i) => longestFirst(each.flatMap((one) => one[i] ?? [])));
  };
  const counts = (key: 'allOf' | 'amount') => languages.flatMap((words) => quantities(words, key)).sort((a, b) => b.phrase.length - a.phrase.length);
  return {
    allOf: counts('allOf'), amount: counts('amount'), choosing: longestFirst([...list('filler'), ...list('tick')]),
    yes: list('yes'), no: list('no'), repeat: list('repeat'), skip: list('skip'), cancel: list('cancel'), next: list('next'),
    back: list('back'), change: list('change'), all: list('all'), also: list('also'), own: list('own'), agent: list('agent'),
    asks: list('asks'), not: list('not'), partly: list('partly'), but: list('but'), filler: list('filler'), last: list('last'), recommended: list('recommended'),
    risky: starts('risky'), ordinals: numbers('ordinals'), cardinals: numbers('cardinals'),
    any: {
      // The first of each list is the word itself: "claro" also agrees, and is a colour.
      yesItself: languages.map((words) => fold(words.yes.split('|')[0]!)),
      yes: list('yes'), ok: list('ok'), no: list('no'), not: list('not'), filler: list('filler'),
      agrees: longestFirst([...list('yes'), ...list('ok')]),
      refuses: longestFirst([...list('no'), ...list('refuse'), ...list('cancel'), ...list('skip')]),
    },
  };
}

/** Whether a folded text has one of these phrases, `*` standing for any end of a word. */
export function mentions(text: string, phrases: readonly string[]): boolean {
  return phrases.some((phrase) => (phrase.endsWith('*') ? ` ${text}`.includes(` ${phrase.slice(0, -1)}`) : find(text, phrase) >= 0));
}

/** `text` without the words `mentions` finds. */
export function withoutMentions(text: string, phrases: readonly string[]): string {
  return phrases.reduce((rest, phrase) => {
    if (!phrase.endsWith('*')) return without(rest, phrase) ?? rest;
    // A folded phrase is letters, digits and spaces: nothing to escape.
    return ` ${rest}`.replace(new RegExp(` ${phrase.slice(0, -1)}[^ ]*`, 'g'), ' ').replace(/ +/g, ' ').trim();
  }, text);
}

/** `text` without the phrases of a list. `found`: it had at least one. */
export function strip(text: string, phrases: readonly string[]): { rest: string; found: boolean } {
  let rest = text;
  let found = false;
  for (const phrase of phrases) {
    const next = without(rest, phrase);
    if (next === null) continue;
    rest = next;
    found = true;
  }
  return { rest, found };
}

/** What is left to understand once the words that say nothing are gone. */
export function residue(text: string, words: Filler): number {
  return countWords(strip(text, words.filler).rest);
}

/** Whether a text says one of these phrases and nothing else. */
export function saysOnly(text: string, phrases: readonly string[], words: Filler): boolean {
  const { rest, found } = strip(text, phrases);
  if (found) return residue(rest, words) === 0;
  // "What were these choices" for "what were the choices". A single word left says too little: "right" is not "that is right".
  const bare = strip(text, words.filler).rest;
  return countWords(bare) > 1 && phrases.some((phrase) => strip(phrase, words.filler).rest === bare);
}

/**
 * A number of choices said without saying which: "all three", "the two". `null`
 * when there is none, or when a place is said with it: "the first two".
 */
export function amountSaid(text: string, phrases: readonly Quantity[], count: number, words: Lexicon): (Quantity & { rest: string }) | null {
  const said = phrases.find(({ phrase }) => find(text, phrase) >= 0);
  if (!said || words.ordinals.some((variants) => strip(text, variants).found)) return null;
  const rest = without(text, said.phrase)!;
  return positions(rest, count, words) ? null : { ...said, rest };
}

export type Positions = {
  at: number[];
  /** What was said beside them. */
  rest: string;
  /** Said as bare quantities, and nothing else was said. */
  plain: boolean;
  /** Another quantity was said with them. */
  odd: boolean;
};

const DIGITS =/^(\d{1,2})(?:st|nd|rd|th|er|ere|e|eme|de|ste|o|a)?$/;

/**
 * The positions named in a text, from 1: "the second", "number 3", "the first
 * two", "the last". A plain "two" counts only when nothing else is said: it is
 * as often a quantity. `null`: none.
 */
export function positions(text: string, count: number, words: Lexicon): Positions | null {
  const numbers = new Map<string, number>();
  words.cardinals.forEach((variants, i) => { for (const word of variants) if (!numbers.has(word)) numbers.set(word, i + 1); });
  const valueOf = (word: string): number | null => {
    const digits = DIGITS.exec(word);
    return digits ? Number(digits[1]) : numbers.get(word) ?? null;
  };
  const tokens = text.split(' ').filter(Boolean);
  for (const first of words.ordinals[0] ?? []) {
    const i = tokens.indexOf(first);
    if (i < 0) continue;
    for (const j of [i + 1, i - 1]) {
      const many = tokens[j] === undefined ? null : valueOf(tokens[j]);
      if (many === null || many < 2) continue;
      return {
        at: Array.from({ length: many }, (_, n) => n + 1), rest: tokens.filter((_, n) => n !== i && n !== j).join(' '), plain: false, odd: false,
      };
    }
  }
  const at = new Set<number>();
  let rest = text;
  words.ordinals.forEach((variants, i) => {
    const step = strip(rest, variants);
    rest = step.rest;
    if (step.found) at.add(i + 1);
  });
  const last = strip(rest, words.last);
  if (last.found) { rest = last.rest; at.add(count); }
  rest = rest.split(' ').filter((word) => {
    const digits = DIGITS.exec(word);
    if (digits) at.add(Number(digits[1]));
    return !digits;
  }).join(' ');
  const plain = at.size === 0;
  if (plain) {
    words.cardinals.forEach((variants, i) => {
      const step = strip(rest, variants);
      rest = step.rest;
      if (step.found) at.add(i + 1);
    });
    if (at.size === 0 || residue(rest, words) > 0) return null;
  }
  // "The second of the three", "1 and three": which ones is not sure.
  const odd = !plain && words.cardinals.slice(1).some((variants) => strip(rest, variants).found);
  return { at: [...at].sort((a, b) => a - b), rest, plain, odd };
}
