/**
 * The `question` forms the person can answer, as this window holds them: what is
 * ticked and typed, the question shown, and whether the answer has left.
 *
 * One state per form, outside any component, because more than one hand fills
 * it: the card above the composer, and a call that reads the form aloud and
 * ticks what was said. Both see each other's changes at once, and the form
 * leaves a single time whoever sends it.
 */
import { useCallback, useSyncExternalStore } from 'react';
import { clearAskDraft, loadAskDraft, saveAskDraft, sessionDraftStorage } from '@/lib/ask-user-draft';
import { askFormComplete, buildAskAnswers, type AskUserQuestion } from '@/lib/ask-user-answers';
import { resolveCard, type CardResolution } from '@/lib/resolve-card';

export type QuestionForm = Readonly<{
  /** The request the daemon waits on. */
  id: string;
  missionId: string | null;
  questions: readonly AskUserQuestion[];
  picks: Readonly<Record<string, string | string[]>>;
  custom: Readonly<Record<string, string>>;
  /** The question shown. */
  tab: number;
  /** `sending`: an answer is on its way. `closed`: it was taken, or the form is gone. */
  status: 'open' | 'sending' | 'closed';
}>;

export type QuestionFormSource = {
  id: string;
  missionId: string | null;
  questions: readonly AskUserQuestion[];
  /** The card expired and is still answerable: the daemon finds it through its mission. */
  late?: boolean;
};

export type FormChange = Partial<Pick<QuestionForm, 'picks' | 'custom' | 'tab'>>;

/** The refusal an agent reads when the person closes the form without answering. */
export const DENY_FORM_CANCELLED =
  'The user closed the form without answering ("Cancel" button). This is NOT a refusal '
  + "of your request: they saw the questions and did not decide. Rephrase more simply, or "
  + "proceed while clearly stating the assumption you are making for lack of an answer.";

/** Answered forms kept in memory, so a late reader still finds them closed. */
const MAX_FORMS = 50;

type Held = { form: QuestionForm; late: boolean };
const forms = new Map<string, Held>();
const listeners = new Set<(id: string) => void>();

function publish(id: string): void {
  for (const listener of [...listeners]) listener(id);
}

/** Mutable copies for the helpers that take the shape of a component's state. */
const questionsOf = (form: QuestionForm): AskUserQuestion[] => [...form.questions];
const picksOf = (form: QuestionForm): Record<string, string | string[]> => ({ ...form.picks });
const customOf = (form: QuestionForm): Record<string, string> => ({ ...form.custom });

/** The form of a card, started from the draft of the same questions when there is one. */
export function openQuestionForm(source: QuestionFormSource): QuestionForm {
  const known = forms.get(source.id);
  if (known) {
    known.late ||= source.late === true;
    return known.form;
  }
  const questions = [...source.questions];
  const draft = loadAskDraft(sessionDraftStorage(), source.missionId, questions);
  const form: QuestionForm = {
    id: source.id,
    missionId: source.missionId,
    questions,
    // Nothing ticked by default: a preselected option is a choice the user never made.
    picks: draft?.picks ?? Object.fromEntries(questions.map((q) => [q.question, q.multiSelect ? [] : ''])),
    custom: draft?.custom ?? {},
    tab: 0,
    status: 'open',
  };
  forms.set(source.id, { form, late: source.late === true });
  for (const [id, held] of forms) {
    if (forms.size <= MAX_FORMS) break;
    if (id !== source.id && held.form.status === 'closed') forms.delete(id);
  }
  return form;
}

export function questionForm(id: string): QuestionForm | null {
  return forms.get(id)?.form ?? null;
}

/** Changes an open form. False when it can no longer be changed. */
export function changeQuestionForm(id: string, change: (form: QuestionForm) => FormChange): boolean {
  const held = forms.get(id);
  if (!held || held.form.status !== 'open') return false;
  const next = { ...held.form, ...change(held.form) };
  held.form = { ...next, tab: Math.max(0, Math.min(next.tab, next.questions.length - 1)) };
  saveAskDraft(sessionDraftStorage(), held.form.missionId, questionsOf(held.form), { picks: picksOf(held.form), custom: customOf(held.form) });
  publish(id);
  return true;
}

export type FormSettled =
  | CardResolution
  /** Nothing was sent: a question has no answer, or the answer already left. */
  | { status: 'incomplete' }
  | { status: 'busy' };

/**
 * Sends the answers, or closes the form without any. The first one to settle a
 * form wins: a click and a spoken "yes" at the same moment send it once.
 */
export async function settleQuestionForm(id: string, how: 'submit' | 'cancel'): Promise<FormSettled> {
  const held = forms.get(id);
  if (!held || held.form.status !== 'open') return { status: 'busy' };
  const { form, late } = held;
  const [questions, picks, custom] = [questionsOf(form), picksOf(form), customOf(form)];
  if (how === 'submit' && !askFormComplete(questions, picks, custom)) return { status: 'incomplete' };
  const mark = (status: QuestionForm['status']): void => {
    if (forms.get(id) !== held || held.form.status === 'closed') return;
    held.form = { ...held.form, status };
    publish(id);
  };
  mark('sending');
  const settled = await resolveCard(id, {
    ...(how === 'submit'
      ? { behavior: 'allow', origin: 'ui_form_submit', updatedInput: { answers: buildAskAnswers(questions, picks, custom) } }
      : { behavior: 'deny', origin: 'ui_form_cancel', message: DENY_FORM_CANCELLED }),
    ...(late && form.missionId ? { mission_id: form.missionId } : {}),
  }, form.missionId);
  if (settled.status === 'done' && how === 'submit') clearAskDraft(sessionDraftStorage(), form.missionId, questions);
  mark(settled.status === 'failed' ? 'open' : 'closed');
  return settled;
}

/** The daemon settled the card: answered elsewhere, set aside, expired. */
export function closeQuestionForm(id: string): void {
  const held = forms.get(id);
  if (!held || held.form.status === 'closed') return;
  held.form = { ...held.form, status: 'closed' };
  publish(id);
}

/** The card expired and can still be answered: its form takes answers again. */
export function reopenQuestionForm(id: string): void {
  const held = forms.get(id);
  if (!held || held.form.status === 'open') return;
  held.form = { ...held.form, status: 'open' };
  held.late = true;
  publish(id);
}

export function onQuestionForm(listener: (id: string) => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** The live form of a card; `null` for a card that has none. */
export function useQuestionForm(source: QuestionFormSource | null): QuestionForm | null {
  const id = source?.id ?? null;
  const subscribe = useCallback((changed: () => void) => onQuestionForm((which) => { if (which === id) changed(); }), [id]);
  const read = (): QuestionForm | null => (source ? openQuestionForm(source) : null);
  return useSyncExternalStore(subscribe, read, () => null);
}

export function resetQuestionFormsForTest(): void {
  forms.clear();
}
