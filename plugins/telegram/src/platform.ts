/** Telegram, for the kit: the Bot API for a person's own bot, the relay for the Timon app. */
import {
  DriverError, isDriverError, sleep, telegramDialect, type BotIdentity, type Driver, type DriverSession, type MessagingPlatform,
  type OutgoingMessage, type Reply,
} from '../../../packages/messaging-kit/src/index.js';
import type { PluginContext, PluginMessagePlace } from '../../../packages/sdk/src/index.js';
import { CARD_LIMITS, sentCards, widgetOf } from './cards.js';
import { membership, updates, widgetQuery, type Bot, type WidgetTap } from './events.js';
import { legacyOf } from './legacy.js';
import { timon } from './timon.js';
import { botId } from './token.js';

type Network = Pick<DriverSession, 'fetch' | 'signal' | 'secrets'>;
type Storage = PluginContext['storage']['kv'];
export type TelegramTiming = { conflictMs: number };

const ORIGIN = 'https://api.telegram.org/';
const REACTIONS = { seen: '👀', done: '👍', failed: '😢', stopped: '👌' };
const POLL_SECONDS = 30;
const CALL_MS = 45_000;
const UPLOAD_MS = 120_000;
const MAX_DOWNLOAD = 18 * 1024 * 1024;
const MAX_PHOTO = 10 * 1024 * 1024;
const MAX_PLACES = 200;
const HOUR_MS = 3_600_000;
const COMMANDS = [
  { command: 'new', description: 'Start a new conversation' },
  { command: 'stop', description: 'Stop the current answer' },
];

const READ_ELSEWHERE = 'Another program reads this bot. Stop it, then switch this connection off and on.';
const HAS_WEBHOOK = 'A webhook is set on this bot. Remove it in the service that set it, then switch this connection off and on.';
/** Somebody else gets the messages of this bot: insisting would only take them away from each other. */
class Conflict extends Error {}

function api(session: Network) {
  const { z } = timon.kit;
  const token = session.secrets.token ?? '';
  const id = botId(token);
  const envelope = z.object({
    ok: z.boolean(), result: z.unknown().optional(), error_code: z.int().optional(),
    parameters: z.object({ retry_after: z.int().positive().optional() }).optional(),
  });
  async function request(path: string, init: RequestInit, signal: AbortSignal, limitMs = CALL_MS): Promise<Response> {
    try {
      return await session.fetch(ORIGIN + path, { ...init, redirect: 'error', signal: AbortSignal.any([session.signal, signal, AbortSignal.timeout(limitMs)]) });
    } catch (error) {
      if (error instanceof Error && error.name === 'PluginPolicyError') {
        throw new DriverError('unavailable', 'Allow this plugin to reach api.telegram.org on its page in the Marketplace');
      }
      // The address of every call holds the token, and an error of the network may quote it.
      throw new DriverError('unavailable', 'Telegram cannot be reached');
    }
  }
  async function call(method: string, body: Record<string, unknown> | FormData = {}, signal = session.signal, limitMs?: number): Promise<unknown> {
    const response = await request(`bot${token}/${method}`, {
      method: 'POST', ...(body instanceof FormData ? { body } : { body: JSON.stringify(body), headers: { 'content-type': 'application/json' } }),
    }, signal, limitMs);
    const answer = envelope.safeParse(await response.json().catch(() => null)).data;
    if (response.ok && answer?.ok) return answer.result;
    const code = answer?.error_code ?? response.status;
    if (code === 409) throw new Conflict(READ_ELSEWHERE);
    throw DriverError.fromStatus('Telegram', code, answer?.parameters?.retry_after ? answer.parameters.retry_after * 1000 : undefined);
  }
  async function me() {
    const user = z.object({ id: z.int().positive(), is_bot: z.literal(true), username: z.string().regex(/^\w{1,64}$/) }).safeParse(await call('getMe')).data;
    if (!user || String(user.id) !== id) throw new DriverError('not_allowed', 'Telegram does not know this bot');
    return { id, username: user.username };
  }
  async function download(file: string, signal: AbortSignal) {
    const info = z.object({ file_path: z.string().regex(/^[\w.-]+(?:\/[\w.-]+)*$/) }).safeParse(await call('getFile', { file_id: file }, signal)).data;
    if (!info || info.file_path.split('/').includes('..')) throw new DriverError('platform_error', 'Telegram gave no usable file');
    const response = await request(`file/bot${token}/${info.file_path}`, {}, signal);
    if (!response.ok || !response.body) throw DriverError.fromStatus('Telegram', response.status);
    const chunks: Uint8Array[] = [];
    let total = 0;
    for await (const chunk of response.body) {
      total += chunk.byteLength;
      if (total > MAX_DOWNLOAD) throw new DriverError('too_large', 'This file is too large');
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  }
  return { id, call, me, download };
}

const identityOf = ({ id, username }: Bot): BotIdentity => ({ id, name: `@${username}`, url: `https://t.me/${username}?start={code}` });

const target = (reply: Reply) => ({ chat_id: reply.chat, ...(reply.topic ? { message_thread_id: Number(reply.topic) } : {}) });
const answerTo = (reply: Reply) => ({
  ...target(reply), ...(reply.message ? { reply_parameters: { message_id: Number(reply.message), allow_sending_without_reply: true } } : {}),
});
const content = ({ text, buttons }: Omit<OutgoingMessage, 'key'>) => ({
  text, parse_mode: 'HTML', link_preview_options: { is_disabled: true },
  reply_markup: { inline_keyboard: (buttons ?? []).map(({ id, value, label }) => [{ text: label, callback_data: `${id}|${value}` }]) },
});

/**
 * Where the bot can write. Telegram has no list to ask for: these are the
 * groups it was added to and the chats that spoke to it, kept across restarts.
 */
function placesKept(kv: Storage, key: string) {
  const { z } = timon.kit;
  const schema = z.array(z.object({ id: z.string(), kind: z.enum(['direct', 'group']), name: z.string().optional() }));
  const known = new Map<string, PluginMessagePlace>();
  const save = (): Promise<void> => kv.set(key, [...known.values()].map(({ id, kind, name }) => ({ id, kind, ...(name ? { name } : {}) })));
  return {
    list: () => [...known.values()].sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'group' ? -1 : 1)),
    async load() { for (const place of schema.safeParse(await kv.get(key)).data ?? []) known.set(place.id, place); },
    async add(place: PluginMessagePlace) {
      const before = known.get(place.id);
      if (before && before.name === place.name) return;
      known.set(place.id, place);
      // Strangers who write in private must not push the groups out.
      if (known.size > MAX_PLACES) known.delete(([...known.values()].find(({ kind, id }) => kind === 'direct' && id !== place.id) ?? [...known.values()][0]!).id);
      await save();
    },
    async remove(id: string) { if (known.delete(id)) await save(); },
  };
}

export function openTelegram(session: DriverSession, kv: Storage, { conflictMs }: TelegramTiming): Driver {
  const { z } = timon.kit;
  const controller = new AbortController();
  const signal = AbortSignal.any([session.signal, controller.signal]);
  const { id, call, me, download } = api({ ...session, signal });
  const offsetKey = `offset/${id}`;
  const places = placesKept(kv, `places/${id}`);
  const cards = sentCards(kv, `cards/${id}`);
  const batch = z.array(z.looseObject({ update_id: z.int().nonnegative() })).max(100);

  /** What the page of a card is told of its tap. */
  async function took(tap: WidgetTap): Promise<{ status: string } | { error: string }> {
    const card = await cards.of(tap.event.reply.chat!, tap.message);
    const status = card ? await session.receive({ ...tap.event, card: { id: card, data: tap.data } }) : 'gone';
    if (status === 'accepted' || status === 'duplicate') return { status: 'answered' };
    return { error: status === 'forbidden' ? 'You may not answer this card' : 'This card is no longer active' };
  }

  /**
   * Answered within the 15 seconds Telegram gives, whatever happens: a query
   * cannot be taken up later, so one Timon could not keep asks for another tap.
   */
  async function query({ query: queryId, tap }: { query: string; tap?: WidgetTap }): Promise<void> {
    const told = tap
      ? await took(tap).catch(() => ({ error: 'Timon could not take this. Tap again.' }))
      : { error: 'Only timon.submit on a tap is taken' };
    await call('answerWidgetQuery', { widget_query_id: queryId, data: JSON.stringify(told) })
      .catch(() => { if (!signal.aborted) session.log.warn('Telegram did not take the answer to a card'); });
  }

  async function listen(): Promise<void> {
    await places.load();
    const bot = await me();
    session.known?.(identityOf(bot));
    if (z.object({ url: z.string() }).parse(await call('getWebhookInfo')).url) throw new Conflict(HAS_WEBHOOK);
    const legacy = await legacyOf(kv, id);
    const parse = updates(new Set(legacy?.groups));
    const saved = await kv.get(offsetKey);
    let offset = Math.max(typeof saved === 'number' ? saved : 0, legacy ? timon.workers.channelCursor(legacy.channel) : 0);

    const handle = async (update: { update_id: number }): Promise<void> => {
      const moved = membership(update);
      if (moved) { await (moved.present ? places.add(moved.place) : places.remove(moved.place.id)); return; }
      const asked = widgetQuery(update);
      if (asked) { await query(asked); return; }
      const read = parse(update, bot);
      if (!read) return;
      if (read.callback) void call('answerCallbackQuery', { callback_query_id: read.callback }).catch(() => undefined);
      // Handed over without waiting for anything: the next message of the batch would pass in front.
      await Promise.all([read.event.addressed ? places.add(read.event.place) : undefined, session.receive(read.event)]);
    };

    let conflictAt = -Infinity;
    // The first call does not wait: it says at once whether the bot is free.
    for (let timeout = 0; !signal.aborted;) {
      let received;
      try { received = batch.parse(await call('getUpdates', { timeout, offset, allowed_updates: ['message', 'callback_query', 'my_chat_member', 'widget_query'] })); }
      catch (error) {
        // The wait of a daemon that just died can still be open at Telegram. It ends by itself: one more try, never two in a row.
        if (!(error instanceof Conflict) || Date.now() - conflictAt < HOUR_MS) throw error;
        conflictAt = Date.now();
        session.connecting(error.message);
        await sleep(conflictMs, signal);
        timeout = 0;
        continue;
      }
      signal.throwIfAborted();
      session.online();
      if (timeout === 0) {
        timeout = POLL_SECONDS;
        await call('setMyCommands', { commands: COMMANDS }).catch(() => { if (!signal.aborted) session.log.warn('Telegram did not take the list of commands'); });
      }
      const handled = await Promise.allSettled(received.map(handle));
      for (const [index, outcome] of handled.entries()) {
        // Asked again from the first one that was not kept: those after it are recognised.
        if (outcome.status === 'rejected') throw new DriverError('unavailable', 'Timon could not keep a message');
        offset = received[index]!.update_id + 1;
      }
      if (received.length) {
        await kv.set(offsetKey, offset);
        if (legacy) timon.workers.channelCursor(legacy.channel, offset);
      } else await sleep(100, signal);
    }
  }
  const done = listen().catch((error: unknown) => {
    if (signal.aborted) return;
    // A failure would have Timon open the bot again and again, against whoever reads it now.
    if (error instanceof Conflict) session.connecting(error.message);
    else session.failed(isDriverError(error) ? error : new DriverError('platform_error', 'Telegram answered something unexpected'));
  });

  const send: Driver['send'] = async (reply, message) =>
    String(z.object({ message_id: z.int() }).parse(await call('sendMessage', { ...answerTo(reply), ...content(message) })).message_id);
  return {
    text: { dialect: telegramDialect, limit: 4096 },
    send,
    post: (chat, message) => send({ chat }, message),
    edit: async (reply, message, value) => { await call('editMessageText', { chat_id: reply.chat, message_id: Number(message), ...content(value) }); },
    react: async (reply, state) => {
      await call('setMessageReaction', { chat_id: reply.chat, message_id: Number(reply.message), reaction: [{ type: 'emoji', emoji: REACTIONS[state] }] });
    },
    typing: async (reply) => { await call('sendChatAction', { ...target(reply), action: 'typing' }); },
    places: async () => ({ places: places.list() }),
    getFile: (file, stop) => download(file.id, stop),
    sendFile: async (reply, file, stop: AbortSignal = signal) => {
      const upload = async (method: string, field: string): Promise<void> => {
        const form = new FormData();
        for (const [name, value] of Object.entries(answerTo(reply))) form.set(name, typeof value === 'string' ? value : JSON.stringify(value));
        form.set(field, new Blob([new Uint8Array(file.data)], { type: file.mime }), file.name);
        await call(method, form, stop, UPLOAD_MS);
      };
      if (/^image\/(?:jpeg|png|webp)$/.test(file.mime) && file.data.byteLength <= MAX_PHOTO) {
        // Telegram refuses some pictures it takes as files, very long ones for example.
        try { await upload('sendPhoto', 'photo'); return; }
        catch (error) { if (!isDriverError(error, 'platform_error')) throw error; }
      }
      await upload('sendDocument', 'document');
    },
    sendCard: async (reply, card, stop: AbortSignal = signal) => {
      // A chat with a positive id is a private one, the only place Telegram takes a widget.
      if (!/^[1-9]\d*$/.test(reply.chat ?? '')) throw new DriverError('not_allowed', 'Telegram shows cards in private chats only');
      const widget = widgetOf(card.html);
      if (!widget) throw new DriverError('too_large', 'This card is too large for Telegram');
      // The caption is what a chat list, a notification and an app too old for widgets show.
      const sent = z.object({ message_id: z.int() }).parse(await call('sendWidget', { ...answerTo(reply), ...widget, caption: card.title.slice(0, 1024) || 'Card' }, stop));
      // It left: only its taps would be lost, and Timon must not say it stayed.
      await cards.add(reply.chat!, sent.message_id, card.id).catch(() => { session.log.warn('a card sent could not be remembered: its taps will not be taken'); });
    },
    close: async () => { controller.abort(); await done; },
  };
}

export function telegram(kv: Storage, timing: TelegramTiming = { conflictMs: 35_000 }): MessagingPlatform {
  return {
    // The relay has no card to carry yet: through the Timon app, each one stays in Timon, its title told.
    cards: CARD_LIMITS,
    own: {
      secrets: ['token'],
      identify: async (session) => identityOf(await api(session).me()),
      open: (session) => openTelegram(session, kv, timing),
    },
    official: {
      platform: 'telegram',
      // A private chat has the id of its person; a group has a negative one.
      ownerOf: ({ external, label }) => (/^[1-9]\d*$/.test(external) ? { id: external, name: label } : null),
    },
  };
}
