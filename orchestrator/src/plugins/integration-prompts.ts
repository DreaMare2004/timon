/**
 * An agent's questions and permission requests, carried to the conversation of
 * the message it is answering. In memory, like the cards themselves: both end
 * with the daemon. A prompt is good for one answer, for one card of one mission.
 */
import { randomBytes } from 'node:crypto';
import { visibleLabel, visibleText } from '../third-party-text.js';
import type { PluginPromptChoice, PluginPromptOutcome, PluginTransportPrompt } from './integration-types.js';

export const MAX_ANSWER = 8_000;
/** A command nobody can read whole in a chat is not approved from a chat. */
const MAX_PERMISSION_TEXT = 2_500;
const MAX_OPEN = 1_000;

export type PromptQuestion = {
  question: string; multiple: boolean; options: readonly { label: string; description: string | null }[];
};
export type PromptCard = { id: string; missionId: string; expiresAt: number | null } & (
  | { kind: 'question'; questions: readonly PromptQuestion[] }
  | { kind: 'permission'; toolName: string; input: unknown }
);
/** The turn the agent is working on when it asks. */
export type PromptTurn = { connectionId: string; conversationKey: string | null; replyContext: PluginTransportPrompt['replyContext'] };
export type AnswerValue = string | string[] | { text: string };
type Flow = { card: PromptCard; turn: PromptTurn; index: number; answers: Record<string, AnswerValue> };
type Open = { prompt: PluginTransportPrompt; flow: Flow };

/** What became of an answer: more to ask, or the card's decision to pass on. */
export type PromptStep =
  | { outcome: Exclude<PluginPromptOutcome, 'accepted'> }
  | { outcome: 'accepted'; next: PluginTransportPrompt }
  | { outcome: 'accepted'; card: PromptCard; decision: { answers: Record<string, AnswerValue> } | { allow: boolean } };

/** The fields of a shell call that change nothing of what runs. */
const SHELL_NOTES = new Set(['command', 'description', 'timeout']);
const MAX_TOOL_NAME = 120;

/**
 * The request in words, or null when it cannot be shown whole. "Allow" covers
 * the entire input, so the command stands alone only for a shell call that
 * holds nothing else of weight; any other input is shown field by field.
 */
export function permissionText(toolName: string, input: unknown, redact: (text: string) => string): string | null {
  const record = input && typeof input === 'object' && !Array.isArray(input) ? input as Record<string, unknown> : null;
  // Leaving the sandbox is decided in Timon, never from a button in a chat.
  if (record?.dangerouslyDisableSandbox !== undefined && record.dangerouslyDisableSandbox !== false) return null;
  const plainShell = toolName === 'Bash' && record !== null && Object.keys(record).every((key) => SHELL_NOTES.has(key));
  const detail = plainShell && typeof record.command === 'string' ? record.command : JSON.stringify(input ?? {}, null, 2);
  // What a chat would hide (a direction mark, a control) is a reason to look at it in Timon.
  if (visibleText(detail) !== detail.replace(/\r\n/g, '\n').trim()) return null;
  // Some agents put the call itself in the tool's name: it is not cut either.
  if (visibleLabel(toolName, MAX_TOOL_NAME) !== toolName) return null;
  const fence = '`'.repeat(Math.max(3, ...[...detail.matchAll(/`+/g)].map((run) => run[0].length + 1)));
  const text = `The agent asks to use **${redact(toolName)}**:\n${fence}\n${redact(detail)}\n${fence}`;
  return text.length > MAX_PERMISSION_TEXT ? null : text;
}

export class IntegrationPrompts {
  readonly #open = new Map<string, Open>();
  constructor(private readonly redact: (text: string) => string) {}

  /** The first prompt of a card, or null when only Timon can show it. */
  start(card: PromptCard, turn: PromptTurn): PluginTransportPrompt | null {
    if (this.#open.size >= MAX_OPEN || (card.kind === 'question' && !card.questions.length)) return null;
    return this.ask({ card, turn, index: 0, answers: {} });
  }
  private ask(flow: Flow): PluginTransportPrompt | null {
    const { card, turn } = flow;
    const base = { id: randomBytes(12).toString('base64url'), replyContext: turn.replyContext, conversationKey: turn.conversationKey, expiresAt: card.expiresAt };
    let prompt: PluginTransportPrompt;
    if (card.kind === 'permission') {
      const text = permissionText(card.toolName, card.input, this.redact);
      if (text === null) return null;
      prompt = { ...base, kind: 'permission', text, multiple: false, freeText: false, choices: [{ id: 'allow', label: 'Allow once' }, { id: 'deny', label: 'Deny' }] };
    } else {
      const question = card.questions[flow.index]!;
      prompt = {
        ...base, kind: 'question', text: this.redact(question.question), multiple: question.multiple, freeText: true,
        choices: question.options.map((option, index) => ({
          id: `o${index + 1}`, label: this.redact(option.label), ...(option.description ? { description: this.redact(option.description) } : {}),
        })),
      };
    }
    this.#open.set(prompt.id, { prompt, flow });
    return prompt;
  }

  get(connectionId: string, promptId: string): PluginTransportPrompt | undefined {
    const open = this.#open.get(promptId);
    return open?.flow.turn.connectionId === connectionId ? open.prompt : undefined;
  }
  missionOf(promptId: string): string | undefined { return this.#open.get(promptId)?.flow.card.missionId; }
  /** The question a plain message of this conversation answers. */
  question(connectionId: string, conversationKey: string): PluginTransportPrompt | undefined {
    for (const { prompt, flow } of this.#open.values()) {
      if (prompt.kind === 'question' && flow.turn.connectionId === connectionId && flow.turn.conversationKey === conversationKey) return prompt;
    }
    return undefined;
  }

  /** The caller has checked who answers. The prompt is spent before anything else happens. */
  answer(connectionId: string, promptId: string, choice: PluginPromptChoice): PromptStep {
    const open = this.#open.get(promptId);
    if (!open || open.flow.turn.connectionId !== connectionId) return { outcome: 'gone' };
    const { prompt, flow } = open;
    if (prompt.expiresAt !== null && prompt.expiresAt <= Date.now()) { this.#open.delete(promptId); return { outcome: 'gone' }; }
    if (flow.card.kind === 'permission') {
      if (choice !== 'allow' && choice !== 'deny') return { outcome: 'invalid' };
      this.#open.delete(promptId);
      return { outcome: 'accepted', card: flow.card, decision: { allow: choice === 'allow' } };
    }
    const question = flow.card.questions[flow.index]!;
    const value = questionValue(question, choice);
    if (value === null) return { outcome: 'invalid' };
    this.#open.delete(promptId);
    const answers = { ...flow.answers, [question.question]: value };
    if (flow.index + 1 < flow.card.questions.length) {
      const next = this.ask({ ...flow, index: flow.index + 1, answers });
      return next ? { outcome: 'accepted', next } : { outcome: 'gone' };
    }
    return { outcome: 'accepted', card: flow.card, decision: { answers } };
  }

  /** The card was answered in Timon, expired, or its mission ended. */
  close(cardId: string): void {
    for (const [id, { flow }] of this.#open) if (flow.card.id === cardId) this.#open.delete(id);
  }
}

function questionValue(question: PromptQuestion, choice: PluginPromptChoice): AnswerValue | null {
  const label = (id: unknown): string | undefined => {
    const index = typeof id === 'string' ? /^o([1-9])$/.exec(id) : null;
    return index ? question.options[Number(index[1]) - 1]?.label : undefined;
  };
  if (typeof choice === 'string') {
    const picked = label(choice);
    return picked === undefined ? null : question.multiple ? [picked] : picked;
  }
  if (Array.isArray(choice)) {
    const picked = [...new Set(choice)].map(label);
    return question.multiple && picked.length > 0 && picked.every((item): item is string => item !== undefined) ? picked : null;
  }
  const text = choice && typeof choice === 'object' && 'text' in choice && typeof choice.text === 'string' ? visibleText(choice.text) : '';
  if (!text || text.length > MAX_ANSWER) return null;
  const typed = question.options.find((option) => option.label.toLowerCase() === text.toLowerCase());
  if (typed) return question.multiple ? [typed.label] : typed.label;
  return question.options.length ? { text } : text;
}
