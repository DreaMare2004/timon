/**
 * A messaging plugin, from the description of its platform: the transport Timon
 * listens through, and the routes its settings screen calls.
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import type { PluginContext, PluginTransportContext, PluginTransportSink } from '../../sdk/src/index.js';
import { chatTexts } from './chat-texts.js';
import { DriverError, type BotIdentity, type Driver, type DriverSession, type MessagingPlatform } from './driver.js';
import { messageOf, networkOf, parseConfig, RELAY_KEY, scrubber, Vault, type ConnectionConfig } from './keep.js';
import { Live } from './live.js';
import { eventOfRoute, officialDriver } from './official.js';
import { Prompts } from './prompts.js';
import { RelayClient, type RelayTiming } from './relay/client.js';
import { openIdentity } from './relay/identity.js';
import { mountRoutes } from './routes.js';

export type MessagingOptions = {
  /** For tests, which do not wait like a person does. */
  relayTiming?: Partial<RelayTiming>;
  paceMs?: number;
};

/** An open connection, as the settings screen needs it. */
export type OpenConnection = { live: Live; bot: string | undefined; known?: BotIdentity; client?: RelayClient };

const TRANSPORT = { name: 'chat', version: 1 } as const;
const FAREWELL_EVERY_MS = 3_600_000;
const FAREWELL = 'farewell/';

/** Everything the parts of one plugin share. */
export type Messaging = {
  readonly ctx: PluginContext;
  readonly platform: MessagingPlatform;
  readonly options: MessagingOptions;
  readonly vault: Vault;
  readonly open: Map<string, OpenConnection>;
  /** Bots a listener reads, until it has closed: one that is closing still takes messages. */
  readonly reading: Set<string>;
  /** Qualified id, for `ctx.connections.create`. */
  readonly transport: string;
  /** How this machine introduces itself to the relay. */
  readonly client: string;
  /** Has the relay delete what it holds for a removed connection, now or as soon as it answers. */
  farewell(config: ConnectionConfig): Promise<void>;
};

export function installMessaging(ctx: PluginContext, platform: MessagingPlatform, options: MessagingOptions = {}): Messaging {
  const vault = new Vault(ctx.storage.secrets);
  const open = new Map<string, OpenConnection>();
  /** By connection: a question outlives the listener that carried it. */
  const prompts = new Map<string, Prompts>();
  const shared = { ctx, platform, options, vault, open, reading: new Set<string>(), transport: `${ctx.id}:${TRANSPORT.name}@${TRANSPORT.version}`, client: `timon/${ctx.version}` };
  const messaging: Messaging = { ...shared, farewell: platform.official ? farewells(shared) : async () => undefined };

  const promptsOf = (id: string): Prompts => {
    const known = prompts.get(id) ?? new Prompts(ctx.storage.kv, id);
    prompts.set(id, known);
    return known;
  };
  const liveOf = (context: PluginTransportContext): Live => {
    const connection = open.get(context.connection.id);
    if (!connection) throw new Error('The connection is not open yet');
    return connection.live;
  };

  ctx.transports.register({
    ...TRANSPORT,
    configSchema: { parse: (value) => JSON.parse(JSON.stringify(parseConfig(platform, value))) },
    listen: (context, sink) => listen(messaging, context, sink, promptsOf(context.connection.id)),
    sendsAttachments: true,
    ...(platform.cards ? { cards: platform.cards } : {}),
    send: (context, reply) => liveOf(context).send(reply, context.signal),
    onAccepted: (context, target) => liveOf(context).accepted(target.replyContext),
    onProgress: (context, progress) => liveOf(context).progress(progress),
    onFinished: (context, result) => liveOf(context).finished(result.replyContext, result.status),
    onQuestion: (context, prompt) => liveOf(context).ask(prompt),
    places: (context, { cursor }) => liveOf(context).places(cursor),
    post: (context, post) => liveOf(context).post(post),
  });
  mountRoutes(messaging);
  return messaging;
}

async function listen(messaging: Messaging, context: PluginTransportContext, sink: PluginTransportSink, prompts: Prompts): Promise<() => Promise<void>> {
  const { ctx, platform, open, reading, options } = messaging;
  const { connection } = context;
  // Timon runs this as the connection's owner. What a socket brings later runs as nobody, unless it is brought back here.
  const asOwner = AsyncLocalStorage.snapshot();
  const config = parseConfig(platform, connection.config);
  const bot = config.bot?.id;
  const secrets = await messaging.vault.read(config.vault, config.mode === 'official' ? [RELAY_KEY] : platform.own?.secrets ?? []);
  // Timon opens its listeners together: nothing may wait between this look and the reservation.
  if (bot !== undefined && reading.has(bot)) throw new Error('Another connection already uses this bot');
  if (bot !== undefined) reading.add(bot);
  const release = (): void => { if (bot !== undefined) reading.delete(bot); };
  const scrub = scrubber(Object.values(secrets));
  const closing = new AbortController();
  const tell = (state: 'connecting' | 'online' | 'error', reason?: string): void => {
    // Too late to matter: Timon has already stopped this listener.
    try { sink.status(state, reason === undefined ? undefined : scrub(reason)); } catch { /* closed */ }
  };
  const live = new Live({
    sink, prompts, log: ctx.log, text: chatTexts(config.language), signal: closing.signal,
    access: () => asOwner(() => ctx.connections.access(connection.id)),
    ...(options.paceMs === undefined ? {} : { paceMs: options.paceMs }),
  });
  const entry: OpenConnection = { live, bot };
  open.set(connection.id, entry);
  const session: DriverSession = {
    signal: closing.signal, config: config.own, secrets, fetch: networkOf(ctx), log: ctx.log,
    online: () => tell('online'),
    known: (identity) => { if (identity.id === bot) entry.known = identity; },
    connecting: (reason) => tell('connecting', reason),
    failed: (error) => tell('error', messageOf(error)),
    receive: (event) => asOwner(() => live.receive(event)),
  };
  tell('connecting');
  let driver: Driver;
  try {
    driver = config.mode === 'official' ? openOfficial(messaging, connection.id, config, secrets[RELAY_KEY] ?? '', session, sink, entry) : await platform.own!.open(session);
    await live.attach(driver);
  } catch (error) {
    closing.abort();
    if (open.get(connection.id) === entry) open.delete(connection.id);
    release();
    throw new Error(scrub(messageOf(error)));
  }
  return async () => {
    closing.abort();
    if (open.get(connection.id) === entry) open.delete(connection.id);
    try { await driver.close(); } finally { release(); }
  };
}

function openOfficial(messaging: Messaging, id: string, config: ConnectionConfig, key: string, session: DriverSession, sink: PluginTransportSink, entry: OpenConnection): Driver {
  const official = messaging.platform.official!;
  const client = new RelayClient({
    url: config.relay!, identity: openIdentity(key), client: messaging.client, ...(messaging.options.relayTiming ? { timing: messaging.options.relayTiming } : {}),
    async onEvent(route, event) {
      if (route.platform !== official.platform || !client.offers(official.platform)) return;
      if (official.accept && !await official.accept(id, route, event)) return;
      await session.receive(eventOfRoute(route, event, official));
    },
    async beforeCall(route, op, messageKey) {
      if (route.platform !== official.platform || !client.offers(official.platform)) throw new DriverError('platform_off', 'The Timon app is switched off for this platform');
      await official.beforeCall?.(id, route, op, messageKey);
    },
    onRouteRemoved: (route) => { void official.forget?.(id, route.id).catch(() => messaging.ctx.log.warn('Could not clear the chat state')); },
    onOnline: () => { if (client.offers(official.platform)) session.online(); else session.connecting('The Timon app is switched off for this platform'); },
    onOffline: (reason) => session.connecting(reason),
    onRouteAdded: (route) => {
      if (route.platform !== official.platform || !client.offers(official.platform)) return;
      const owner = official.ownerOf(route);
      // Counts only while a person waits for it in Timon; otherwise this chat asks like any other.
      if (owner) sink.claimOwner({ ...owner, ...(owner.name ?? route.label ? { name: owner.name ?? route.label } : {}) }).catch(() => undefined);
    },
  });
  entry.client = client;
  client.start();
  return officialDriver(client, official);
}

// --- Leaving the relay --------------------------------------------------------

/**
 * A chat linked at the relay answers no other Timon until its host lets it go:
 * a connection removed while the relay is away must still do it later. What is
 * left to tell is on disk, tried at once, at every start and every hour. The
 * key goes once it is told.
 */
function farewells({ ctx, vault, options, client: introduction }: Omit<Messaging, 'farewell'>): Messaging['farewell'] {
  const stop = new AbortController();
  const round = async (): Promise<void> => {
    for (const { key, value } of await ctx.storage.kv.list(FAREWELL)) {
      if (stop.signal.aborted) return;
      const name = key.slice(FAREWELL.length);
      const { relay } = value as { relay: string };
      const secrets = await vault.read(name, [RELAY_KEY]).catch(() => null);
      if (secrets) {
        const client = new RelayClient({ url: relay, identity: openIdentity(secrets[RELAY_KEY]!), client: introduction, onEvent: async () => undefined, ...(options.relayTiming ? { timing: options.relayTiming } : {}) });
        client.start();
        try { await client.forget(); } catch { await client.close(); continue; }
        await vault.erase(name, [RELAY_KEY]);
      }
      await ctx.storage.kv.del(key);
    }
  };
  let running = Promise.resolve();
  const start = (): void => { running = running.then(round).catch(() => { ctx.log.warn('the relay could not be told about a removed connection yet'); }); };
  ctx.effect(() => {
    const timer = setInterval(start, FAREWELL_EVERY_MS);
    timer.unref();
    start();
    return async () => { stop.abort(); clearInterval(timer); await running; };
  });
  return async ({ vault: name, relay }) => {
    await ctx.storage.kv.set(`${FAREWELL}${name}`, { relay });
    start();
  };
}
