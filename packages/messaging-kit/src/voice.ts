/** Speaking through a driver: rendering, cutting, pacing, and no copy of a message already sent. */
import { createHash, randomUUID } from 'node:crypto';
import { DriverError, isDriverError, type Button, type Driver, type OutgoingCard, type OutgoingFile, type Reply } from './driver.js';
import { Pace, patiently } from './pace.js';
import { renderMarkdown, splitMarkdown } from './render.js';

/** Markdown handed to the relay at once: a few messages at most on every platform. */
const RELAY_PIECE = 8_000;
const RELAY_SMALL_PIECE = 2_000;
const REMEMBERED = 500;
/** A file has one attempt with Timon: a platform that asks for a pause gets a longer one than for words. */
const FILE_PATIENCE_MS = 30_000;

export const messageKey = (idempotencyKey: string, index: number): string => createHash('sha256').update(`${idempotencyKey}:${index}`).digest('hex').slice(0, 24);

export class Voice {
  /** What left in this life of the daemon: a step repeated because its end was not recorded sends nothing twice. */
  readonly #sent = new Map<string, string>();
  readonly #pace: Pace;

  constructor(readonly driver: Driver, private readonly signal: AbortSignal, everyMs = 1_000, private readonly maxWaitMs = 8_000) { this.#pace = new Pace(everyMs); }

  /** The messages a text makes, each ready to send. */
  pieces(markdown: string): string[] {
    const { text } = this.driver;
    return text === 'markdown' ? splitMarkdown(markdown, RELAY_PIECE) : renderMarkdown(markdown, text.dialect, text.limit);
  }

  /** Sends one piece of `pieces`. */
  async send(to: { reply: Reply; place: string } | { post: string }, piece: string, key: string, buttons: readonly Button[] = []): Promise<string> {
    const known = this.#sent.get(key);
    if (known !== undefined) return known;
    const place = 'post' in to ? to.post : to.place;
    const send = (text: string, part: string) => this.#pace.run(place, () => patiently(async () => {
      const message = { text, key: part, ...(buttons.length ? { buttons } : {}) };
      if (!('post' in to)) return this.driver.send(to.reply, message);
      if (!this.driver.post) throw new DriverError('not_allowed', 'This platform takes no message out of a conversation');
      return this.driver.post(to.post, message);
    }, { maxWaitMs: this.maxWaitMs, signal: this.signal }), this.signal);

    let id = '';
    try { id = await send(piece, key); }
    catch (error) {
      // The relay counts messages, not characters: dense text can need more of them than it accepts.
      if (this.driver.text !== 'markdown' || !isDriverError(error, 'too_large') || piece.length <= RELAY_SMALL_PIECE) throw error;
      for (const [index, part] of splitMarkdown(piece, RELAY_SMALL_PIECE).entries()) {
        const partKey = messageKey(key, index);
        id = this.#sent.get(partKey) ?? await send(part, partKey);
        this.#remember(partKey, id);
      }
    }
    this.#remember(key, id);
    return id;
  }

  /** Sends one file, in its turn among the messages of the place. */
  async file(to: { reply: Reply; place: string }, file: OutgoingFile, signal: AbortSignal): Promise<void> {
    const { driver } = this;
    if (!driver.sendFile) throw new DriverError('not_allowed', 'This platform takes no file');
    const ending = AbortSignal.any([this.signal, signal]);
    await this.#pace.run(to.place, () => patiently(async () => {
      // Its turn came after Timon had given up: nothing may leave any more.
      if (ending.aborted) throw new DriverError('unavailable', 'The file took too long');
      await driver.sendFile!(to.reply, file, ending);
    }, { maxWaitMs: FILE_PATIENCE_MS, signal: ending }), this.signal);
  }

  /** Sends one HTML card, in its turn among the messages of the place. */
  async card(to: { reply: Reply; place: string }, card: OutgoingCard, signal: AbortSignal): Promise<void> {
    const { driver } = this;
    if (!driver.sendCard) throw new DriverError('not_allowed', 'This platform takes no card');
    const ending = AbortSignal.any([this.signal, signal]);
    await this.#pace.run(to.place, () => patiently(async () => {
      if (ending.aborted) throw new DriverError('unavailable', 'The card took too long');
      await driver.sendCard!(to.reply, card, ending);
    }, { maxWaitMs: this.maxWaitMs, signal: ending }), this.signal);
  }

  /** A short notice of the kit. Returns the id of its last message. */
  async say(to: { reply: Reply; place: string }, markdown: string, buttons: readonly Button[] = []): Promise<{ id: string; piece: string }> {
    const pieces = this.pieces(markdown);
    const key = randomUUID();
    let id = '';
    for (const [index, piece] of pieces.entries()) id = await this.send(to, piece, messageKey(key, index), index === pieces.length - 1 ? buttons : []);
    return { id, piece: pieces.at(-1) ?? '' };
  }

  /** False when this platform or this message cannot be changed. */
  async edit(to: { reply: Reply; place: string }, id: string, text: string, buttons: readonly Button[] = []): Promise<boolean> {
    const { edit } = this.driver;
    if (!edit) return false;
    try {
      await this.#pace.run(to.place, () => patiently(() => edit.call(this.driver, to.reply, id, { text, ...(buttons.length ? { buttons } : {}) }), { maxWaitMs: this.maxWaitMs, signal: this.signal }), this.signal);
      return true;
    } catch (error) {
      if (isDriverError(error, 'not_allowed') || isDriverError(error, 'platform_error') || isDriverError(error, 'bad_request')) return false;
      throw error;
    }
  }

  #remember(key: string, id: string): void {
    this.#sent.set(key, id);
    for (const oldest of this.#sent.keys()) { if (this.#sent.size <= REMEMBERED) break; this.#sent.delete(oldest); }
  }
}
