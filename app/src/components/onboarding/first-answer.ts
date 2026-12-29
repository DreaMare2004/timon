/**
 * The first question of the welcome, which Timon asks itself: its words are
 * fixed, so the page writes them in the person's language the moment it opens,
 * without waiting for a model (`first-question.tsx` draws it). The daemon says
 * which preset and which first name; the answer goes to it and starts the agent.
 */
import type { AskUserQuestion } from '@/lib/ask-user-answers';
import { t } from '@/lib/i18n';
import { machineScopedStorage } from '@/lib/machines/machine-storage';

/** What the daemon keeps (`FirstAnswerSchema`): the question as it was read, and a choice, a text, or both. */
export type FirstAnswer = { question: string; options: string[]; choice?: string; text?: string };

/** `first` of the step's status, while the step waits. */
export type FirstQuestionFacts = { preset: string; firstName: string | null; answer: FirstAnswer | null };

type Choice = { label: string; hint?: string };

/** In the order the `timon-main-agent-setup` skill names them (a test holds the two together). */
const CHOICES: Readonly<Record<string, readonly Choice[]>> = {
  assist: [{ label: 'week' }, { label: 'list' }, { label: 'meeting' }],
  code: [{ label: 'demo', hint: 'demoHint' }, { label: 'folder', hint: 'folderHint' }, { label: 'page' }],
  watch: [{ label: 'ai' }, { label: 'news' }, { label: 'competitors' }],
  write: [{ label: 'email' }, { label: 'post' }, { label: 'minutes' }],
  custom: [{ label: 'email' }, { label: 'week' }, { label: 'show' }],
};

export const FIRST_QUESTION_PRESETS = Object.keys(CHOICES);

export function firstQuestion({ preset, firstName }: Pick<FirstQuestionFacts, 'preset' | 'firstName'>): AskUserQuestion {
  const known = Object.hasOwn(CHOICES, preset) ? preset : 'custom';
  const words = (key: string): string => t(`setupChat.first.${known}.${key}`);
  const hello = firstName ? t('setupChat.first.hello', { name: firstName }) : t('setupChat.first.helloPlain');
  return {
    question: t('setupChat.first.asked', { hello, question: words('question') }),
    options: CHOICES[known]!.map(({ label, hint }) => ({ label: words(label), ...(hint ? { description: words(hint) } : {}) })),
  };
}

/** The answer given in the card, or typed in the message box. */
export function firstAnswerOf(question: AskUserQuestion, given: { choice?: string; text?: string }): FirstAnswer | null {
  const text = given.text?.trim();
  if (!given.choice && !text) return null;
  return {
    question: question.question,
    options: (question.options ?? []).map((option) => option.label),
    ...(given.choice ? { choice: given.choice } : {}),
    ...(text ? { text } : {}),
  };
}

/**
 * The answer on its way: kept in this tab until the daemon says it holds it, so
 * that a daemon out of reach, then a reload, lose nothing.
 */
const SENDING_KEY = 'timon.setup.answer';

export function keepSending(answer: FirstAnswer): void {
  try { machineScopedStorage(sessionStorage).setItem(SENDING_KEY, JSON.stringify(answer)); } catch { /* private mode */ }
}

export function answerSent(): void {
  try { machineScopedStorage(sessionStorage).removeItem(SENDING_KEY); } catch { /* private mode */ }
}

export function readSending(): FirstAnswer | null {
  try {
    const raw = JSON.parse(machineScopedStorage(sessionStorage).getItem(SENDING_KEY) ?? 'null') as Partial<FirstAnswer> | null;
    return raw && typeof raw.question === 'string' && Array.isArray(raw.options) && (raw.choice || raw.text) ? raw as FirstAnswer : null;
  } catch { return null; }
}
