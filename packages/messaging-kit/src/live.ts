/**
 * One open connection: what arrives goes to Timon, what Timon does shows in the
 * chat. Who may talk to the agent is Timon's decision alone; this code never
 * makes it, it only avoids downloading the files of somebody Timon will refuse,
 * and saying more to them than Timon asks.
 */
import type {
  PluginConnectionAccess, PluginInboundAttachment, PluginInboundResult, PluginJsonObject, PluginJsonValue, PluginLog, PluginReplyProgress,
  PluginReplyStatus, PluginTransportDelivery, PluginTransportPlaces, PluginTransportPost, PluginTransportPrompt, PluginTransportReply, PluginTransportSink,
} from '../../sdk/src/index.js';
import type { ChatText } from './chat-texts.js';
import type { CardTapStatus, Driver, InboundEvent, ReactionState, RemoteFile, Reply } from './driver.js';
import type { Prompts, PromptTurn } from './prompts.js';
import { messageKey, Voice } from './voice.js';

const MAX_FILES = 10;
const MAX_FILE_BYTES = 18 * 1024 * 1024;
/** The relay tells the person that Timon is offline after 60 seconds without an answer. */
const FILES_DEADLINE_MS = 45_000;
const TYPING_EVERY_MS = 4_500;
const REMEMBERED = 500;

/** `/new` is Timon's own. Some platforms keep `/` for themselves: `!` does the same. */
const STOP = /^\s*[/!]stop(?:@\w{1,64})?\s*$/i;
const NEW = /^\s*!new(?=\s|$)/i;

export type LiveOptions = {
  sink: PluginTransportSink;
  prompts: Prompts;
  text: ChatText;
  log: PluginLog;
  /** Aborts when the listener closes. */
  signal: AbortSignal;
  /** Reads who may talk, as the connection's owner. */
  access(): Promise<PluginConnectionAccess>;
  paceMs?: number;
};

/** What a hook shows of the turn it is about. */
type Turn = { waiting: number; told: boolean; typedAt: number };

/** A message still on this side of Timon, waiting for its turn or for its files: `/stop` can take it back. */
type Held = { event: InboundEvent; dropped: AbortController };

export class Live {
  readonly #options: LiveOptions;
  readonly #turns = new Map<string, Turn>();
  /** Events already handled. Timon knows its messages; a button or a `/stop` would count twice. */
  readonly #handled = new Set<string>();
  readonly #handling = new Map<string, Promise<void>>();
  /** By conversation, the end of its last message: the next one waits for it. */
  readonly #lines = new Map<string, Promise<void>>();
  readonly #held = new Set<Held>();
  #voice: Voice | undefined;
  #open!: () => void;
  readonly #opened = new Promise<void>((resolve) => { this.#open = resolve; });

  constructor(options: LiveOptions) { this.#options = options; }

  async attach(driver: Driver): Promise<void> {
    const { prompts, text, sink, signal, paceMs, log } = this.#options;
    const voice = new Voice(driver, signal, paceMs);
    this.#voice = voice;
    prompts.attach({
      voice, text, answer: (id, choice, sender) => sink.answer(id, choice, sender),
      isOwner: async (id) => (await this.#options.access()).owner?.id === id,
      mayTalk: async (event) => mayTalk(await this.#options.access(), event),
    }).catch(() => { log.warn('an earlier question kept its buttons'); });
    this.#open();
  }

  /** Throws while the connection opens: Timon tries again. */
  get #speaking(): Voice {
    if (!this.#voice) throw new Error('The connection is still opening');
    return this.#voice;
  }

  // --- From the platform ------------------------------------------------------

  /** See `DriverSession.receive`. */
  receive(event: InboundEvent): Promise<CardTapStatus | void> {
    // Timon takes a tap once by itself, and its answer is wanted every time.
    if (event.kind === 'card') return event.sender.isBot ? Promise.resolve() : this.#tap(event);
    if (event.sender.isBot || (event.kind === 'message' && !event.addressed) || this.#handled.has(event.externalId)) return Promise.resolve();
    // Offered again while its files still download: one treatment, one answer to both.
    const known = this.#handling.get(event.externalId);
    if (known) return known;
    const handling = this.#handle(event).finally(() => { this.#handling.delete(event.externalId); });
    this.#handling.set(event.externalId, handling);
    return handling;
  }

  async #handle(event: InboundEvent): Promise<void> {
    // What cannot be answered yet waits: a driver may hear before it finished opening.
    await this.#opened;
    try { await (event.kind === 'action' ? this.#options.prompts.press(event) : this.#message(event)); }
    catch (error) {
      if (codeOf(error) !== 'invalid') throw error;
      // It would be refused again for ever.
      this.#options.log.warn('a message Timon cannot take was skipped');
    }
    this.#handled.add(event.externalId);
    for (const oldest of this.#handled) { if (this.#handled.size <= REMEMBERED) break; this.#handled.delete(oldest); }
  }

  /** A tap on a card: Timon alone says whether it counts. */
  async #tap({ externalId, card, sender, place }: InboundEvent): Promise<CardTapStatus | void> {
    await this.#opened;
    if (!card) return;
    try {
      const result = await this.#options.sink.cardAction({
        externalId, cardId: card.id, data: card.data, place,
        sender: { id: sender.id, ...(sender.name ? { name: sender.name } : {}) },
      });
      return result.status;
    } catch (error) {
      if (codeOf(error) !== 'invalid') throw error;
      this.#options.log.warn('a tap Timon cannot take was skipped');
      return 'gone';
    }
  }

  async #message(event: InboundEvent): Promise<void> {
    const { sink, prompts, text } = this.#options;
    const here = { reply: event.reply, place: event.place.id };
    // Counted from its arrival: waiting for its turn takes from the same time.
    const deadline = Date.now() + FILES_DEADLINE_MS;
    // Ahead of the messages that wait: it is about them and about what already runs.
    if (STOP.test(event.text)) {
      // Taken back first: none of them may reach Timon after the running turn stopped.
      const dropped = await this.#takeBack(event);
      const stopped = await sink.stop(event.conversation, event.sender.id);
      await Promise.all(dropped.map(({ reply }) => this.#speaking.driver.react?.(reply, 'stopped').catch(() => undefined)));
      if (stopped || dropped.length) return;
      if (mayTalk(await this.#options.access(), event)) { await this.#say(here, text('nothingToStop')); return; }
      // Somebody unknown: Timon hears about them, and answers once a day.
    }
    const held = { event, dropped: new AbortController() };
    this.#held.add(held);
    const handed = await this.#inTurn(event.conversation, () => this.#hand(held, deadline)).finally(() => { this.#held.delete(held); });
    if (!handed) return;
    // The message is dealt with: a notice that fails must not bring it back, nor hold the next one.
    const { result, skipped } = handed;
    if (skipped.length) await this.#say(here, text('filesSkipped', { names: skipped.join(', ') }));
    if (result?.status === 'claimed') await this.#say(here, text('claimed'));
    else if (result?.status === 'refused' && result.notify) await this.#say(here, text('requested'));
    else if (result?.status === 'accepted') await prompts.answeredInWords(event).catch(() => undefined);
  }

  /** One at a time in a conversation, in the order they came. One that fails does not hold the others. */
  #inTurn<T>(conversation: string, work: () => Promise<T>): Promise<T> {
    const mine = (this.#lines.get(conversation) ?? Promise.resolve()).then(work);
    const line = mine.then(() => undefined, () => undefined).then(() => { if (this.#lines.get(conversation) === line) this.#lines.delete(conversation); });
    this.#lines.set(conversation, line);
    return mine;
  }

  /** What `/stop` takes back before Timon has it: the sender's own messages, anybody's for the owner. */
  async #takeBack({ conversation, sender, place }: InboundEvent): Promise<InboundEvent[]> {
    const earlier = [...this.#held].filter(({ event }) => event.conversation === conversation);
    if (!earlier.length) return [];
    const access = await this.#options.access();
    if (!mayTalk(access, { sender, place })) return [];
    const all = access.owner?.id === sender.id;
    // One handed over while the access was read is no longer held: Timon's own stop sees it.
    const taken = earlier.filter((held) => (all || held.event.sender.id === sender.id) && this.#held.delete(held));
    for (const { dropped } of taken) dropped.abort();
    return taken.map(({ event }) => event);
  }

  /** Gives a message to Timon. Null: it was the answer to a question, or `/stop` took it back. */
  async #hand(held: Held, deadline: number): Promise<{ result?: PluginInboundResult; skipped: string[] } | null> {
    const { sink, prompts } = this.#options;
    const { event, dropped } = held;
    if (!this.#held.has(held) || await prompts.typed(event)) return null;
    const known = !event.files?.length || mayTalk(await this.#options.access(), event);
    const { attachments, skipped } = known ? await this.#download(event.files ?? [], deadline, dropped.signal) : { attachments: [], skipped: [] };
    if (dropped.signal.aborted) return null;
    const words = event.text.replace(NEW, '/new');
    if (known && !words.trim() && !attachments.length) return { skipped };
    // From here on it is Timon's, and `/stop` is Timon's to carry out.
    if (!this.#held.delete(held)) return null;
    const result = await sink.message({
      externalId: event.externalId, text: words.trim() || attachments.length ? words : '(file)', conversationKey: event.conversation,
      sender: { id: event.sender.id, ...(event.sender.name ? { name: event.sender.name } : {}) }, place: event.place,
      replyContext: { reply: event.reply, place: event.place.id, sender: event.sender.id, event: event.externalId },
      ...(attachments.length ? { attachments } : {}),
    });
    return { result, skipped };
  }

  async #say(to: { reply: Reply; place: string }, words: string): Promise<void> {
    await this.#speaking.say(to, words).catch(() => { this.#options.log.warn('a notice could not be sent'); });
  }

  async #download(files: readonly RemoteFile[], deadline: number, dropped: AbortSignal): Promise<{ attachments: PluginInboundAttachment[]; skipped: string[] }> {
    const attachments: PluginInboundAttachment[] = [];
    const skipped: string[] = [];
    if (!files.length) return { attachments, skipped };
    const { driver } = this.#speaking;
    const signal = AbortSignal.any([this.#options.signal, dropped, AbortSignal.timeout(Math.max(0, deadline - Date.now()))]);
    // A driver that forgets the signal must not hold the conversation.
    const late = new Promise<null>((resolve) => {
      if (signal.aborted) resolve(null);
      else signal.addEventListener('abort', () => resolve(null), { once: true });
    });
    let left = MAX_FILE_BYTES;
    for (const file of files) {
      const data = attachments.length < MAX_FILES && file.size <= left && driver.getFile
        ? await Promise.race([driver.getFile(file, signal).catch(() => null), late])
        : null;
      // The announced size is the sender's word.
      if (!data || data.byteLength > left) { skipped.push(file.name); continue; }
      left -= data.byteLength;
      attachments.push({ name: file.name, mime: file.mime, data });
    }
    return { attachments, skipped };
  }

  // --- From Timon -------------------------------------------------------------

  /** One piece or one file per step: Timon records it before it asks for the next. */
  async send(reply: PluginTransportReply, signal: AbortSignal): Promise<PluginTransportDelivery> {
    if (reply.attachments?.length) {
      // A driver may be online a moment before it finished opening, and Timon offers a file once.
      await this.#opened;
      for (const { name, mime, data } of reply.attachments) await this.#speaking.file(turnOf(reply.replyContext), { name, mime, data }, signal);
      return { done: true, checkpoint: null };
    }
    if (reply.card) {
      await this.#opened;
      await this.#speaking.card(turnOf(reply.replyContext), { ...reply.card, key: messageKey(reply.idempotencyKey, 0) }, signal);
      return { done: true, checkpoint: null };
    }
    const pieces = this.#speaking.pieces(reply.text);
    const next = isCheckpoint(reply.checkpoint) ? reply.checkpoint.next : 0;
    const piece = pieces[next];
    if (piece === undefined) return { done: true, checkpoint: { next } };
    await this.#speaking.send(turnOf(reply.replyContext), piece, messageKey(reply.idempotencyKey, next));
    return { done: next + 1 >= pieces.length, checkpoint: { next: next + 1 } };
  }

  async accepted(context: PluginJsonValue): Promise<void> {
    const turn = turnOf(context);
    await Promise.all([this.#react(turn, 'seen'), this.#type(turn)]);
  }

  async progress({ replyContext, state }: PluginReplyProgress): Promise<void> {
    const { prompts, text } = this.#options;
    const turn = turnOf(replyContext);
    const seen = this.#turn(turn.key);
    if (state === 'working') {
      seen.waiting = 0;
      await Promise.all([this.#type(turn), prompts.working(turn.key)]);
      return;
    }
    // A question carried to this chat makes the agent wait too, and may still be on its way here.
    if (prompts.waiting(turn.key)) { seen.waiting = 0; return; }
    seen.waiting += 1;
    if (seen.waiting < 2 || seen.told) return;
    seen.told = true;
    await this.#say(turn, text('needsTimon'));
  }

  async finished(context: PluginJsonValue, status: PluginReplyStatus): Promise<void> {
    const turn = turnOf(context);
    this.#turns.delete(turn.key);
    await this.#options.prompts.finished(turn.key);
    if (this.#speaking.driver.react) await this.#react(turn, status);
    else if (status === 'failed') await this.#say(turn, this.#options.text('failed'));
  }

  ask(prompt: PluginTransportPrompt): Promise<void> { return this.#options.prompts.ask(prompt, turnOf(prompt.replyContext)); }

  async places(cursor?: string): Promise<PluginTransportPlaces> {
    return await this.#speaking.driver.places?.(cursor) ?? { places: [] };
  }

  async post({ placeId, text, idempotencyKey }: PluginTransportPost): Promise<{ messageId?: string }> {
    let id = '';
    for (const [index, piece] of this.#speaking.pieces(text).entries()) id = await this.#speaking.send({ post: placeId }, piece, messageKey(idempotencyKey, index));
    return id ? { messageId: id } : {};
  }

  async #react(turn: PromptTurn, state: ReactionState): Promise<void> { await this.#speaking.driver.react?.(turn.reply, state); }

  async #type(turn: PromptTurn): Promise<void> {
    const seen = this.#turn(turn.key);
    if (Date.now() - seen.typedAt < TYPING_EVERY_MS) return;
    seen.typedAt = Date.now();
    await this.#speaking.driver.typing?.(turn.reply);
  }

  #turn(key: string): Turn {
    const known = this.#turns.get(key);
    if (known) return known;
    const turn = { waiting: 0, told: false, typedAt: 0 };
    this.#turns.set(key, turn);
    for (const oldest of this.#turns.keys()) { if (this.#turns.size <= REMEMBERED) break; this.#turns.delete(oldest); }
    return turn;
  }
}

/** What `Live` wrote in `replyContext`, read back from disk. */
function turnOf(context: PluginJsonValue): PromptTurn {
  const { reply, place, sender, event } = (context ?? {}) as PluginJsonObject;
  if (typeof reply !== 'object' || reply === null || typeof place !== 'string' || typeof sender !== 'string' || typeof event !== 'string') throw new Error('The message to answer is unknown');
  return { reply: reply as Reply, place, author: sender, key: event };
}

const isCheckpoint = (value: PluginJsonValue): value is { next: number } =>
  typeof value === 'object' && value !== null && !Array.isArray(value) && Number.isSafeInteger(value.next) && Number(value.next) >= 0;

const codeOf = (error: unknown): unknown => (error instanceof Error && 'code' in error ? error.code : undefined);

/** Timon's own rule, read from what it says. Used to spare a stranger's files, never to let anybody in. */
export function mayTalk(access: PluginConnectionAccess, { sender, place }: Pick<InboundEvent, 'sender' | 'place'>): boolean {
  return access.owner?.id === sender.id
    || access.people.some((person) => person.id === sender.id && person.place.id === place.id)
    || (place.kind === 'group' && !access.refused.some((person) => person.id === sender.id && person.place.id === place.id)
      && access.places.some((open) => open.id === place.id && open.members === 'everyone'));
}
