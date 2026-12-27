/** What the routes answer and the screens read. Types alone, and no import: the two halves are compiled apart. */

/** `own`: the person's bot, reached directly. `official`: the Timon app, through the relay. */
export type MessagingMode = 'own' | 'official';

/** The screen has a sentence for each, in its own language (`error.<reason>`). */
export type RefusalReason =
  | 'person_required' | 'not_found' | 'invalid' | 'bot_refused' | 'bot_unreachable' | 'host_closed' | 'bot_taken' | 'bot_other'
  | 'official_off' | 'relay_unreachable' | 'relay_busy' | 'failed';

/** `available`; `off`: the relay does not carry this platform today; `unreachable`; `none`: the platform has no official mode. */
export type OfficialAvailability = 'available' | 'off' | 'unreachable' | 'none';

/** What the screen shows of a connection, beyond what Timon tells of it. */
export type ConnectionView = {
  id: string;
  mode: MessagingMode;
  bot: { name: string; url: string | null } | null;
  /** Official mode: whether the relay answers right now, and what is linked. Empty while it does not. */
  relay: { online: boolean; /** It answers, without this platform. */ off?: boolean; routes: { id: string; label: string }[] } | null;
};
export type MessagingView = { modes: Record<MessagingMode, boolean>; connections: ConnectionView[] };

/** What the relay answers to `link.start`. */
export type LinkView = {
  url: string;
  /** Links a group instead (Telegram). */
  groupUrl?: string;
  /** Opens the direct chat with the bot, where `code` is sent (Discord). */
  directUrl?: string;
  code?: string;
  /**
   * Six digits to show beside the link: the page or the bot repeats them before
   * the person confirms. Whoever sees others was sent a link by somebody else,
   * to link to a stranger's Timon.
   */
  check: string;
  expiresAt: number;
};
