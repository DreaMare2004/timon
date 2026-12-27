/**
 * What a person means when they answer a form aloud. Pure, and deliberately
 * strict: what does not clearly name one answer is `unclear`, never a guess.
 */
import type { QuestionForm } from '@timon/system';
import { amountSaid, countWords, find, fold, mentions, positions, residue, saysOnly, strip, telling, withoutMentions, type Lexicon } from './form-words.js';

export type Question = QuestionForm['questions'][number];

export type Reading =
  /** Positions of the choices, from 0. `add`: beside the ones already ticked. */
  | { kind: 'pick'; choices: number[]; add: boolean }
  /** An answer in the person's own words. */
  | { kind: 'text' }
  /** They want to answer in their own words, and have not yet. */
  | { kind: 'dictate' }
  /** A bare go-ahead to a question that offers no choices: whatever it asks, that is given on screen. */
  | { kind: 'screen' }
  | { kind: 'yes' | 'no' | 'repeat' | 'skip' | 'cancel' | 'next' | 'back' }
  /** `question` from 0; `null` when they did not say which. */
  | { kind: 'change'; question: number | null }
  /** `most`: all the choices but some, without a sure word on which. */
  | { kind: 'unclear'; most?: true }
  /** About something else. */
  | { kind: 'other' };

/** From this many telling words, what matches nothing is no failed answer: it is a message. */
const MESSAGE_WORDS = 5;

/** How many telling words may surround "all three". */
const ROOM_AROUND_ALL = 5;

const unclear: Reading = { kind: 'unclear' };

const PARENTHESES = /[(（[][^)）\]]*[)）\]]/g;

/** A label without the "(Recommended)" an agent adds to it. */
export function labelText(label: string, words: Lexicon): string {
  const text = label.replace(PARENTHESES, (aside) => (strip(fold(aside), words.recommended).found ? '' : aside));
  return text.replace(/\s+/g, ' ').trim() || label;
}

export function isRecommended(option: NonNullable<Question['options']>[number], words: Lexicon): boolean {
  const asides = [option.label, option.description ?? ''].flatMap((text) => text.match(PARENTHESES) ?? []);
  return asides.some((aside) => strip(fold(aside), words.recommended).found) || words.recommended.includes(fold(option.description ?? ''));
}

/** The ways to say a label: whole, without its aside, up to its colon. */
function spokenForms(label: string, words: Lexicon): string[] {
  const text = labelText(label, words);
  const forms = [text, text.replace(PARENTHESES, ' '), text.split(/\s*[:：—–]\s*|\s-\s/)[0] ?? ''].map(fold);
  return [...new Set(forms)].filter(Boolean).sort((a, b) => b.length - a.length);
}

type Hit = { choice: number; form: string; from: number; to: number };

/** The labels said whole. One that is only part of another said label is not. */
function labelsSaid(said: string, options: NonNullable<Question['options']>, words: Lexicon): Hit[] {
  const hits: Hit[] = options.flatMap((option, choice) => {
    const form = spokenForms(option.label, words).find((one) => find(said, one) >= 0);
    if (!form) return [];
    const from = find(said, form);
    return [{ choice, form, from, to: from + form.length }];
  });
  return hits.filter((hit) => !hits.some((other) => other.form.length > hit.form.length && other.from <= hit.from && other.to >= hit.to));
}

/** The same word, give or take its ending. */
function sameWord(a: string, b: string): boolean {
  if (a === b) return true;
  let shared = 0;
  while (shared < a.length && a[shared] === b[shared]) shared += 1;
  return shared >= 4 && a.length - shared <= 3 && b.length - shared <= 3;
}

/** The choices named by words none of the others has, and what was said beside those words. */
function wordsSaid(said: string, options: NonNullable<Question['options']>, words: Lexicon): { choices: number[]; rest: string } {
  const labels = options.map((option) => telling(fold(labelText(option.label, words)), words.filler));
  const heard = telling(said, words.filler);
  const read = (same: (a: string, b: string) => boolean) => {
    const known = heard.filter((word) => labels.some((label) => label.some((other) => same(word, other))));
    const choices = labels.flatMap((label, i) => (known.some((word) => label.some((other) => same(word, other))
      && !labels.some((others, j) => j !== i && others.some((other) => same(word, other)))) ? [i] : []));
    return { choices, rest: strip(said, known).rest };
  };
  const exact = read((a, b) => a === b);
  return exact.choices.length > 0 ? exact : read(sameWord);
}

/** "No, the second one": the refusal is of what came before. */
function withoutLeadingNo(text: string, words: Lexicon): string {
  const cut = /^\s*([^,.;:!?、。，]+)[,.;:!、。，]\s*(\S.*)$/su.exec(text);
  return cut && words.no.includes(fold(cut[1]!)) ? cut[2]! : text;
}

const asks = (text: string, said: string, words: Lexicon): boolean =>
  /[?？]\s*$/.test(text) || words.asks.some((start) => find(said, start) === 0);

/** What matches nothing: too long for a failed answer, or a question back, it is for the agent. */
function unmatched(text: string, said: string, words: Lexicon): Reading {
  const left = residue(said, words);
  if (left === 0) return unclear;
  return left >= MESSAGE_WORDS || asks(text, said, words) ? { kind: 'other' } : unclear;
}

function command(said: string, words: Lexicon): Reading | null {
  for (const kind of ['repeat', 'cancel', 'skip', 'next', 'back'] as const) {
    if (saysOnly(said, words[kind], words)) return { kind };
  }
  return null;
}

/** Which question "change the second one" is about. `named`: the request to change was already made. */
function readChange(said: string, questions: readonly Question[], words: Lexicon, named: boolean): Reading | null {
  const step = strip(said, words.change);
  if (!step.found && !named) return null;
  const at = positions(step.rest, questions.length, words);
  if (at) {
    if (residue(at.rest, words) >= MESSAGE_WORDS) return null;
    const question = at.at[0]! - 1;
    return at.at.length === 1 && question >= 0 && question < questions.length ? { kind: 'change', question } : unclear;
  }
  const about = questions.flatMap((question, i) => {
    const own = telling(fold(`${question.header ?? ''} ${question.question}`), words.filler);
    const others = questions.flatMap((other, j) => (j === i ? [] : telling(fold(`${other.header ?? ''} ${other.question}`), words.filler)));
    return telling(step.rest, words.filler).some((word) => own.includes(word) && !others.includes(word)) ? [i] : [];
  });
  const left = residue(step.rest, words);
  if (left >= MESSAGE_WORDS) return null;
  if (about.length === 1) return { kind: 'change', question: about[0]! };
  if (left > 0 || about.length > 1) return named ? null : unclear;
  return named ? null : { kind: 'change', question: questions.length === 1 ? 0 : null };
}

/** A question back, whatever small words open it: "and why all three". */
function asksAfterFiller(text: string, said: string, words: Lexicon): boolean {
  const tokens = said.split(' ');
  for (let i = 0; i < tokens.length; i += 1) {
    if (asks(text, tokens.slice(i).join(' '), words)) return true;
    if (!words.filler.includes(tokens[i]!)) return false;
  }
  return false;
}

/**
 * "And I tried all three", to a question that takes several answers. No list
 * holds every verb, so the words around may be any: the choices are read back,
 * and only a yes sends them. What denies, leaves some out or asks is not it.
 * `null`: it is for the rest of the sentence to say.
 */
function readEvery(text: string, said: string, question: Question, lexicon: Lexicon): Reading | null {
  const options = question.options ?? [];
  if (question.multiSelect !== true || options.length === 0) return null;
  const words = { ...lexicon, filler: lexicon.choosing };
  const number = amountSaid(said, words.allOf, options.length, words);
  if (number && number.count !== options.length) return null;
  const phrase = number?.phrase ?? words.all.find((one) => find(said, one) >= 0);
  // A choice may itself be called "All of them".
  if (!phrase || options.some((option) => find(fold(option.label), phrase) >= 0)) return null;
  const at = find(said, phrase);
  const before = said.slice(0, at).trim();
  const after = said.slice(at + phrase.length).trim();
  const rest = `${before} ${after}`.trim();

  // At the very end, "but" is a manner of speaking: "doe ze alle drie maar".
  const but = words.but.some((one) => {
    const from = find(after, one);
    return from >= 0 && after.slice(from + one.length).trim() !== '';
  });
  if (but || strip(rest, words.partly).found) return { kind: 'unclear', most: true };
  // "I have not tried all three": a short denial of them is a failed answer, not a message. Nothing is ticked.
  if (strip(rest, words.not).found) {
    return number && residue(rest, words) <= ROOM_AROUND_ALL && !asksAfterFiller(text, said, words) ? unclear : null;
  }
  if (strip(rest, words.recommended).found) return null;
  // "All of them, the last too", "one of the three", "all three, twice": the number is not alone.
  if (positions(rest, options.length, words) || words.cardinals.slice(1).some((variants) => strip(rest, variants).found)
    || strip(before, words.cardinals[0] ?? []).found) return null;

  const labels = labelsSaid(rest, options, words);
  const named = new Set([...labels.map((hit) => hit.choice), ...wordsSaid(strip(rest, labels.map((hit) => hit.form)).rest, options, words).choices]);
  if (named.size > 0 && named.size < options.length) {
    // "Linux, that's all" is Linux; "all three, above all Linux" is not sure.
    return number ? { kind: 'unclear', most: true } : null;
  }
  if (asksAfterFiller(text, said, words)) return { kind: 'other' };
  if (named.size === 0 && residue(rest, words) > ROOM_AROUND_ALL) return null;
  // "All the tests are red" is about the tests: a bare "all" has at most a verb after it.
  if (!number && strip(after, words.filler).rest.split(' ').filter(Boolean).length > 1) return null;
  return { kind: 'pick', choices: options.map((_, i) => i), add: false };
}

function readChoice(text: string, said: string, question: Question, lexicon: Lexicon): Reading | null {
  // "I tick the third": the verb is how it is said, not what.
  const words = { ...lexicon, filler: lexicon.choosing };
  const options = question.options ?? [];
  const several = question.multiSelect === true;
  const everyOne: Reading = several ? { kind: 'pick', choices: options.map((_, i) => i), add: false } : unclear;
  const whole = labelsSaid(said, options, words);
  const all = amountSaid(said, words.allOf, options.length, words);
  // Before the labels: "all three" is not the choice named "Three months".
  if (all?.count === options.length && residue(all.rest, words) === 0 && !strip(all.rest, words.not).found
    && !whole.some((hit) => find(hit.form, all.phrase) >= 0)) return everyOne;
  const every = readEvery(text, said, question, lexicon);
  if (every) return every;
  const beside = strip(said, whole.map((hit) => hit.form)).rest;
  const named = wordsSaid(beside, options, words);
  const choices = new Set(whole.map((hit) => hit.choice));
  let rest = beside;
  // How much may be said around it before it stops being an answer.
  let room = 0;
  if (whole.length > 0) {
    const shortest = Math.min(...whole.map((hit) => hit.form.length));
    room = shortest <= 3 ? 0 : whole.some((hit) => countWords(hit.form) > 1) ? 8 : 4;
  }
  if (named.choices.length > 0) {
    for (const choice of named.choices) choices.add(choice);
    rest = named.rest;
    room = Math.max(room, 4);
  }
  const also = strip(rest, words.also);
  rest = also.rest;

  if (choices.size === 0 && all) {
    // "The two", of three choices: which ones was not said, and it is not the second either.
    if (all.count !== options.length || strip(all.rest, words.not).found || residue(all.rest, words) > 1) return null;
    return asks(text, said, words) ? { kind: 'other' } : everyOne;
  }
  // With several to choose, "the three" is as much the third as all of them.
  if (choices.size === 0 && several && amountSaid(said, words.amount, options.length, words)) return null;

  const pointed = positions(strip(beside, words.also).rest, options.length, words);
  // A plain "one" beside a label is the pronoun.
  if (pointed && (choices.size === 0 || !pointed.plain)) {
    if (pointed.odd || pointed.at.some((n) => n < 1 || n > options.length)) return unclear;
    // Said by its name and by its place: a single choice must be the same both ways.
    if (choices.size > 0 && !several && pointed.at.some((n) => !choices.has(n - 1))) return unclear;
    if (choices.size === 0) room = 2;
    rest = positions(rest, options.length, words)?.rest ?? rest;
    for (const n of pointed.at) choices.add(n - 1);
  }
  if (choices.size === 0) {
    const best = strip(said, words.recommended);
    if (best.found) {
      const marked = options.flatMap((option, i) => (isRecommended(option, words) ? [i] : []));
      if (marked.length !== 1) return unclear;
      choices.add(marked[0]!);
      rest = best.rest;
      room = 2;
    }
  }
  if (choices.size === 0) {
    const every = strip(said, words.all);
    // "Not all of them" leaves out some, and does not say which.
    return every.found && residue(every.rest, words) <= 1 && !strip(every.rest, words.not).found ? everyOne : null;
  }
  if (asks(text, said, words) && residue(rest, words) > 0) return { kind: 'other' };
  // "Not the first": the words left deny what the others name.
  if (strip(rest, words.not).found) return unclear;
  if (residue(rest, words) > room) return residue(rest, words) >= MESSAGE_WORDS ? { kind: 'other' } : unclear;
  if (choices.size > 1 && !several) return unclear;
  return { kind: 'pick', choices: [...choices].sort((a, b) => a - b), add: several && also.found };
}

/** An answer to the question being asked. */
export function readAnswer(text: string, questions: readonly Question[], index: number, words: Lexicon): Reading {
  const question = questions[index]!;
  const options = question.options ?? [];
  const refusable = options.some((option) => words.no.includes(fold(option.label).split(' ')[0]!));
  const said = fold(refusable ? text : withoutLeadingNo(text, words));
  if (!said) return unclear;
  const order = command(said, words);
  if (options.length === 0) {
    if (order) return order;
    if (agreesOnly(text, words)) return { kind: 'screen' };
    if (strip(said, words.agent).found) return { kind: 'other' };
    const change = readChange(said, questions, words, false);
    if (change?.kind === 'change' && change.question !== null && change.question !== index) return change;
    return asks(text, said, words) && countWords(said) >= MESSAGE_WORDS ? { kind: 'other' } : { kind: 'text' };
  }
  // The label of one choice and nothing else is that choice, whatever its words mean elsewhere.
  const same = options.flatMap((option, i) => (spokenForms(option.label, words).includes(said) ? [i] : []));
  if (same.length === 1) return { kind: 'pick', choices: same, add: false };
  if (order) {
    // "Cancel", before a choice named "Cancel the job": either could be meant.
    const { choices } = wordsSaid(said, options, words);
    return same.length > 0 || choices.length > 0 ? unclear : order;
  }
  if (strip(said, words.agent).found) return { kind: 'other' };
  const own = strip(said, words.own);
  if (own.found) return residue(own.rest, words) > 0 ? { kind: 'text' } : { kind: 'dictate' };
  const change = readChange(said, questions, words, false);
  // "J'ai corrigé les trois" holds the word of an order to correct, and orders nothing. // french-ok: a spoken answer
  if (change && !(change.kind === 'unclear'
    && (labelsSaid(said, options, words).length > 0 || readEvery(text, said, question, words)?.kind === 'pick'))) return change;
  // "Yes" to a choice written in another language than the one spoken.
  for (const list of [words.yes, words.no]) {
    if (!saysOnly(fold(text), list, words)) continue;
    const matching = options.flatMap((option, i) => (list.includes(fold(option.label).split(' ')[0]!)
      || spokenForms(option.label, words).some((form) => list.includes(form)) ? [i] : []));
    return matching.length === 1 ? { kind: 'pick', choices: matching, add: false } : unclear;
  }
  return readChoice(text, said, question, words) ?? unmatched(text, said, words);
}

/** A reply to "shall I send it?". `changing`: to "which one do you want to change?". */
export function readConfirmation(text: string, questions: readonly Question[], words: Lexicon, changing = false): Reading {
  const said = fold(text);
  if (!said) return unclear;
  if (saysOnly(said, words.yes, words)) return { kind: 'yes' };
  if (saysOnly(said, words.no, words)) return { kind: 'no' };
  const order = command(said, words);
  if (order) return order;
  if (strip(said, words.agent).found) return { kind: 'other' };
  const change = readChange(fold(withoutLeadingNo(text, words)), questions, words, changing);
  if (change) return change;
  // "Yes, and …" is no clean yes, and no other subject either.
  if (words.yes.some((yes) => find(said, yes) === 0)) return unclear;
  return unmatched(text, said, words);
}

/** A bare "yes", "OK" or "go on", in any language. */
const agreesOnly = (text: string, words: Lexicon): boolean => saysOnly(fold(text), words.any.agrees, words.any);

/** The ways to read a choice as a yes or a no: whole, and up to its first punctuation ("Yes, run them"). "1." or "B)" before it says nothing. */
function headsOf(label: string, words: Lexicon): string[] {
  const text = labelText(label, words).replace(/^\s*(?:\d+|\p{L})\s*[.):]\s*/u, '');
  return [text, text.split(/[,.;:!?(（、。，：；！？—–]|\s-\s/u)[0]!].map(fold).filter(Boolean);
}

/** "Merge", "Do not merge": the second is the first, denied. */
const denies = (label: string, other: string, words: Lexicon): boolean =>
  [words.any.not, words.any.no].some((list) => {
    const { rest, found } = strip(fold(label), list);
    return found && rest !== '' && rest === fold(other);
  });

/**
 * Whether the choices amount to a yes or a no. What is allowed is then in the
 * question alone, in words no list holds all of.
 */
export function asksGoAhead(question: Question, words: Lexicon): boolean {
  const labels = (question.options ?? []).map((option) => option.label);
  if (labels.length === 0) return false;
  const says = (label: string, phrases: readonly string[]): boolean => headsOf(label, words).some((head) => saysOnly(head, phrases, words.any));
  // All that may be done beside doing nothing.
  const acts = labels.filter((label) => !says(label, words.any.refuses));
  return acts.length <= 1
    || acts.every((label) => says(label, words.any.agrees))
    || acts.some((label) => says(label, words.any.yesItself))
    || (labels.length === 2 && (denies(labels[0]!, labels[1]!, words) || denies(labels[1]!, labels[0]!, words)));
}

/**
 * Whether an answer could let the agent do something that cannot be taken back.
 * A go-ahead always could. For the other questions, every word of the form
 * counts, not its choices alone. One that only mentions such a thing goes to the
 * screen too: one form too many there costs less than a go-ahead given by
 * mistake.
 */
export function needsScreen(questions: readonly Question[], words: Lexicon, message = ''): boolean {
  const risky = (text: string | undefined): boolean => text !== undefined && mentions(fold(text), words.risky);
  return risky(message) || questions.some((question) => question.headerKey !== undefined || asksGoAhead(question, words)
    || risky(question.question) || risky(question.header) || risky(question.placeholder)
    || (question.options ?? []).some((option) => option.labelKey !== undefined || risky(option.label) || risky(option.description)));
}

/** "Push", "you can push it": the thing itself, said as an order, with hardly more than the words of the form. */
function ordersIt(said: string, questions: readonly Question[], words: Lexicon, message: string): boolean {
  if (!mentions(said, words.risky)) return false;
  const form = [message, ...questions.flatMap((question) => [
    question.question, question.header, ...(question.options ?? []).flatMap((option) => [option.label, option.description]),
  ])].map((text) => fold(text ?? '')).join(' ');
  const about = telling(form, words.any.filler);
  const shared = telling(said, words.any.filler).filter((word) => about.some((other) => sameWord(word, other)));
  const left = residue(withoutMentions(strip(said, shared).rest, words.risky), words.any);
  // "Delete the old logs" is another matter, unless the form is about that.
  return left <= (shared.length > 0 ? 2 : 1);
}

/** Whether these words would answer a form kept for the screen: a yes, a no, one of its choices, or an order to do what it asks. */
export function triesToAnswer(text: string, questions: readonly Question[], words: Lexicon, message = ''): boolean {
  const said = fold(text);
  if (agreesOnly(text, words) || saysOnly(said, words.any.no, words.any)) return true;
  // "Yes, push it" is still a go-ahead; a longer sentence is an instruction of its own.
  const [, head] = headsOf(text, words);
  const yes = words.yes.some((phrase) => find(said, phrase) === 0) || (head !== undefined && saysOnly(head, words.any.yes, words.any));
  if (yes && residue(said, words) < MESSAGE_WORDS) return true;
  const agreed = words.any.ok.find((phrase) => find(said, phrase) === 0);
  if (agreed !== undefined && residue(withoutMentions(said.slice(agreed.length).trim(), words.risky), words.any) <= 1) return true;
  return ordersIt(said, questions, words, message) || questions.some((_, i) => {
    const reading = readAnswer(text, questions, i, words);
    // "All but main" decides as much as a choice does.
    return reading.kind === 'pick' || (reading.kind === 'unclear' && reading.most === true);
  });
}
