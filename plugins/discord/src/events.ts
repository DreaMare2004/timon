import * as z from 'zod/mini';
import type { DriverSession, InboundEvent } from '../../../packages/messaging-kit/src/index.js';
import type { PluginMessagePlace } from '../../../packages/sdk/src/index.js';
import { acknowledge, snowflake } from './rest.js';

const user = z.object({ id: snowflake, username: z.string(), bot: z.optional(z.boolean()) });
const channel = z.object({
  id: snowflake, guild_id: z.optional(snowflake), type: z.int(),
  name: z.nullish(z.string()), parent_id: z.nullish(snowflake),
});
const guild = z.object({ id: snowflake, name: z.string(), channels: z.array(channel), threads: z.optional(z.array(channel)) });
const threads = z.object({ guild_id: snowflake, threads: z.array(channel) });
const message = z.object({
  id: snowflake, channel_id: snowflake, guild_id: z.optional(snowflake), author: user, type: z.int(),
  content: z.string().check(z.maxLength(64_000)), mentions: z.array(z.object({ id: snowflake })),
  referenced_message: z.nullish(z.object({ author: z.object({ id: snowflake }) })),
  webhook_id: z.optional(snowflake),
  attachments: z.array(z.object({
    filename: z.string(), size: z.int().check(z.nonnegative()), content_type: z.optional(z.string()), url: z.string(),
  })).check(z.maxLength(10)),
});
const button = z.object({
  type: z.literal(3), id: snowflake, channel_id: snowflake, guild_id: z.optional(snowflake),
  token: z.string().check(z.regex(/^[\w.+/=-]{3,512}$/)), message: z.object({ id: snowflake, author: z.object({ id: snowflake }) }),
  data: z.object({ component_type: z.literal(2), custom_id: z.string().check(z.maxLength(100)) }),
  member: z.optional(z.object({ user })), user: z.optional(user),
});
const choice = z.tuple([z.string().check(z.maxLength(20)), z.string().check(z.maxLength(40))]);
type Channel = z.infer<typeof channel>;

/** Permissions follow the parent channel, conversation and replies follow the thread. */
export class Events {
  private readonly channels = new Map<string, { guild: string; name: string; parent?: string }>();
  private readonly guilds = new Map<string, string>();
  constructor(private readonly bot: string, private readonly session: DriverSession) {}

  private remember(item: Channel, server = item.guild_id): void {
    if (!server) return;
    if ([10, 11, 12].includes(item.type) && item.parent_id) {
      this.channels.set(item.id, { guild: server, name: item.name ?? item.id, parent: item.parent_id });
    } else if ([0, 2, 5, 13, 15, 16].includes(item.type)) { // Voice and stage channels carry a text chat.
      this.channels.set(item.id, { guild: server, name: item.name ?? item.id });
    }
  }

  private forget(server: string): void {
    this.guilds.delete(server);
    for (const [id, info] of this.channels) if (info.guild === server) this.channels.delete(id);
  }

  private place(channel: string, server?: string): PluginMessagePlace {
    if (!server) return { id: channel, kind: 'direct' };
    const id = this.channels.get(channel)?.parent ?? channel;
    const name = this.channels.get(id)?.name ?? id;
    return { id, kind: 'group', name: `${this.guilds.get(server) ?? server} / #${name}`.slice(0, 200) };
  }

  places(cursor?: string) {
    const list = [...this.channels].filter(([, info]) => !info.parent);
    const start = Number(cursor) || 0;
    return {
      places: list.slice(start, start + 100).map(([id, info]) => this.place(id, info.guild)),
      ...(list.length > start + 100 ? { cursor: String(start + 100) } : {}),
    };
  }

  dispatch(type: string, data: unknown): InboundEvent | undefined {
    switch (type) {
      case 'GUILD_CREATE': {
        const server = guild.safeParse(data).data;
        if (!server) return;
        this.forget(server.id);
        this.guilds.set(server.id, server.name);
        for (const item of [...server.channels, ...server.threads ?? []]) this.remember(item, server.id);
        return;
      }
      case 'GUILD_DELETE': {
        const server = z.object({ id: snowflake }).safeParse(data).data;
        if (server) this.forget(server.id);
        return;
      }
      case 'THREAD_LIST_SYNC': {
        const sync = threads.safeParse(data).data;
        if (sync) for (const item of sync.threads) this.remember(item, sync.guild_id);
        return;
      }
      case 'CHANNEL_CREATE': case 'CHANNEL_UPDATE': case 'THREAD_CREATE': case 'THREAD_UPDATE':
      case 'CHANNEL_DELETE': case 'THREAD_DELETE': {
        const item = channel.safeParse(data).data;
        if (item && type.endsWith('_DELETE')) this.channels.delete(item.id);
        else if (item) this.remember(item);
        return;
      }
      case 'MESSAGE_CREATE': {
        const m = message.safeParse(data).data;
        if (!m || m.author.bot || m.webhook_id || m.author.id === this.bot || ![0, 19].includes(m.type)) return;
        const addressed = !m.guild_id || m.mentions.some(({ id }) => id === this.bot)
          || (m.type === 19 && m.referenced_message?.author.id === this.bot);
        if (!addressed) return;
        return {
          kind: 'message', externalId: m.id, conversation: m.channel_id, place: this.place(m.channel_id, m.guild_id),
          sender: { id: m.author.id, name: m.author.username, isBot: false }, addressed, at: Date.now(),
          text: m.content.replaceAll(`<@${this.bot}>`, '').replaceAll(`<@!${this.bot}>`, '').trim(),
          files: m.attachments.map((file) => ({ id: file.url, name: file.filename, size: file.size, mime: file.content_type ?? 'application/octet-stream' })),
          reply: { channel: m.channel_id, message: m.id },
        };
      }
      case 'INTERACTION_CREATE': {
        const click = button.safeParse(data).data;
        const sender = click?.member?.user ?? click?.user;
        if (!click || click.message.author.id !== this.bot || !sender || sender.bot) return;
        void acknowledge(this.session, click.id, click.token);
        let value: unknown;
        try { value = JSON.parse(click.data.custom_id); } catch { return; }
        const action = choice.safeParse(value).data;
        if (!action) return;
        return {
          kind: 'action', externalId: click.id, conversation: click.channel_id, place: this.place(click.channel_id, click.guild_id),
          sender: { id: sender.id, name: sender.username, isBot: false }, addressed: true, at: Date.now(), text: '',
          action: { id: action[0], value: action[1] }, reply: { channel: click.channel_id, message: click.message.id },
        };
      }
    }
  }
}
