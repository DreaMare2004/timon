/**
 * A chat platform for tests, in memory, with the driver a plugin would write
 * for it. It shows what a person would see: messages with their buttons, edits,
 * reactions. The tests of the kit run on it; it is also the shortest complete
 * example of a `MessagingPlatform`.
 */
import { DriverError, type Button, type CardTapStatus, type Driver, type DriverErrorCode, type DriverSession, type InboundEvent, type MessagingPlatform, type OfficialMode, type OutgoingCard, type ReactionState } from '../src/driver.js';
import type { PluginTransportCards } from '../../sdk/src/index.js';
import type { Dialect } from '../src/render.js';
import { discordDialect } from '../src/dialects.js';

export type FakeMessage = { id: string; chat: string; text: string; buttons: Button[]; edits: number };
export type FakeOptions = {
  /** Tokens the platform accepts, and the bot of each. */
  bots?: Record<string, { id: string; name: string }>;
  limit?: number;
  dialect?: Dialect;
  maxButtons?: number;
  /** What this platform cannot do. */
  without?: ('edit' | 'react' | 'typing' | 'places' | 'post' | 'getFile' | 'sendFile' | 'sendCard')[];
  official?: OfficialMode;
  /** This platform shows HTML cards, within these limits. */
  cards?: PluginTransportCards;
};
export type FakeSaid = Partial<Omit<InboundEvent, 'sender' | 'files'>> & { sender?: Partial<InboundEvent['sender']>; files?: { name: string; mime?: string; data: Uint8Array; size?: number }[] };

export const FAKE_TOKEN = 'fake-token-7f3a91';

export class FakeChat {
  readonly messages: FakeMessage[] = [];
  readonly reactions: { chat: string; state: ReactionState }[] = [];
  readonly downloads: string[] = [];
  /** Files the bot sent. `after`: how many messages were there before. */
  readonly uploads: { chat: string; name: string; mime: string; data: Uint8Array; after: number }[] = [];
  /** HTML cards the bot sent. */
  readonly cards: (OutgoingCard & { chat: string })[] = [];
  /** A file arrives once this resolves. */
  filesReady: Promise<void> = Promise.resolve();
  typed = 0;
  /** Readers of the same bot at once, at most: two would share its messages. */
  mostReaders = 0;
  readonly places = [{ id: 'general', name: 'General', kind: 'group' as const }];
  readonly platform: MessagingPlatform;

  readonly #sessions = new Set<DriverSession>();
  readonly #refusals: { op: string; error: DriverError }[] = [];
  readonly #files = new Map<string, Uint8Array>();
  readonly #keys = new Map<string, string>();
  #next = 1;

  constructor(private readonly options: FakeOptions = {}) {
    this.platform = {
      own: {
        secrets: ['token'],
        identify: async ({ secrets }) => {
          this.#take('identify');
          return { ...this.#bot(secrets.token ?? ''), url: 'https://chat.example.test/bot?start={code}' };
        },
        open: (session) => this.#open(session),
      },
      ...(options.official ? { official: options.official } : {}),
      ...(options.cards ? { cards: options.cards } : {}),
    };
  }

  get readers(): number { return this.#sessions.size; }
  texts(chat?: string): string[] { return this.messages.filter((message) => chat === undefined || message.chat === chat).map(({ text }) => text); }
  get last(): FakeMessage | undefined { return this.messages.at(-1); }

  // --- What a person does ----------------------------------------------------

  /** A message in a direct chat, unless said otherwise. Resolves once Timon holds it. */
  async say(said: FakeSaid | string): Promise<void> {
    const { sender, files, ...rest } = typeof said === 'string' ? { text: said } : said;
    const place = rest.place ?? { id: 'ada', name: 'Ada', kind: 'direct' as const };
    const event: InboundEvent = {
      externalId: `m${this.#next++}`, kind: 'message', conversation: place.id, addressed: true, text: '', at: Date.now(), reply: { chat: place.id },
      ...rest, place,
      sender: { id: 'ada', name: 'Ada', isBot: false, ...sender },
      ...(files ? { files: files.map(({ name, mime = 'application/octet-stream', data, size = data.byteLength }) => {
        const id = `f${this.#next++}`;
        this.#files.set(id, data);
        return { id, name, mime, size };
      }) } : {}),
    };
    const [session] = this.#sessions;
    if (!session) throw new Error('Nobody listens');
    await session.receive(event);
  }

  /** Presses the button that shows `label`, on the last message that has it. */
  async press(label: string, said: FakeSaid = {}): Promise<void> {
    const message = this.messages.filter(({ buttons }) => buttons.some((button) => button.label === label)).at(-1);
    const button = message?.buttons.find((one) => one.label === label);
    if (!message || !button) throw new Error(`No button "${label}"`);
    await this.say({ kind: 'action', action: { id: button.id, value: button.value }, place: { id: message.chat, kind: 'direct' }, ...said });
  }

  /** Acts on a card, in a direct chat unless said otherwise. Resolves with what the page would be told. */
  async tap(cardId: string, data: string, said: FakeSaid = {}): Promise<CardTapStatus | void> {
    const [session] = this.#sessions;
    if (!session) throw new Error('Nobody listens');
    const place = said.place ?? { id: 'ada', name: 'Ada', kind: 'direct' as const };
    return session.receive({
      externalId: said.externalId ?? `q${this.#next++}`, kind: 'card', conversation: place.id, addressed: true, text: '', at: Date.now(),
      reply: { chat: place.id }, place, sender: { id: 'ada', name: 'Ada', isBot: false, ...said.sender }, card: { id: cardId, data },
    });
  }

  /** The next `op` of the platform fails that way. */
  refuse(op: string, code: DriverErrorCode, message = `The platform refused ${op}`, retryAfterMs?: number): void { this.#refusals.push({ op, error: new DriverError(code, message, retryAfterMs) }); }

  // --- The driver --------------------------------------------------------------

  #bot(token: string): { id: string; name: string } {
    const bot = (this.options.bots ?? { [FAKE_TOKEN]: { id: 'bot1', name: 'Tim' } })[token];
    // Quotes the token, as the address of a request in an error does: the kit must take it out.
    if (!bot) throw new DriverError('not_allowed', `GET https://chat.example.test/${token}/me answered 401`);
    return bot;
  }

  #take(op: string): void {
    const at = this.#refusals.findIndex((refusal) => refusal.op === op);
    if (at !== -1) throw this.#refusals.splice(at, 1)[0]!.error;
  }

  #open(session: DriverSession): Driver {
    this.#take('open');
    this.#bot(session.secrets.token ?? '');
    this.#sessions.add(session);
    this.mostReaders = Math.max(this.mostReaders, this.#sessions.size);
    session.online();
    const { limit = 200, dialect = discordDialect, maxButtons, without = [] } = this.options;
    const put = (chat: string, text: string, buttons: readonly Button[], key: string): string => {
      const known = this.#keys.get(key);
      if (known) return known;
      if (text.length > limit) throw new DriverError('too_large', 'The message is too long');
      const id = `b${this.#next++}`;
      this.messages.push({ id, chat, text, buttons: [...buttons], edits: 0 });
      this.#keys.set(key, id);
      return id;
    };
    const driver: Driver = {
      text: { dialect, limit },
      ...(maxButtons === undefined ? {} : { maxButtons }),
      send: async (reply, { text, buttons = [], key }) => { this.#take('send'); return put(reply.chat ?? '', text, buttons, key); },
      edit: async (_reply, id, { text, buttons = [] }) => {
        this.#take('edit');
        const message = this.messages.find((one) => one.id === id);
        if (!message) throw new DriverError('platform_error', 'No such message');
        Object.assign(message, { text, buttons: [...buttons], edits: message.edits + 1 });
      },
      react: async (reply, state) => { this.#take('react'); this.reactions.push({ chat: reply.chat ?? '', state }); },
      typing: async () => { this.typed += 1; },
      places: async () => ({ places: this.places }),
      post: async (place, { text, key }) => { this.#take('post'); return put(place, text, [], key); },
      getFile: async ({ id }) => {
        this.#take('getFile');
        this.downloads.push(id);
        await this.filesReady;
        return this.#files.get(id) ?? new Uint8Array();
      },
      sendFile: async (reply, { name, mime, data }) => {
        this.#take('sendFile');
        this.uploads.push({ chat: reply.chat ?? '', name, mime, data, after: this.messages.length });
      },
      sendCard: async (reply, card) => { this.#take('sendCard'); this.cards.push({ ...card, chat: reply.chat ?? '' }); },
      close: () => { this.#sessions.delete(session); },
    };
    for (const name of without) delete driver[name];
    return driver;
  }
}
