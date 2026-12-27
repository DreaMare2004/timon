/**
 * The bots Timon read before this package had a connection of its own: one file
 * per channel in the channels folder, read by a worker of the app. Each becomes
 * a connection, once. The files stay as they are and the acknowledgements stay
 * shared, so going back to an older Timon goes on where this one stopped.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { PluginContext, PluginMessagePlace } from '../../../packages/sdk/src/index.js';
import type { Messaging } from '../../../packages/messaging-kit/src/index.js';
import { newVault } from '../../../packages/messaging-kit/src/keep.js';
import { timon } from './timon.js';
import { botId } from './token.js';

type Storage = PluginContext['storage']['kv'];

/** `channel`: whose acknowledgements the reader shares. `groups`: where the bot answered every message it was given, not only its mentions. */
export type Legacy = { channel: string; groups: string[] };

const HOST = 'api.telegram.org';
const MAX_IDLE_MINUTES = 43_200;
const FILE = /^[a-zA-Z0-9_-][a-zA-Z0-9._-]{0,63}\.json$/;
const keyOf = (bot: string): string => 'legacy/' + bot;

export async function legacyOf(kv: Storage, bot: string): Promise<Legacy | undefined> {
  const { z } = timon.kit;
  return z.object({ channel: z.string(), groups: z.array(z.string()) }).safeParse(await kv.get(keyOf(bot))).data;
}

/** Without a list, a channel answered whoever wrote to it. The chats it talked with go on; anybody new asks first. */
function placesOf(name: string, allowed: readonly number[]): PluginMessagePlace[] {
  const chats = allowed.length ? allowed.map(String) : timon.workers.channelChats(name);
  return [...new Set(chats)].map((id) => ({ id, kind: id.startsWith('-') ? 'group' : 'direct' }));
}

export async function importChannels({ ctx, transport, vault }: Messaging): Promise<void> {
  const { z } = timon.kit;
  const { channelsDir, botSecretEnv, importChannel, channelImported } = timon.workers;
  if (!existsSync(channelsDir)) return;
  const env = z.string().regex(/^[A-Za-z_][A-Za-z_0-9]*$/);
  const schema = z.object({
    default_agent: z.string().trim().min(1), bot_token_env: env, api_token_env: env.optional(),
    allowed_chat_ids: z.array(z.int()).default([]), conversation_idle_minutes: z.number().nonnegative().default(30),
  });
  const kv = ctx.storage.kv;

  const carry = async (name: string, raw: unknown): Promise<void> => {
    const channel = schema.parse(raw);
    const token = (process.env[channel.bot_token_env] || botSecretEnv()[channel.bot_token_env] || '').trim();
    // Public, unlike the rest of the token. Whether Telegram still takes it is seen when the connection opens: Timon may be offline now.
    const bot = botId(token);
    const before = await legacyOf(kv, bot);
    // Two files of one bot took each other's messages: the first one goes on.
    if (before && before.channel !== name) return;
    const places = placesOf(name, channel.allowed_chat_ids);
    // Kept first: the reader starts as soon as the connection exists.
    await kv.set(keyOf(bot), { channel: name, groups: places.filter(({ kind }) => kind === 'group').map(({ id }) => id) });
    const key = newVault();
    await vault.write(key, { token });
    let made = false;
    try {
      made = await importChannel({
        places, host: HOST, ...(channel.api_token_env ? { tokenEnv: channel.api_token_env } : {}),
        same: ({ bot: known }) => typeof known === 'object' && known !== null && 'id' in known && known.id === bot,
        connection: {
          transport, agent: channel.default_agent, idleMinutes: Math.min(MAX_IDLE_MINUTES, Math.ceil(channel.conversation_idle_minutes)),
          config: { mode: 'own', bot: { id: bot, name: 'Telegram ' + bot }, vault: key, language: 'en', own: {} },
        },
      });
    } finally { if (!made) await vault.erase(key, ['token']); }
  };

  for (const file of readdirSync(channelsDir, { withFileTypes: true })) {
    if (!file.isFile() || !FILE.test(file.name)) continue;
    const name = file.name.slice(0, -'.json'.length);
    const done = 'imported/' + name;
    const told = 'left/' + name;
    try {
      if (await kv.get(done)) continue;
      const raw: unknown = JSON.parse(readFileSync(join(channelsDir, file.name), 'utf8'));
      if (z.object({ type: z.string() }).safeParse(raw).data?.type !== 'telegram') continue;
      await carry(name, raw);
      await kv.set(done, true);
      if (await kv.get(told)) { channelImported(name, true); await kv.del(told); }
    } catch {
      // What failed may quote the token.
      ctx.log.warn(`the channel ${name} was not carried over: check its account, its bot token and its file`);
      if (await kv.get(told)) continue;
      channelImported(name, false);
      await kv.set(told, true);
    }
  }
}
