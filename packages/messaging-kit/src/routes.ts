/**
 * What the settings screen asks of its plugin, under `/api/plugins/<id>/`.
 * People, places and the owner's code are not here: they are Timon's, and the
 * screen reads them with `useMessagingConnections`.
 *
 * Every route needs a signed-in person, whose own connections alone it reaches:
 * an agent that could add a connection, or change who answers, would open a way
 * in for others. A credential goes in and never comes back.
 */
import type { NextFunction, Request, Response } from 'express';
import type { PluginMessagingConnection } from '../../sdk/src/index.js';
import { isDriverError, type BotIdentity, type OwnMode } from './driver.js';
import { asJson, messageOf, networkOf, newVault, parseConfig, RELAY_KEY, relayAddress, scrubber, type ConnectionConfig } from './keep.js';
import type { Messaging } from './plugin.js';
import { promptsKey } from './prompts.js';
import { askRelay } from './relay/client.js';
import { createIdentitySecret, openIdentity } from './relay/identity.js';
import { relayOrigin } from './relay/protocol.js';
import type { ConnectionView, LinkView, MessagingView, OfficialAvailability, RefusalReason } from './views.js';

const STATUS: Record<RefusalReason, number> = {
  person_required: 403, not_found: 404, invalid: 400, bot_refused: 422, bot_unreachable: 502, host_closed: 409, bot_taken: 409, bot_other: 409,
  official_off: 409, relay_unreachable: 502, relay_busy: 429, failed: 500,
};
class Refusal extends Error { constructor(readonly reason: RefusalReason, message: string) { super(message); } }

const IDENTIFY_MS = 15_000;
const MAX_SECRET = 8_192;
const PROBE_VAULT = '0'.repeat(16);
const AVAILABILITY_MS = 30_000;

export function mountRoutes(messaging: Messaging): void {
  const { ctx, platform, vault, open } = messaging;
  const router = ctx.router();

  router.use((_req: Request, res: Response, next: NextFunction) => {
    const caller = ctx.caller();
    if (caller?.kind === 'person') { next(); return; }
    res.status(caller ? 403 : 401).json({ error: 'A connection is set up by a signed-in person', reason: 'person_required' satisfies RefusalReason });
  });
  const answer = (work: (req: Request) => Promise<unknown>) => (req: Request, res: Response, next: NextFunction): void => {
    work(req).then((body) => { res.json(body ?? { ok: true }); }, next);
  };

  const mine = async (req: Request): Promise<{ connection: PluginMessagingConnection; config: ConnectionConfig }> => {
    const connection = await ctx.connections.get(String(req.params.id)).catch(() => undefined);
    if (!connection || connection.transport !== messaging.transport) throw new Refusal('not_found', 'No such connection');
    return { connection, config: parseConfig(platform, connection.config) };
  };
  const view = (connection: PluginMessagingConnection): ConnectionView => {
    const { mode, bot } = parseConfig(platform, connection.config);
    const { client, known = bot } = open.get(connection.id) ?? {};
    const official = platform.official;
    const offered = official && client?.offers(official.platform);
    return {
      id: connection.id, mode, bot: known ? { name: known.name, url: known.url ?? null } : null,
      relay: mode === 'official' ? {
        online: offered === true, ...(offered === false ? { off: true } : {}),
        routes: (client?.routes ?? []).filter((route) => route.platform === official?.platform).map((route) => ({
          id: route.id, label: route.label || route.external,
        })),
      } : null,
    };
  };

  router.get('/connections', answer(async (): Promise<MessagingView> => ({
    modes: { own: platform.own !== undefined, official: platform.official !== undefined },
    connections: (await ctx.connections.list()).filter(({ transport }) => transport === messaging.transport).map(view),
  })));

  // Asked only when the choice of a mode is on display: a person's own bot never makes this machine call the relay.
  let asked: { at: number; answer: Promise<OfficialAvailability> } | undefined;
  router.get('/official', answer(async () => {
    if (!asked || Date.now() - asked.at > AVAILABILITY_MS) asked = { at: Date.now(), answer: availability(messaging) };
    return { availability: await asked.answer };
  }));

  router.post('/connections', answer(async (req) => {
    const { mode, agent, secrets, config, language } = body(req);
    if (typeof agent !== 'string' || !agent || (mode !== 'own' && mode !== 'official') || !platform[mode]) throw new Refusal('invalid', 'Choose an agent and a mode');
    const base = { mode, vault: newVault(), language, own: config ?? {} };
    let values: Record<string, string>;
    let kept: ConnectionConfig;
    if (mode === 'official') {
      const relay = relayAddress(ctx);
      values = { [RELAY_KEY]: createIdentitySecret() };
      const found = await askRelay({ url: relay, identity: openIdentity(values[RELAY_KEY]!), client: messaging.client });
      if (!found) throw new Refusal('relay_unreachable', 'The Timon relay cannot be reached');
      if (!found[platform.official!.platform]) throw new Refusal('official_off', 'The Timon app is not available for this platform');
      kept = parse(messaging, { ...base, relay });
    } else {
      values = credentials(platform.own!, secrets);
      kept = parse(messaging, { ...base, bot: { id: '?', name: '?' } });
      kept.bot = await identify(messaging, values, kept);
      const { id } = kept.bot;
      if ([...open.values()].some(({ bot }) => bot === id)) throw new Refusal('bot_taken', 'Another connection already uses this bot');
    }
    await vault.write(kept.vault, values);
    try {
      const connection = await ctx.connections.create({ transport: messaging.transport, agent, config: asJson(kept) });
      return { connection: view(connection) };
    } catch (error) {
      await vault.erase(kept.vault, Object.keys(values));
      throw error;
    }
  }));

  router.patch('/connections/:id', answer(async (req) => {
    const { connection, config } = await mine(req);
    const { agent, enabled, secrets } = body(req);
    const patch = {
      ...(typeof agent === 'string' && agent ? { agent } : {}),
      ...(typeof enabled === 'boolean' ? { enabled } : {}),
    };
    if (secrets === undefined) return { connection: view(await ctx.connections.update(connection.id, patch)) };
    if (config.mode !== 'own') throw new Refusal('invalid', 'This connection has no credentials to enter');
    const values = credentials(platform.own!, secrets);
    const bot = await identify(messaging, values, config);
    // Its people and places are those of the first bot.
    if (bot.id !== config.bot?.id) throw new Refusal('bot_other', 'This is another bot');
    await vault.write(config.vault, values);
    return { connection: view(await ctx.connections.update(connection.id, { ...patch, config: asJson({ ...config, bot, renewed: Date.now() }) })) };
  }));

  router.delete('/connections/:id', answer(async (req) => {
    const { connection, config } = await mine(req);
    await ctx.connections.remove(connection.id);
    if (config.mode === 'official') {
      await messaging.farewell(config);
      await platform.official?.forget?.(connection.id);
    } else await vault.erase(config.vault, platform.own!.secrets);
    for (const { key } of await ctx.storage.kv.list(promptsKey(connection.id))) await ctx.storage.kv.del(key);
  }));

  router.post('/connections/:id/link', answer(async (req): Promise<LinkView> => {
    const { connection } = await mine(req);
    const client = open.get(connection.id)?.client;
    if (!client) throw new Refusal('relay_unreachable', 'The connection to the relay is not open');
    const official = platform.official!;
    const link = await client.startLink(official.platform);
    if (!official.validateLink) return link;
    if (!official.validateLink(link.url)) throw new Refusal('invalid', 'The relay returned an invalid link');
    return { url: link.url, check: link.check, expiresAt: link.expiresAt };
  }));

  router.delete('/connections/:id/routes/:route', answer(async (req) => {
    const { connection } = await mine(req);
    const client = open.get(connection.id)?.client;
    if (!client) throw new Refusal('relay_unreachable', 'The connection to the relay is not open');
    await client.unlink(String(req.params.route));
    await platform.official?.forget?.(connection.id, String(req.params.route));
  }));

  // Express knows an error handler by its four arguments.
  router.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const { reason, message } = refusalOf(error);
    if (reason === 'failed') ctx.log.error(`a settings request failed: ${message}`);
    res.status(STATUS[reason]).json({ error: message, reason });
  });
}

function refusalOf(error: unknown): { reason: RefusalReason; message: string } {
  if (error instanceof Refusal) return error;
  if (isDriverError(error)) {
    const reason: RefusalReason = error.code === 'platform_off' ? 'official_off' : error.code === 'rate_limited' ? 'relay_busy' : error.code === 'unavailable' ? 'relay_unreachable' : 'failed';
    return { reason, message: error.message };
  }
  return { reason: 'failed', message: messageOf(error) };
}

function body(req: Request): Record<string, unknown> {
  const value: unknown = req.body;
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Refusal('invalid', 'Invalid request');
  return value as Record<string, unknown>;
}

function parse({ platform }: Messaging, value: unknown): ConnectionConfig {
  try { return parseConfig(platform, value); }
  catch (error) { throw new Refusal('invalid', messageOf(error)); }
}

/** Exactly the credentials the platform names, none empty. The refusal quotes none of them. */
function credentials(own: OwnMode, value: unknown): Record<string, string> {
  const given = typeof value === 'object' && value !== null ? value as Record<string, unknown> : {};
  return Object.fromEntries(own.secrets.map((name) => {
    const secret = given[name];
    if (typeof secret !== 'string' || !secret.trim() || secret.length > MAX_SECRET) throw new Refusal('invalid', `Enter ${name}`);
    return [name, secret.trim()];
  }));
}

async function identify({ ctx, platform }: Messaging, secrets: Record<string, string>, config: ConnectionConfig): Promise<BotIdentity> {
  const scrub = scrubber(Object.values(secrets));
  const reach = networkOf(ctx);
  let closed = false;
  // Seen here, since a driver may hide why a call failed: its address can hold a credential.
  const fetch: typeof globalThis.fetch = async (...input) => {
    try { return await reach(...input); }
    catch (error) { closed ||= error instanceof Error && error.name === 'PluginPolicyError'; throw error; }
  };
  try { return await platform.own!.identify({ secrets, config: config.own, fetch, signal: AbortSignal.timeout(IDENTIFY_MS) }); }
  catch (error) {
    if (closed) throw new Refusal('host_closed', 'Timon does not let this plugin reach the platform yet');
    const refused = isDriverError(error, 'not_allowed') || isDriverError(error, 'bad_request');
    throw new Refusal(refused ? 'bot_refused' : 'bot_unreachable', scrub(messageOf(error)));
  }
}

/** With an identity of its own, made once: the relay counts new ones. */
async function availability({ ctx, platform, vault, client }: Messaging): Promise<OfficialAvailability> {
  if (!platform.official) return 'none';
  let relay: string;
  try { relay = relayOrigin(relayAddress(ctx)); } catch { return 'unreachable'; }
  let key = (await vault.read(PROBE_VAULT, [RELAY_KEY]).catch(() => null))?.[RELAY_KEY];
  if (!key) {
    key = createIdentitySecret();
    await vault.write(PROBE_VAULT, { [RELAY_KEY]: key });
  }
  const found = await askRelay({ url: relay, identity: openIdentity(key), client });
  if (!found) return 'unreachable';
  return found[platform.official.platform] ? 'available' : 'off';
}
