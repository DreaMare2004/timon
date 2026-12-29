/** What an update of the Bot API says, in the words of the kit. */
import type { InboundEvent, RemoteFile } from '../../../packages/messaging-kit/src/index.js';
import type { PluginMessagePlace } from '../../../packages/sdk/src/index.js';
import { TAP_MARK } from './cards.js';
import { timon } from './timon.js';

export type Bot = { id: string; username: string };

/** The bot was added to a group, or left it. Undefined: another update. */
export function membership(input: unknown): { place: PluginMessagePlace; present: boolean } | undefined {
  const { z } = timon.kit;
  const change = z.object({ my_chat_member: z.object({
    chat: z.object({ id: z.int(), type: z.enum(['group', 'supergroup']), title: z.string().optional() }), new_chat_member: z.object({ status: z.string() }),
  }) }).safeParse(input).data?.my_chat_member;
  if (!change) return undefined;
  const { chat, new_chat_member: { status } } = change;
  return { place: { id: String(chat.id), kind: 'group', ...(chat.title ? { name: chat.title } : {}) }, present: status !== 'left' && status !== 'kicked' };
}

/** What a person tapped, but for the card: a query names only its message. */
export type WidgetTap = { message: number; data: string; event: Omit<InboundEvent, 'card'> };

/**
 * A request of a widget. Without `tap`, nothing but an answer is owed: a request
 * no tap made, or one from anywhere but the sender's private chat.
 */
export function widgetQuery(input: unknown): { query: string; tap?: WidgetTap } | undefined {
  const { z } = timon.kit;
  const found = z.object({ widget_query: z.object({
    id: z.string().min(1).max(200),
    from: z.object({ id: z.int().positive(), is_bot: z.boolean(), first_name: z.string().optional(), username: z.string().optional() }),
    chat: z.object({ id: z.int(), type: z.string() }).optional(), message_id: z.int().optional(), data: z.string().max(64).optional(),
  }) }).safeParse(input).data?.widget_query;
  if (!found) return undefined;
  const { id: query, from, chat, message_id: message, data = '' } = found;
  if (from.is_bot || chat?.type !== 'private' || chat.id !== from.id || message === undefined || !data.startsWith(TAP_MARK)) return { query };
  const chatId = String(chat.id);
  const name = from.first_name || from.username;
  return { query, tap: { message, data: data.slice(TAP_MARK.length), event: {
    externalId: `widget:${query}`, kind: 'card', conversation: chatId, addressed: true, text: '', at: Date.now(),
    place: { id: chatId, kind: 'direct', name }, sender: { id: String(from.id), name, isBot: false },
    reply: { chat: chatId, message: String(message) },
  } } };
}

/** `open`: groups where every message the bot is given is for it, as before this package read them. */
export function updates(open: ReadonlySet<string> = new Set()) {
  const { z } = timon.kit;
  const person = z.object({
    id: z.int().positive(), is_bot: z.boolean(), first_name: z.string().optional(), username: z.string().optional(),
  });
  const file = z.object({
    file_id: z.string().min(1), file_size: z.int().nonnegative().optional(),
    file_name: z.string().optional(), mime_type: z.string().optional(),
  });
  const entity = z.object({ type: z.string(), offset: z.int().nonnegative(), length: z.int().positive(), user: person.optional() });
  const message = z.object({
    message_id: z.int(), date: z.int(), from: person.optional(), sender_chat: z.unknown().optional(),
    chat: z.object({ id: z.int(), type: z.enum(['private', 'group', 'supergroup']), title: z.string().optional() }),
    message_thread_id: z.int().optional(), is_topic_message: z.boolean().optional(),
    reply_to_message: z.object({ from: person.optional() }).optional(),
    text: z.string().optional(), caption: z.string().optional(), entities: z.array(entity).optional(), caption_entities: z.array(entity).optional(),
    document: file.optional(), photo: z.array(file).optional(), video: file.optional(), audio: file.optional(), voice: file.optional(),
    video_note: file.optional(), sticker: file.optional(),
  });
  const parse = z.object({
    update_id: z.int(), message: message.optional(),
    callback_query: z.object({ id: z.string(), from: person, data: z.string().max(64), message }).optional(),
  });
  return (input: unknown, bot: Bot): { event: InboundEvent; callback?: string } | undefined => {
    const data = parse.safeParse(input).data;
    const callback = data?.callback_query;
    const msg = callback?.message ?? data?.message;
    const from = callback?.from ?? msg?.from;
    // `sender_chat`: written in the name of a group or a channel, so by nobody Timon can know. No date: a message too old to be read.
    if (!msg || !from || from.is_bot || msg.sender_chat || !msg.date) return;
    if (callback && msg.from?.id !== Number(bot.id)) return;
    const direct = msg.chat.type === 'private';
    const chat = String(msg.chat.id);
    if (direct && chat !== String(from.id)) return;
    const topic = msg.is_topic_message ? msg.message_thread_id : undefined;
    const name = from.first_name || from.username;
    const base = {
      conversation: topic ? `${chat}:${topic}` : chat,
      place: { id: chat, kind: direct ? 'direct' as const : 'group' as const, name: direct ? name : msg.chat.title },
      sender: { id: String(from.id), name, isBot: false }, at: msg.date * 1000,
      reply: { chat, message: String(msg.message_id), ...(topic ? { topic: String(topic) } : {}) },
    };
    if (callback) {
      const [id, value] = callback.data.split('|');
      if (!id || !value) return;
      return { callback: callback.id, event: {
        ...base, externalId: `callback:${callback.id}`, kind: 'action', action: { id, value }, text: '', addressed: true,
      } };
    }
    let text = msg.text ?? msg.caption ?? '';
    let addressed = direct || open.has(chat) || msg.reply_to_message?.from?.id === Number(bot.id);
    // Telegram offsets and JS string positions both count UTF-16 code units.
    for (const { type, offset, length, user } of [...(msg.entities ?? msg.caption_entities ?? [])].reverse()) {
      if (type === 'mention' && text.slice(offset, offset + length).toLowerCase() === `@${bot.username.toLowerCase()}`
        || type === 'text_mention' && user?.id === Number(bot.id)) {
        addressed = true;
        text = text.slice(0, offset) + text.slice(offset + length);
      }
    }
    const command = /^\/(\w+)@(\w+)(?=\s|$)/.exec(text);
    if (command) {
      if (command[2]!.toLowerCase() !== bot.username.toLowerCase()) return;
      text = `/${command[1]}${text.slice(command[0].length)}`;
      addressed = true;
    }
    if (/^\/(?:stop|new)(?=\s|$)/i.test(text)) addressed = true;
    // Sent by Telegram itself when a person opens the bot: nothing to ask the agent.
    if (/^\/start\s*$/.test(text)) return;
    const files: RemoteFile[] = [];
    const media = msg.document ?? msg.photo?.at(-1) ?? msg.voice ?? msg.audio ?? msg.video ?? msg.video_note ?? msg.sticker;
    if (media) files.push({
      id: media.file_id, size: media.file_size ?? 0,
      name: media.file_name || (msg.photo ? 'photo.jpg' : msg.voice ? 'voice.ogg' : msg.video || msg.video_note ? 'video.mp4' : msg.sticker ? 'sticker.webp' : 'attachment'),
      mime: media.mime_type || (msg.photo ? 'image/jpeg' : msg.voice ? 'audio/ogg' : 'application/octet-stream'),
    });
    if (!text.trim() && !files.length) return;
    return { event: { ...base, externalId: `${chat}:${msg.message_id}`, kind: 'message', addressed, text: text.trim(), files } };
  };
}
