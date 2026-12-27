/**
 * A form of the agent, gone through aloud: its questions one at a time, the
 * answers ticked in the form on screen as they come, and nothing sent before a
 * spoken yes. The form is the one the chat shows (`questionForm`): the person
 * may answer one question with the mouse and the next one with their voice.
 *
 * Only a `question` form is answered here. A card that asks for a go-ahead, or a
 * question that comes down to a yes or a no, is announced, whatever is said next.
 */
import type { QuestionForm } from '@timon/system';
import { isRecommended, labelText, needsScreen, readAnswer, readConfirmation, triesToAnswer, type Question, type Reading } from './form-reader.js';
import type { Lexicon } from './form-words.js';
import type { t as translate } from './strings.js';

/** A card the agent waits on, as the daemon lists it. */
export type WaitingCard = {
  readonly id: string;
  readonly missionId: string;
  /** A form: a message to the agent sets it aside. Anything else holds the agent until it is decided. */
  readonly form: boolean;
  /** `null`: only a hand on the screen may answer it. */
  readonly questions: readonly Question[] | null;
  /** What the agent wrote above its questions. */
  readonly message: string;
};

export type FormStore = {
  open(source: { id: string; missionId: string; questions: readonly Question[] }): QuestionForm;
  get(id: string): QuestionForm | null;
  change(id: string, change: (form: QuestionForm) => Partial<Pick<QuestionForm, 'picks' | 'custom' | 'tab'>>): boolean;
  settle(id: string, how: 'submit' | 'cancel'): Promise<{ status: string }>;
  close(id: string): void;
  onChange(listener: (id: string) => void): () => void;
};

export type DialogueDeps = {
  forms: FormStore;
  words: Lexicon;
  t: typeof translate;
  /** `answerable`: what the person says next is an answer to it. */
  say(text: string, answerable: boolean): void;
  after(ms: number, run: () => void): void;
};

/** Left to the person to click through several questions before the new one is read. */
const SCREEN_MS = 700;
const MAX_LABEL = 120;
const MAX_MESSAGE = 200;

type Active = {
  id: string;
  mode: 'asking' | 'dictating' | 'recap' | 'changing';
  index: number;
  /** The answers as they were read back. A yes is to those. */
  recapped: string;
};

const short = (text: string, max: number): string => {
  const line = text.replace(/\s+/g, ' ').trim();
  return line.length <= max ? line : `${line.slice(0, max).replace(/\s+\S*$/, '')}…`;
};

/** The first sentence of a message, without its markup. */
export function gist(markdown: string): string {
  const text = markdown.replace(/```[\s\S]*?(?:```|$)/g, ' ').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^[ \t]*(?:#{1,6}|>|[-*+]|\d+[.)])[ \t]+/gm, '').replace(/[*_`~|]+/g, '').replace(/\s+/g, ' ').trim();
  const sentence = /^.{12,}?(?:[.!?…](?=\s)|[。！？])/u.exec(text);
  return short(sentence?.[0] ?? text, MAX_MESSAGE);
}

const ended = (text: string): string => (/[.!?…:。！？]$/.test(text) ? text : `${text}.`);

export function createDialogue({ forms, words, t, say, after }: DialogueDeps) {
  let active: Active | null = null;
  let queue: WaitingCard[] = [];
  let waiting: readonly WaitingCard[] = [];
  const known = new Set<string>();
  /** The forms only the screen may answer. */
  const kept = new Set<string>();
  /** What the voice wrote for an answer: a choice made later replaces it, what the person typed stays. */
  const spoken = new Map<string, string>();
  /** A change made here is not one made on screen. */
  let mine = false;
  let screenChange = 0;

  const formOf = (): QuestionForm | null => (active ? forms.get(active.id) : null);
  const change = (id: string, next: Parameters<FormStore['change']>[1]): boolean => {
    mine = true;
    try { return forms.change(id, next); } finally { mine = false; }
  };

  // ── What is said ──────────────────────────────────────────────────────────
  const label = (text: string): string => short(labelText(text, words), MAX_LABEL);

  function questionText(form: QuestionForm, index: number): string {
    const question = form.questions[index]!;
    const options = question.options ?? [];
    const choices = options.map((option, i) => {
      const named = `${i + 1}, ${label(option.label)}`;
      return isRecommended(option, words) ? t('form.recommended', { choice: named }) : named;
    });
    return [
      ...(form.questions.length > 1 ? [t('form.position', { n: index + 1, count: form.questions.length })] : []),
      ended(short(question.question, 400)),
      choices.length > 0 ? ended(t('form.choices', { choices: choices.join('; ') })) : t('form.free'),
      ...(question.multiSelect && choices.length > 0 ? [t('form.several')] : []),
    ].join(' ');
  }

  /** The answer the form holds for a question, `''` for none. */
  function answerOf(form: QuestionForm, index: number): string {
    const question = form.questions[index]!;
    const pick = form.picks[question.question];
    const labels = (Array.isArray(pick) ? pick : pick ? [pick] : []).map(label);
    const typed = (form.custom[question.question] ?? '').trim();
    return [...labels, ...(typed ? [short(typed, 200)] : [])].join(', ');
  }

  const namedAnswer = (form: QuestionForm, index: number): string => {
    const { header, question } = form.questions[index]!;
    return `${short(header ?? question, 80).replace(/[?:？：]\s*$/, '').trim()}: ${answerOf(form, index)}`;
  };

  const answers = (form: QuestionForm): string => JSON.stringify([form.picks, form.custom]);

  function ask(index: number, before = ''): void {
    const form = formOf();
    if (!active || !form) return;
    active = { ...active, mode: 'asking', index };
    change(form.id, () => ({ tab: index }));
    say([before, questionText(form, index)].filter(Boolean).join(' '), true);
  }

  function recap(before = ''): void {
    const form = formOf();
    if (!active || !form) return;
    active = { ...active, mode: 'recap', recapped: answers(form) };
    const one = form.questions.length === 1;
    const each = form.questions.map((_, i) => (one ? answerOf(form, i) : namedAnswer(form, i)));
    say([before, t(one ? 'form.recapOne' : 'form.recapMany', one ? { answer: each[0]! } : { answers: each.join('; ') })].filter(Boolean).join(' '), true);
  }

  /** The next question without an answer, or the answers read back. */
  function goOn(from: number, before = ''): void {
    const form = formOf();
    if (!form) return;
    const { length } = form.questions;
    for (let step = 1; step <= length; step += 1) {
      const index = (from + step) % length;
      if (!answerOf(form, index)) { ask(index, before); return; }
    }
    recap(before);
  }

  // ── Which form ────────────────────────────────────────────────────────────
  function next(): void {
    active = null;
    for (let card = queue.shift(); card; card = queue.shift()) {
      const form = forms.open({ id: card.id, missionId: card.missionId, questions: card.questions! });
      if (form.status !== 'open') continue;
      active = { id: card.id, mode: 'asking', index: 0, recapped: '' };
      const message = gist(card.message);
      const opening = [
        form.questions.length > 1 ? t('form.opensMany', { count: form.questions.length }) : t('form.opens'),
        ...(message ? [ended(message)] : []),
      ].join(' ');
      // Begun by hand, it goes on from there.
      const open = form.questions.findIndex((_, i) => !answerOf(form, i));
      if (open < 0) recap(opening);
      else ask(open, opening);
      return;
    }
  }

  function onScreen(id: string): void {
    if (mine || !active || id !== active.id) return;
    const form = forms.get(id);
    if (!form || form.status === 'closed') { next(); return; }
    if (form.status !== 'open' || form.tab === active.index) return;
    const turn = screenChange += 1;
    after(SCREEN_MS, () => {
      const now = formOf();
      if (turn !== screenChange || !active || active.id !== id || now?.status !== 'open' || now.tab === active.index) return;
      ask(now.tab);
    });
  }
  const off = forms.onChange(onScreen);

  /** Every card the agent waits on, oldest first. */
  function update(cards: readonly WaitingCard[]): void {
    waiting = cards;
    const here = new Set(cards.map((card) => card.id));
    queue = queue.filter((card) => here.has(card.id));
    let onlyScreen = false;
    for (const card of cards) {
      if (known.has(card.id)) continue;
      known.add(card.id);
      if (card.questions && !needsScreen(card.questions, words, card.message)) {
        queue.push(card);
        continue;
      }
      onlyScreen = true;
      if (card.form) kept.add(card.id);
    }
    if (onlyScreen) say(t('form.onScreen'), false);
    // Settled elsewhere: closing it here moves the call on.
    if (active && !here.has(active.id)) {
      const { id } = active;
      forms.close(id);
      if (active?.id === id) next();
    } else if (!active) next();
  }

  // ── What the person answers ───────────────────────────────────────────────
  const read = (text: string): Reading | null => {
    const form = formOf();
    if (!active || form?.status !== 'open') return null;
    if (active.mode === 'recap' || active.mode === 'changing') return readConfirmation(text, form.questions, words, active.mode === 'changing');
    const reading = readAnswer(text, form.questions, active.index, words);
    // Asked for in their own words: only an order to the form is not one.
    if (active.mode === 'dictating' && ['pick', 'unclear', 'other', 'dictate'].includes(reading.kind)) return { kind: 'text' };
    return reading;
  };

  function tick(form: QuestionForm, index: number, choices: readonly number[], add: boolean): string {
    const question = form.questions[index]!;
    const labels = choices.map((i) => question.options![i]!.label);
    change(form.id, (now) => {
      const before = now.picks[question.question];
      const picked = question.multiSelect
        ? (question.options ?? []).map((option) => option.label).filter((one) => labels.includes(one) || (add && Array.isArray(before) && before.includes(one)))
        : labels[0]!;
      const custom = { ...now.custom };
      if (spoken.get(`${form.id}\n${index}`) === custom[question.question]) delete custom[question.question];
      return { picks: { ...now.picks, [question.question]: picked }, custom };
    });
    return ended(labels.map(label).join(', '));
  }

  function write(form: QuestionForm, index: number, text: string): void {
    const question = form.questions[index]!;
    spoken.set(`${form.id}\n${index}`, text);
    change(form.id, (now) => ({
      picks: { ...now.picks, [question.question]: question.multiSelect ? [] : '' }, custom: { ...now.custom, [question.question]: text },
    }));
  }

  async function settle(id: string, how: 'submit' | 'cancel'): Promise<void> {
    mine = true;
    const sending = forms.settle(id, how);
    mine = false;
    // The daemon's word that the form is over may come before its answer to us.
    if (active?.id === id) active = null;
    const { status } = await sending;
    if (status === 'done') {
      say(t(how === 'submit' ? 'form.sent' : 'form.cancelled'), false);
    } else if (status === 'failed') {
      const held = forms.get(id);
      if (!active && held?.status === 'open') {
        active = { id, mode: 'recap', index: held.tab, recapped: answers(held) };
        say(t('form.sendFailed'), true);
        return;
      }
    } else {
      say(t('form.gone'), false);
    }
    if (!active) next();
  }

  /**
   * Whether the words would answer a form kept for the screen. As a message, a
   * bare "yes" would set the form aside and reach the agent as the very go-ahead
   * the voice may not give. A clear answer to the form being gone through is that
   * one's.
   */
  const refused = (text: string, reading: Reading | null): boolean => (!reading || ['unclear', 'other', 'text', 'screen'].includes(reading.kind))
    && waiting.some((card) => kept.has(card.id) && triesToAnswer(text, card.questions ?? [], words, card.message));

  /** Says again what waits for an answer. */
  function again(before = ''): void {
    if (active?.mode === 'recap') recap(before);
    else if (active?.mode === 'changing') say([before, t('form.whichChange')].filter(Boolean).join(' '), true);
    else if (active) ask(active.index, before);
  }

  /** Whether it was an answer. Otherwise it is a message, and the form is left to it. */
  function hear(text: string): boolean {
    const reading = read(text);
    const form = formOf();
    if (refused(text, reading)) {
      const notice = t('form.onScreen');
      if (reading) again(notice);
      else say(notice, false);
      return true;
    }
    if (!active || !form || !reading) return false;
    const { index, mode } = active;
    /** Every question has its answer. */
    const confirming = mode === 'recap' || mode === 'changing';
    switch (reading.kind) {
      case 'pick': goOn(index, tick(form, index, reading.choices, reading.add)); return true;
      case 'text': write(form, index, text.replace(/\s+/g, ' ').trim()); goOn(index, ended(short(text, 200))); return true;
      case 'dictate': active = { ...active, mode: 'dictating' }; say(t('form.dictate'), true); return true;
      case 'skip':
        if (confirming) { recap(); return true; }
        write(form, index, t('form.skippedAnswer'));
        goOn(index, t('form.skipped'));
        return true;
      case 'repeat': again(); return true;
      case 'screen': say(t('form.onScreen'), false); return true;
      case 'cancel': void settle(form.id, 'cancel'); return true;
      case 'next':
        if (confirming) { recap(); return true; }
        if (answerOf(form, index)) goOn(index);
        else if (form.questions.length > 1) ask((index + 1) % form.questions.length);
        else ask(index);
        return true;
      case 'back':
        ask(confirming ? form.questions.length - 1 : Math.max(0, index - 1));
        return true;
      case 'yes':
        // Said to "which question?", or changed on screen since it was read back: the yes was to something else.
        if (mode !== 'recap' || answers(form) !== active.recapped) recap();
        else void settle(form.id, 'submit');
        return true;
      case 'no':
        if (mode === 'recap' && form.questions.length === 1) { ask(0); return true; }
        active = { ...active, mode: 'changing' };
        say(t('form.whichChange'), true);
        return true;
      case 'change':
        if (reading.question !== null) { ask(reading.question); return true; }
        active = { ...active, mode: 'changing' };
        say(t('form.whichChange'), true);
        return true;
      // Never guessed, and never asked again: the agent would wait behind the form for as long as the doubt lasts.
      case 'unclear':
      case 'other': return false;
    }
  }

  return {
    update,
    hear,
    /** Whether a form is being gone through. */
    active: (): boolean => active !== null,
    /** Whether what the person says may be meant for a form, answered aloud or not. */
    waits: (): boolean => active !== null || waiting.some((card) => kept.has(card.id)),
    /** How sure it is that these words answer the form, for words nobody handed over. */
    certain(text: string): 'yes' | 'later' | 'no' {
      const reading = read(text);
      if (refused(text, reading)) return 'yes';
      if (!reading || reading.kind === 'unclear' || reading.kind === 'other') return 'no';
      // "OK…" may be the start of an answer in their own words.
      return reading.kind === 'text' || reading.kind === 'screen' ? 'later' : 'yes';
    },
    /**
     * The person said something else: it goes to the agent, and the form with it.
     * Returns the answers the form already held, for the agent to read them there:
     * a form set aside tells it none. `''` without any.
     */
    leave(): string {
      const form = formOf();
      // What was just said is about the question being asked: an answer it had is no longer sure.
      const asked = active?.mode === 'asking' || active?.mode === 'dictating' ? active.index : -1;
      const given = form?.status === 'open' ? form.questions.flatMap((_, i) => (i !== asked && answerOf(form, i) ? [namedAnswer(form, i)] : [])) : [];
      active = null;
      queue = [];
      return given.length > 0 ? t('form.given', { answers: given.join('; ') }) : '';
    },
    /** The agent waits for a go-ahead only the screen can give: it reads nothing until then. */
    held: (): boolean => waiting.some((card) => !card.form),
    dispose(): void {
      off();
      active = null;
      queue = [];
    },
  };
}
