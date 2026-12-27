import * as z from '../../../orchestrator/node_modules/zod/mini/index.js';
import { slackDialect, type Driver, type MessagingPlatform, type OutgoingMessage, type ReactionState } from '../../../packages/messaging-kit/src/index.js';
import { id, SlackApi, timestamp } from './api.js';
import { SlackEvents } from './events.js';
import { connect, dial, listenToSlack, type Dial } from './socket.js';

const reactions: Record<ReactionState, string> = { seen: 'eyes', done: 'white_check_mark', failed: 'x', stopped: 'octagonal_sign' };

function content({ text, buttons }: Omit<OutgoingMessage, 'key'>) {
  return {
    text, unfurl_links: false, unfurl_media: false,
    blocks: [
      { type: 'section', text: { type: 'mrkdwn', text, verbatim: true }, expand: true },
      ...(buttons?.length ? [{ type: 'actions', elements: buttons.map(({ id, label, value }) => ({
        type: 'button', action_id: id, value, text: { type: 'plain_text', text: Array.from(label).slice(0, 75).join('') },
      })) }] : []),
    ],
  };
}

function driver(api: SlackApi, events: SlackEvents, close: () => void): Driver {
  const post = async (channel: string, message: OutgoingMessage, thread?: string) => {
    const { ts } = await api.call('chat.postMessage', { ...content(message), channel, thread_ts: thread }, z.object({ ts: timestamp }));
    events.follow(channel, thread ?? ts);
    return ts;
  };
  const pending = new Map<string, Promise<void>>();
  return {
    text: { dialect: slackDialect, limit: 3000 },
    send: (reply, message) => post(reply.channel!, message, reply.thread),
    post,
    async edit(reply, ts, message) {
      await api.call('chat.update', { channel: reply.channel, ts, ...content(message) }, z.object({}));
    },
    async react({ channel, ts, thread }, state) {
      // Timon took the message: the rest of the thread is for the agent, even before it answers.
      if (thread) events.follow(channel!, thread);
      const key = `${channel}:${ts}`;
      const body = { channel, timestamp: ts };
      // A quick answer may finish before the first reaction returns.
      const turn = (pending.get(key) ?? Promise.resolve()).catch(() => undefined).then(async () => {
        if (state !== 'seen') await api.call('reactions.remove', { ...body, name: reactions.seen }, z.object({})).catch(() => undefined);
        await api.call('reactions.add', { ...body, name: reactions[state] }, z.object({}));
      });
      pending.set(key, turn);
      try { await turn; } finally { if (pending.get(key) === turn) pending.delete(key); }
    },
    async places(cursor) {
      const page = await api.call('users.conversations', {
        types: 'public_channel,private_channel', exclude_archived: 'true', limit: '100', ...(cursor ? { cursor } : {}),
      }, z.object({
        channels: z.array(z.object({ id, name: z.string() })),
        response_metadata: z.optional(z.object({ next_cursor: z.optional(z.string()) })),
      }));
      return {
        places: page.channels.map(({ id, name }) => ({ id, name, kind: 'group' })),
        cursor: page.response_metadata?.next_cursor || undefined,
      };
    },
    getFile: (file, signal) => api.download(file.id, file.size, signal),
    sendFile: (reply, file, signal?: AbortSignal) => api.upload(file.name, file.data, reply.channel!, reply.thread, signal),
    close,
  };
}

export function slack(open: Dial = dial): MessagingPlatform {
  return {
    own: {
      secrets: ['appToken', 'botToken'],
      async identify(input) {
        const api = new SlackApi(input);
        const bot = await api.bot();
        await connect(api, bot.app, input.signal, open);
        return { id: `${bot.team}:${bot.user}`, name: bot.name, url: `https://slack.com/app_redirect?app=${bot.app}&team=${bot.team}` };
      },
      async open(session) {
        const api = new SlackApi(session);
        const bot = await api.bot();
        const events = new SlackEvents(bot, api, session.log);
        return driver(api, events, listenToSlack(api, bot.app, events, session, open));
      },
    },
    official: { platform: 'slack', senderIds: 'route', ownerOf: () => null },
  };
}
