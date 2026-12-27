/**
 * What a messaging platform is to the kit. A plugin describes its platform once
 * and writes one driver, for the person's own bot; the driver of the official
 * mode, which goes through the relay, comes with the kit and has the same shape.
 */
import type { PluginCardResult, PluginJsonObject, PluginLog, PluginMessagePlace, PluginReplyCard, PluginTransportCards } from '../../sdk/src/index.js';
import type { Dialect } from './render.js';
import type { RelayPlatform, RelayRoute } from './relay/protocol.js';

export type { MessagingMode } from './views.js';

/** Where an answer goes: written by the driver, opaque to everyone else, and saved. Never a credential. */
export type Reply = Record<string, string>;

export type RemoteFile = { id: string; name: string; mime: string; size: number };

/** One message, one button press or one tap on a card, the same for every platform. */
export type InboundEvent = {
  /** Stable id of the platform: a repeated event is handled once. */
  externalId: string;
  kind: 'message' | 'action' | 'card';
  /** Same value, same conversation: a thread, a topic, a direct chat. */
  conversation: string;
  place: PluginMessagePlace;
  sender: { id: string; name?: string; isBot: boolean };
  /** A direct chat, a mention of the bot or a reply to it. Anything else is dropped. */
  addressed: boolean;
  /** Without the mention of the bot. */
  text: string;
  /** What `Button` a person pressed. */
  action?: { id: string; value: string };
  /** `id`: that of the card sent with `sendCard`. `data`: what its page handed over. */
  card?: { id: string; data: string };
  files?: RemoteFile[];
  at: number;
  reply: Reply;
};

/** `id`: 20 ASCII characters at most. `value`: 40. */
export type Button = { id: string; label: string; value: string };

export type OutgoingMessage = {
  /** One piece, already in the platform's markup and within its limit. In the official mode: Markdown. */
  text: string;
  buttons?: readonly Button[];
  /** Same key, same message: 24 characters, for a platform that can refuse a second copy. */
  key: string;
};

export type OutgoingFile = { name: string; mime: string; data: Uint8Array };

/** An HTML card to show, as Timon hands it over. `key`: same key, same card. */
export type OutgoingCard = PluginReplyCard & { key: string };

/** What became of a tap, for the driver to answer the page with. */
export type CardTapStatus = PluginCardResult['status'];

export type ReactionState = 'seen' | 'done' | 'failed' | 'stopped';

/**
 * How to reach one bot. Only `send` and `close` are required: what a platform
 * cannot do is left out, and the kit does without. Every method may throw a
 * `DriverError`; anything else counts as `platform_error`.
 */
export type Driver = {
  /** How Markdown becomes messages. `markdown`: whoever is behind the driver renders it. */
  readonly text: { dialect: Dialect; limit: number } | 'markdown';
  /** Buttons one message can carry. Default 25. */
  readonly maxButtons?: number;
  /** Returns an opaque id of the message, 512 characters at most, for `edit`. */
  send(reply: Reply, message: OutgoingMessage): Promise<string>;
  /** Replaces the text and the buttons. */
  edit?(reply: Reply, id: string, message: Omit<OutgoingMessage, 'key'>): Promise<void>;
  /** Shows on the person's message what becomes of it. Replaces the state before. */
  react?(reply: Reply, state: ReactionState): Promise<void>;
  /** Shows that an answer is on its way. Called again while it lasts. */
  typing?(reply: Reply): Promise<void>;
  places?(cursor?: string): Promise<{ places: readonly PluginMessagePlace[]; cursor?: string }>;
  /** Writes in a place without answering anybody. */
  post?(placeId: string, message: OutgoingMessage): Promise<string>;
  getFile?(file: RemoteFile, signal: AbortSignal): Promise<Uint8Array>;
  /**
   * Sends one file the agent showed. Resolves once the platform has it. Tried
   * again only after `rate_limited`: any other error leaves the file in Timon,
   * and the person is told. `signal` aborts when Timon stops waiting.
   */
  sendFile?(reply: Reply, file: OutgoingFile, signal?: AbortSignal): Promise<void>;
  /**
   * Shows an HTML card the agent made, with its `title` beside it. Tried again
   * only after `rate_limited`: any other error leaves the card in Timon, and the
   * person gets its title. Needs the platform's `cards`. The page is the
   * agent's: what the platform requires in place of `timon.submit` is added here.
   */
  sendCard?(reply: Reply, card: OutgoingCard, signal?: AbortSignal): Promise<void>;
  /** Resolves once nothing listens any more: a second reader would take the messages of the first. */
  close(): void | Promise<void>;
};

/** What a driver opens with, and tells the kit through. */
export type DriverSession = {
  /** Aborts when the connection closes. */
  readonly signal: AbortSignal;
  readonly config: PluginJsonObject;
  /** Under the names of `own.secrets`. */
  readonly secrets: Readonly<Record<string, string>>;
  /** Limited to the hosts the manifest declares. */
  readonly fetch: typeof globalThis.fetch;
  readonly log: PluginLog;
  /** Messages arrive. */
  online(): void;
  /** The bot as the platform names it today: shown instead of what was saved when it was connected. */
  known?(bot: BotIdentity): void;
  /** Reconnecting on its own. `reason` is shown in Timon. */
  connecting(reason?: string): void;
  /** Cannot go on: the kit closes the driver, and Timon opens another after a growing delay. */
  failed(error: unknown): void;
  /**
   * Hands an event over. Resolved: acknowledge it to the platform. Rejected:
   * nothing was kept, offer it again later. A tap on a card resolves with what
   * Timon made of it.
   */
  receive(event: InboundEvent): Promise<CardTapStatus | void>;
};

/** The bot, as a person recognises it. */
export type BotIdentity = {
  /** Stable on the platform: one bot is never read by two connections. */
  id: string;
  name: string;
  /** Opens a chat with it. `{code}` is replaced by the owner's code when the platform can carry it. */
  url?: string;
};

export type OwnMode = {
  /** The credentials a person types: `[A-Za-z0-9_-]{1,20}`. They go to the vault. */
  readonly secrets: readonly string[];
  /** Checks what was typed, before anything is saved, and says whose bot it is. */
  identify(input: Pick<DriverSession, 'secrets' | 'config' | 'fetch' | 'signal'>): Promise<BotIdentity>;
  open(session: DriverSession): Driver | Promise<Driver>;
  /** Settings of the platform kept with the connection. Throws when they are wrong. Default: none. */
  parseConfig?(value: unknown): PluginJsonObject;
};

export type OfficialMode = {
  readonly platform: RelayPlatform;
  /**
   * The person a new route proves: who opened the link in a direct chat. They
   * become the owner without typing a code. `null`: a group, a workspace.
   */
  ownerOf(route: RelayRoute): { id: string; name?: string } | null;
  /** `route`: a person's id is only unique inside its workspace. Default `global`. */
  readonly senderIds?: 'global' | 'route';
  /**
   * Rules of the platform itself. They see a route and its ids as the relay
   * gives them. `accept`: `false` drops the event, and it is acknowledged.
   */
  accept?(connection: string, route: RelayRoute, event: InboundEvent): Promise<boolean>;
  /**
   * Runs right before each call leaves, every piece of a file included. Throws
   * a `DriverError` to refuse it: its message is the reason shown in Timon.
   * `messageKey` is the same when Timon sends the same message again.
   */
  beforeCall?(connection: string, route: RelayRoute, op: string, messageKey?: string): Promise<void>;
  /** Clears what the two above kept, for one route or for the whole connection. */
  forget?(connection: string, route?: string): Promise<void>;
  /** Whether a link of the relay leads to the platform. Any other is not shown. */
  validateLink?(url: string): boolean;
};

/** One platform, as its plugin declares it. */
export type MessagingPlatform = {
  readonly own?: OwnMode;
  readonly official?: OfficialMode;
  /**
   * The platform shows HTML cards, within these limits, what `sendCard` adds to
   * a page taken off. Drivers then have `sendCard`; one without it leaves each
   * card in Timon, its title told. Absent: nothing of a card reaches the chat.
   */
  readonly cards?: PluginTransportCards;
};

/** The codes of the relay protocol, used by every driver. */
export type DriverErrorCode =
  | 'bad_request' | 'not_linked' | 'not_allowed' | 'platform_off' | 'rate_limited' | 'platform_error' | 'too_large' | 'unavailable';

/** `message` may be shown in Timon: never a credential, never what a person wrote. */
export class DriverError extends Error {
  constructor(readonly code: DriverErrorCode, message: string, readonly retryAfterMs?: number) {
    super(message);
    this.name = 'DriverError';
  }

  /** What an HTTP status means, for a platform reached over HTTP. */
  static fromStatus(platform: string, status: number, retryAfterMs?: number): DriverError {
    const code = status === 429 ? 'rate_limited' : status === 401 || status === 403 ? 'not_allowed' : status === 413 ? 'too_large' : status >= 500 ? 'unavailable' : 'platform_error';
    return new DriverError(code, `${platform} answered ${status}`, retryAfterMs);
  }
}

export const isDriverError = (error: unknown, code?: DriverErrorCode): error is DriverError =>
  error instanceof DriverError && (code === undefined || error.code === code);
