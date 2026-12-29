/**
 * The first question of the welcome, and what the person answered.
 *
 * Timon asks it itself, on screen, the instant the page opens: its words and its
 * three choices are fixed (`setupChat.first` in the app's locales, the same ones
 * the `timon-main-agent-setup` skill names), so no model is needed to say them. A
 * model starts with the answer, which is kept here first: a launch that fails, an
 * AI not ready yet, a page reloaded or a second tab all find it again.
 */
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { dbApi } from './db.js';

const FIRST_ANSWER_KEY = 'onboarding.mainAgent.firstAnswer.v1';

/** The question as it was read, in the person's language, and what they picked, typed, or both. */
export const FirstAnswerSchema = z.object({
  question: z.string().trim().min(1).max(500),
  options: z.array(z.string().min(1).max(200)).max(6),
  choice: z.string().max(200).optional(),
  text: z.string().trim().max(200_000).optional(),
}).strict()
  .refine((a) => Boolean(a.choice || a.text), 'an answer holds a choice or a text')
  .refine((a) => !a.choice || a.options.includes(a.choice), 'the choice is one of the options');

export type FirstAnswer = z.infer<typeof FirstAnswerSchema>;

type Stored = { ownerUserId: string; answer: FirstAnswer };

/** What this account answered, `null` while the question waits. */
export function firstAnswer(ownerUserId: string): FirstAnswer | null {
  const raw = dbApi.getAllSettings()[FIRST_ANSWER_KEY];
  if (!raw) return null;
  try {
    const stored = JSON.parse(raw) as Partial<Stored>;
    if (stored.ownerUserId !== ownerUserId) return null;
    return FirstAnswerSchema.safeParse(stored.answer).data ?? null;
  } catch { return null; }
}

export function recordFirstAnswer(ownerUserId: string, answer: FirstAnswer): void {
  dbApi.setSetting(FIRST_ANSWER_KEY, JSON.stringify({ ownerUserId, answer } satisfies Stored));
}

/** The welcome is over: the conversation holds the answer, nothing reads it here any more. */
export function forgetFirstAnswer(): void {
  dbApi.deleteSetting(FIRST_ANSWER_KEY);
}

/** What the brief says of it: the model reads the question it did not ask, and the answer it starts from. */
export function firstAnswerBrief({ question, options, choice, text }: FirstAnswer): string {
  const lines = [
    'Timon has already greeted them and asked your preset\'s question for you. They read, word for word:',
    '', `> ${question}`, ...options.map((label, i) => `> ${i + 1}. ${label}`), '',
  ];
  if (choice) lines.push(`They picked choice ${options.indexOf(choice) + 1}: "${choice}".`);
  if (text) lines.push(choice ? 'And they typed:' : 'They picked none of the choices, and typed:', '', text, '');
  lines.push('That is their first answer: start from it now. Never greet them again, and never ask that question again.');
  return lines.join('\n');
}

/**
 * The question card and its answer, as the thread keeps those an agent asks
 * itself: written before the first turn, so that the conversation opens on them
 * after a reload, in another tab and in its history.
 */
export function firstAnswerEvents({ question, options, choice, text }: FirstAnswer): Array<{ type: string; payload: object }> {
  const id = randomUUID();
  const value = text ? { ...(choice ? { choice } : {}), text } : choice;
  const input = { questions: [{ question, options: options.map((label) => ({ label })) }] };
  return [
    { type: 'permission_request', payload: { id, tool_name: 'ask_user', input } },
    {
      type: 'permission_resolved',
      payload: { id, behavior: 'allow', decision: { behavior: 'allow', updatedInput: { answers: { [question]: value } } }, origin: 'ui_form_submit' },
    },
  ];
}
