/**
 * The questions and permission requests of an agent, as messages with buttons.
 * Timon decides who may answer; what is here only shows, carries the answer,
 * and never leaves buttons on a question that is over.
 */
import type { PluginContext, PluginPromptChoice, PluginPromptOutcome, PluginTransportPrompt } from '../../sdk/src/index.js';
import type { ChatText } from './chat-texts.js';
import type { Button, InboundEvent, Reply } from './driver.js';
import type { Voice } from './voice.js';

/** Where a prompt is shown, and for whom. */
export type PromptTurn = { reply: Reply; place: string; author: string; key: string };

type Open = {
  prompt: PluginTransportPrompt;
  turn: PromptTurn;
  /** The message that carries the buttons, and its text once rendered. */
  message: string;
  piece: string;
  buttons: boolean;
  picked: Set<string>;
  /** Times the agent was seen at work since: it has its answer from elsewhere. */
  working: number;
};
/** Kept on disk, without a word of the question: what is needed to take the buttons away after a restart. */
type Saved = { reply: Reply; place: string; message: string };

/** What the prompts of a connection need from its listener of the moment. */
export type PromptPort = {
  voice: Voice;
  text: ChatText;
  answer(promptId: string, choice: PluginPromptChoice, senderId: string): Promise<PluginPromptOutcome>;
  isOwner(senderId: string): Promise<boolean>;
  /** Somebody Timon does not know gets no word from here: one answer a day is all they get, and Timon counts it. */
  mayTalk(event: InboundEvent): Promise<boolean>;
};

const CONFIRM = '!done';
/** `!done` and a choice id never collide: a choice id starts with a letter. */
const MAX_LABEL = 80;
const LONG_LABEL = 40;
const REMEMBERED = 200;

const shorten = (text: string, max: number): string => (text.length <= max ? text : `${text.slice(0, max - 1).replace(/[\ud800-\udbff]$/, '')}…`);
const oneLine = (text: string): string => text.replace(/\s+/g, ' ').trim();

/** Prefix of what is kept for the questions of a connection. */
export const promptsKey = (connectionId: string): string => `prompt/${connectionId}/`;

/** The prompts of one connection. They outlive its listener, as they do in Timon: a changed setting opens a new one. */
export class Prompts {
  readonly #open = new Map<string, Open>();
  /** Over: a late press says nothing more. */
  readonly #over = new Set<string>();
  #port: PromptPort | undefined;

  constructor(private readonly kv: PluginContext['storage']['kv'], private readonly connectionId: string) {}

  /** A listener opened. Questions of an earlier life of the daemon are gone from Timon: their buttons go too. */
  async attach(port: PromptPort): Promise<void> {
    this.#port = port;
    for (const { key, value } of await this.kv.list(this.#key(''))) {
      if (this.#open.has(key.slice(this.#key('').length))) continue;
      const { reply, place, message } = value as Saved;
      await port.voice.edit({ reply, place }, message, port.voice.pieces(port.text('closed'))[0] ?? '').catch(() => false);
      await this.kv.del(key);
    }
  }

  async ask(prompt: PluginTransportPrompt, turn: PromptTurn): Promise<void> {
    const port = this.#port;
    if (!port) throw new Error('The connection is not open');
    const { voice, text } = port;
    // Several choices are ticked one by one, which only a message that changes can show.
    const buttons = prompt.choices.length > 0 && prompt.choices.length < (voice.driver.maxButtons ?? 25) && (!prompt.multiple || voice.driver.edit !== undefined);
    const open: Open = { prompt, turn, message: '', piece: '', buttons, picked: new Set(), working: 0 };
    const listed = prompt.kind === 'question' && (!buttons || prompt.choices.some(({ label, description }) => description || label.length > LONG_LABEL));
    const markdown = [
      prompt.text,
      ...(listed ? [prompt.choices.map(({ label, description }, index) => `${index + 1}. **${oneLine(label)}**${description ? `: ${oneLine(description)}` : ''}`).join('\n')] : []),
      ...(!buttons && prompt.choices.length ? [`_${text(prompt.multiple ? 'typeNumbers' : 'typeNumber')}_`] : []),
      ...(prompt.freeText && prompt.choices.length ? [`_${text('ownWords')}_`] : []),
    ].join('\n\n');
    // Known before it is sent: someone quick can press while the platform still answers us.
    this.#open.set(prompt.id, open);
    try {
      const said = await voice.say(turn, markdown, buttons ? this.#buttons(open, text) : []);
      open.message = said.id;
      open.piece = said.piece;
    } catch (error) { this.#open.delete(prompt.id); throw error; }
    if (!buttons || !voice.driver.edit) return;
    if (this.#open.get(prompt.id) !== open) await voice.edit(turn, open.message, open.piece);
    else {
      await this.kv.set(this.#key(prompt.id), { reply: turn.reply, place: turn.place, message: open.message } satisfies Saved);
    }
  }

  /** A button of a prompt was pressed. */
  async press(event: InboundEvent): Promise<void> {
    const port = this.#port;
    const [id = '', choice = ''] = (event.action?.value ?? '').split(/:(.*)/s);
    if (!port || !id || this.#over.has(id)) return;
    const { voice, text } = port;
    const open = this.#open.get(id);
    if (open?.prompt.multiple && choice !== CONFIRM) {
      if (!open.prompt.choices.some((item) => item.id === choice)) return;
      if (event.sender.id !== open.turn.author && !await port.isOwner(event.sender.id)) { await this.#notYours(event); return; }
      if (!open.picked.delete(choice)) open.picked.add(choice);
      await voice.edit(open.turn, open.message, open.piece, this.#buttons(open, text));
      return;
    }
    if (open?.prompt.multiple && open.picked.size === 0) return;
    const picked = open?.prompt.multiple ? [...open.picked] : [choice];
    await this.#settleWith(await port.answer(id, open?.prompt.multiple ? picked : choice, event.sender.id), id, picked, event);
  }

  /**
   * The numbers of a question shown without buttons. False: the message is
   * something else, a number from somebody the question is not for included.
   */
  async typed(event: InboundEvent): Promise<boolean> {
    const port = this.#port;
    const open = [...this.#open.values()].find(({ prompt, buttons }) => !buttons && prompt.choices.length > 0 && prompt.conversationKey === event.conversation);
    if (!port || !open || !/^\s*\d{1,2}(?:\s*[,;\s]\s*\d{1,2})*\s*$/.test(event.text)) return false;
    const picked = [...new Set(event.text.match(/\d+/g))].map((number) => open.prompt.choices[Number(number) - 1]?.id);
    if (!picked.every((item) => item !== undefined) || (picked.length > 1 && !open.prompt.multiple)) return false;
    // A stranger's number is a message like any other: Timon refuses it, and notes who asks.
    if (!await port.mayTalk(event)) return false;
    const outcome = await port.answer(open.prompt.id, open.prompt.multiple ? picked : picked[0]!, event.sender.id);
    // Taken as their words: swallowing it would lose what they wrote.
    if (outcome === 'invalid' || outcome === 'forbidden') return false;
    if (outcome === 'gone' && event.sender.id !== open.turn.author && !await port.isOwner(event.sender.id)) {
      await this.#close(open, 'settled');
      return false;
    }
    await this.#settleWith(outcome, open.prompt.id, picked, event);
    return true;
  }

  /** Someone who may answer wrote in their own words: Timon took them as the answer. */
  async answeredInWords(event: InboundEvent): Promise<void> {
    if (event.text.trimStart().startsWith('/') || event.files?.length) return;
    for (const open of [...this.#open.values()]) {
      if (open.prompt.kind !== 'question' || open.prompt.conversationKey !== event.conversation) continue;
      if (event.sender.id === open.turn.author || await this.#port?.isOwner(event.sender.id)) await this.#close(open, null);
    }
  }

  /** Whether a question of this turn waits in the chat. */
  waiting(turnKey: string): boolean { return [...this.#open.values()].some(({ turn }) => turn.key === turnKey); }

  /** The agent is at work again: what it asked was settled in Timon. Twice, since the first look may be older than the question. */
  async working(turnKey: string): Promise<void> {
    for (const open of [...this.#open.values()]) if (open.turn.key === turnKey && ++open.working >= 2) await this.#close(open, 'settled');
  }
  async finished(turnKey: string): Promise<void> {
    for (const open of [...this.#open.values()]) if (open.turn.key === turnKey) await this.#close(open, 'settled');
  }

  async #settleWith(outcome: PluginPromptOutcome, id: string, picked: readonly string[], event: InboundEvent): Promise<void> {
    const { voice, text } = this.#port!;
    if (outcome === 'invalid') return;
    if (outcome === 'forbidden') { await this.#notYours(event); return; }
    const open = this.#open.get(id);
    if (open) { await this.#close(open, outcome === 'gone' ? 'settled' : picked); return; }
    // Asked before a restart, or closed while the answer was on its way.
    if (!await this.#port!.mayTalk(event) || this.#over.has(id)) return;
    this.#forget(id);
    await voice.say({ reply: event.reply, place: event.place.id }, text('closed'));
  }

  async #notYours(event: InboundEvent): Promise<void> {
    const { voice, text, mayTalk } = this.#port!;
    if (await mayTalk(event)) await voice.say({ reply: event.reply, place: event.place.id }, text('notYours'));
  }

  /** `how`: the choices that were taken, or that it was settled elsewhere, or nothing to add. */
  async #close(open: Open, how: readonly string[] | 'settled' | null): Promise<void> {
    const { prompt, turn } = open;
    const port = this.#port;
    if (!this.#open.delete(prompt.id) || !port) return;
    this.#forget(prompt.id);
    const { voice, text } = port;
    const labels = Array.isArray(how) ? prompt.choices.filter(({ id }) => how.includes(id)).map((choice) => `✓ ${this.#label(prompt, choice, text)}`) : [];
    const note = how === 'settled' ? text('settled') : labels.join(', ');
    if (open.message && open.buttons) {
      const [added = ''] = note ? voice.pieces(`**${note}**`) : [];
      const whole = added ? `${open.piece}\n\n${added}` : open.piece;
      const { text: rendering } = voice.driver;
      const fits = rendering === 'markdown' || whole.length <= rendering.limit;
      if (await voice.edit(turn, open.message, fits ? whole : added)) { await this.kv.del(this.#key(prompt.id)); return; }
    }
    await this.kv.del(this.#key(prompt.id));
    // Buttons that stay must at least not look like they still wait.
    if (how === 'settled') await voice.say(turn, text('settled'));
  }

  #forget(id: string): void {
    this.#over.add(id);
    for (const oldest of this.#over) { if (this.#over.size <= REMEMBERED) break; this.#over.delete(oldest); }
  }
  #key(id: string): string { return `${promptsKey(this.connectionId)}${id}`; }

  #label(prompt: PluginTransportPrompt, choice: { id: string; label: string }, text: ChatText): string {
    if (prompt.kind === 'permission' && (choice.id === 'allow' || choice.id === 'deny')) return text(choice.id);
    return oneLine(choice.label);
  }
  #buttons({ prompt, picked }: Open, text: ChatText): Button[] {
    const buttons = prompt.choices.map((choice) => ({
      id: choice.id, value: `${prompt.id}:${choice.id}`,
      label: shorten(`${picked.has(choice.id) ? '✓ ' : ''}${this.#label(prompt, choice, text)}`, MAX_LABEL) || choice.id,
    }));
    return prompt.multiple ? [...buttons, { id: CONFIRM, value: `${prompt.id}:${CONFIRM}`, label: text('done') }] : buttons;
  }
}
