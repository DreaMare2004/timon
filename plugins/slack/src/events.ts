import * as z from '../../../orchestrator/node_modules/zod/mini/index.js';
import type { InboundEvent } from '../../../packages/messaging-kit/src/index.js';
import type { PluginLog } from '../../../packages/sdk/src/index.js';
import { id, timestamp, type Bot, type SlackApi } from './api.js';

const file = z.object({
  id, name: z.string(), mimetype: z.optional(z.string()), size: z.int().check(z.minimum(0)),
});
const message = z.object({
  team_id: id, api_app_id: id,
  event: z.object({
    type: z.literal('message'), subtype: z.optional(z.enum(['file_share', 'thread_broadcast', 'me_message'])),
    user: id, bot_id: z.optional(z.never()), bot_profile: z.optional(z.never()),
    channel: id, ts: timestamp, thread_ts: z.optional(timestamp), parent_user_id: z.optional(id),
    text: z.optional(z.string()), files: z.optional(z.array(z.unknown())),
  }),
});
const click = z.object({
  type: z.literal('block_actions'), api_app_id: id, team: z.object({ id }), user: z.object({ id }),
  channel: z.object({ id }), message: z.object({ ts: timestamp, thread_ts: z.optional(timestamp) }),
  actions: z.array(z.object({ type: z.literal('button'), action_id: z.string(), value: z.string(), action_ts: timestamp })),
});

const REMEMBERED_THREADS = 4096;

const isDirect = (channel: string): boolean => channel.startsWith('D');

/** In a channel the answer opens a thread under the message; a direct chat goes on where it is. */
function target(channel: string, ts: string, thread: string | undefined, user: string) {
  const direct = isDirect(channel);
  const root = thread ?? (direct ? undefined : ts);
  return {
    conversation: root ? `${channel}:${root}` : channel,
    place: { id: channel, kind: direct ? 'direct' as const : 'group' as const },
    sender: { id: user, isBot: false }, reply: { channel, ts, ...(root ? { thread: root } : {}) },
  };
}

/** What a person reads in Slack: links without their markup, and no mention of the bot. */
function plain(text: string, bot: string): string {
  return text
    .replace(/<([^<>|]+)(?:\|([^<>]*))?>/g, (whole, to: string, label = '') => {
      if (to.startsWith('@')) return to === `@${bot}` ? '' : whole;
      if (to.startsWith('#')) return `#${label || to.slice(1)}`;
      if (to.startsWith('!')) return label || `@${to.slice(1)}`;
      return !label || to.endsWith(label) ? to : `${label} (${to})`;
    })
    .replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&').trim();
}

/** The same message can come twice, retried or on two sockets: its id is the channel and its time, not the event's. */
export class SlackEvents {
  readonly #threads = new Map<string, boolean | Promise<boolean>>();
  /** A thread that began later and is not known has no message of the bot. */
  readonly #since = Date.now();
  #last: Promise<unknown> = Promise.resolve();
  constructor(private readonly bot: Bot, private readonly api: Pick<SlackApi, 'person' | 'channel' | 'spokeIn'>, private readonly log?: PluginLog) {}

  /** From now on, a message there needs no mention. */
  follow(channel: string, thread: string): void { this.#remember(`${channel}:${thread}`, true); }

  /** `undefined` at once when it is not for the bot. The others resolve in the order they came. */
  read(type: string, payload: unknown): Promise<InboundEvent | undefined> | undefined {
    const found = type === 'interactive' ? this.#click(payload) : type === 'events_api' ? this.#message(payload) : undefined;
    if (!found) return;
    const before = this.#last;
    const named = (async () => {
      const known = await found.ours ? await this.#name(found.event) : undefined;
      await before;
      return known;
    })();
    this.#last = named;
    return named;
  }

  #click(payload: unknown) {
    const parsed = click.safeParse(payload);
    if (!parsed.success) return;
    const { api_app_id, team, user, channel, message: source, actions } = parsed.data;
    const button = actions[0];
    if (!button || api_app_id !== this.bot.app || team.id !== this.bot.team || user.id === this.bot.user) return;
    const event: InboundEvent = {
      ...target(channel.id, source.ts, source.thread_ts, user.id),
      externalId: `click:${channel.id}:${user.id}:${button.action_ts}`, kind: 'action', addressed: true, text: '',
      action: { id: button.action_id, value: button.value }, at: Math.floor(Number(button.action_ts) * 1000),
    };
    return { event, ours: true };
  }

  #message(payload: unknown) {
    const parsed = message.safeParse(payload);
    if (!parsed.success) return;
    const { api_app_id, team_id, event } = parsed.data;
    const { user, channel, ts, thread_ts, text = '' } = event;
    if (api_app_id !== this.bot.app || team_id !== this.bot.team || user === this.bot.user) return;
    const ours = isDirect(channel) || text.includes(`<@${this.bot.user}>`) || text.includes(`<@${this.bot.user}|`)
      || event.parent_user_id === this.bot.user || (thread_ts !== undefined && this.#isOurs(channel, thread_ts));
    if (!ours) return;
    const files = event.files?.slice(0, 10).flatMap((raw) => {
      const checked = file.safeParse(raw);
      return checked.success ? [{ id: checked.data.id, name: checked.data.name, mime: checked.data.mimetype ?? 'application/octet-stream', size: checked.data.size }] : [];
    });
    const heard: InboundEvent = {
      ...target(channel, ts, thread_ts, user), externalId: `${channel}:${ts}`, kind: 'message', addressed: true, text: plain(text, this.bot.user),
      ...(files?.length ? { files } : {}), at: Math.floor(Number(ts) * 1000),
    };
    return { event: heard, ours };
  }

  /** Timon was started again since: only Slack can tell whether the bot already spoke there. */
  #isOurs(channel: string, thread: string): boolean | Promise<boolean> {
    const key = `${channel}:${thread}`;
    const known = this.#threads.get(key);
    if (known !== undefined) return known;
    if (Number(thread) * 1000 > this.#since) return false;
    const asked = this.api.spokeIn(channel, thread, this.bot.user).catch(() => {
      if (this.#threads.get(key) === asked) this.#threads.delete(key);
      // The envelope is acknowledged all the same: this message is lost, and only a mention brings the bot back.
      this.log?.warn('a reply in an older thread was skipped: Slack did not say whether the bot had written there');
      return false;
    });
    this.#remember(key, asked);
    return asked;
  }

  #remember(key: string, value: boolean | Promise<boolean>): void {
    this.#threads.delete(key);
    this.#threads.set(key, value);
    for (const oldest of this.#threads.keys()) { if (this.#threads.size <= REMEMBERED_THREADS) break; this.#threads.delete(oldest); }
  }

  /** Whoever lets a person in from Timon has to recognise them: an id says nothing. */
  async #name(event: InboundEvent): Promise<InboundEvent> {
    const [person, channel] = await Promise.all([
      this.api.person(event.sender.id), event.place.kind === 'group' ? this.api.channel(event.place.id) : undefined,
    ]);
    return {
      ...event,
      sender: { ...event.sender, ...(person ? { name: person } : {}) },
      place: { ...event.place, ...(channel ? { name: channel } : {}) },
    };
  }
}
