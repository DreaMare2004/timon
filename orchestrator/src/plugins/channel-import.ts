/**
 * What the retired channel worker of the app leaves to the package that takes
 * its bots over: the agent, the chats it answered, its acknowledgements.
 *
 * Reached through the system area `workers` alone, so by packages Timon vouches
 * for. The app's files are read and kept as they are: an older version of Timon
 * finds them, and its place in the queue, where it left them.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import Database from 'better-sqlite3';
import { daemonMessage } from '../daemon-message.js';
import { dbApi, type UserRow } from '../db.js';
import { mainAgentName } from '../main-agent.js';
import { createNotification, resolveAnchor } from '../notifications.js';
import { TIMON_HOME } from '../paths.js';
import { hashApiToken } from '../users/api-tokens.js';
import { integrationService } from './integration-runtime.js';
import type { PluginConnectionInput, PluginJsonObject, PluginMessagePlace } from './integration-types.js';
import { grantPluginPolicyScope } from './policy-grants.js';
import { assertFetchAllowed } from './policy.js';

const MAX_CHATS = 500;
/** The name of the main agent before its owner gives it one. */
const SEED_AGENT = '_main';

/** The queue of the app, never created from here. */
function withChannelsDb<T>(read: (db: Database.Database) => T, none: T): T {
  const file = join(TIMON_HOME, 'channels.db');
  if (!existsSync(file)) return none;
  const db = new Database(file, { fileMustExist: true });
  try { return read(db); } finally { db.close(); }
}

/** Where a channel's reader is. With `offset`, moves it there first, never back: the older reader goes on from the same place. */
export function channelCursor(channel: string, offset?: number): number {
  return withChannelsDb((db) => {
    if (offset !== undefined) db.prepare('INSERT INTO cursors(channel,offset) VALUES (?,?) ON CONFLICT(channel) DO UPDATE SET offset=MAX(offset,excluded.offset)').run(channel, offset);
    return (db.prepare('SELECT offset FROM cursors WHERE channel=?').get(channel) as { offset: number } | undefined)?.offset ?? 0;
  }, 0);
}

/** The chats a channel really talks with, the latest first. */
export function channelChats(channel: string): string[] {
  return withChannelsDb((db) => {
    if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='conversations'").get()) return [];
    return (db.prepare('SELECT chat_id FROM conversations WHERE channel=? ORDER BY last_at DESC LIMIT ?').all(channel, MAX_CHATS) as { chat_id: string }[]).map((row) => row.chat_id);
  }, []);
}

export type ChannelImport = {
  connection: PluginConnectionInput;
  /** Whom the channel answered: a direct chat, or a whole group. */
  places: readonly PluginMessagePlace[];
  /** The variable that holds the API token the channel acted with. Absent: it acted as the install's administrator. */
  tokenEnv?: string;
  /** The one host its worker already called. */
  host: string;
  /** Recognises a connection already made for the same bot, whoever made it. */
  same(config: PluginJsonObject): boolean;
};

/** The account the channel acted as, never a wider one: the scope of a limited token has no equivalent on a connection. */
function accountOf(tokenEnv: string | undefined): UserRow | null | undefined {
  if (!tokenEnv) return dbApi.getActiveSuperadmin();
  const live = dbApi.getLiveApiToken(hashApiToken(process.env[tokenEnv] ?? ''));
  return live && !live.permissions && !live.token.mission_id ? live.user : undefined;
}

/** False when a connection already reads this bot. Throws, and leaves nothing behind, when the channel cannot be carried over. */
export async function importChannel(pluginId: string, { connection, places, tokenEnv, host, same }: ChannelImport): Promise<boolean> {
  const service = integrationService();
  const { store } = service;
  if (store.connectionsOf(null).some((known) => known.pluginId === pluginId && same(known.config))) return false;
  const owner = accountOf(tokenEnv);
  if (!owner) throw new Error('No active account for this channel');
  const agent = connection.agent === SEED_AGENT ? mainAgentName() ?? SEED_AGENT : connection.agent;
  // A plugin may not choose the seed name. Here the operator's own file did, so it is written past that check.
  const seed = agent === SEED_AGENT;
  const made = await service.create(pluginId, owner.id, { ...connection, agent: seed ? 'main' : agent });
  // Listeners start on a later turn of the event loop: nothing may wait between here and the end.
  try {
    store.db.transaction(() => {
      if (seed) store.updateConnection({ ...made, agent, revision: made.revision + 1 }, made.revision);
      for (const place of places) {
        if (place.kind === 'group') { store.access.putPlace(made.id, { ...place, members: 'everyone', post: false }); continue; }
        store.access.check(made.id, { id: place.id }, place);
        if (!store.access.decide(made.id, place.id, place.id, 'allow')) throw new Error('A chat could not be carried over');
      }
    }).immediate();
    allowHost(pluginId, host);
    return true;
  } catch (error) {
    store.removeConnection(made.id);
    throw error;
  }
}

/** Once per import: a permission the operator withdraws later stays withdrawn. */
function allowHost(pluginId: string, host: string): void {
  try { assertFetchAllowed(pluginId, `https://${host}`, { requestOnRefusal: false }); }
  catch {
    grantPluginPolicyScope({ id: pluginId, permissions: ['http:outbound'], http: { hosts: [{ host, why: 'Its bot already used it.' }] } }, { kind: 'http:outbound', host });
  }
}

/** Says in Timon that a channel stayed behind, and takes it back once it follows. */
export function channelImported(channel: string, done: boolean): void {
  const anchor = `channel-import:${channel}`;
  if (done) { resolveAnchor(anchor); return; }
  createNotification({
    type: 'action_required', anchor,
    title: `The channel ${channel} was not carried over`,
    body: 'Its bot no longer answers. Connect it in the settings of the plugin, or check its token and restart Timon. Its file is still there.',
    message: daemonMessage('channel_not_carried_over', { channel }),
  });
}
