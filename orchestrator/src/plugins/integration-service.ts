import { randomUUID } from 'node:crypto';
import { isValidAgentName, normalizeAgentName } from '../agent-name.js';
import { runPluginRequest } from './als.js';
import { integrationRegistries, integrationRequestIdentity } from './integration-host.js';
import {
  decideConversationTurn, MAX_IDLE_MINUTES, normalizeInbound, normalizePlace, normalizeSender,
  type NormalizedInbound, type StoredAttachment, type StoredMessage,
} from './integration-inbound.js';
import { IntegrationListeners, type ListenerControls, type ListenerTiming, type TransportLease, type WantedListener } from './integration-listening.js';
import { callIntegration, integrationJson, parseIntegrationValue, PluginIntegrationError } from './integration-primitives.js';
import { IntegrationPrompts, MAX_ANSWER, type AnswerValue, type PromptCard } from './integration-prompts.js';
import { IntegrationQueueError, IntegrationStore, type IntegrationReceipt, type SentCard } from './integration-store.js';
import { FILE_NOTICE, readReplyFile, replyFiles, replyNotice, replyOver, turnResult, turnSoFar, type MissionReplySource, type ReplyFiles } from './integration-replies.js';
import { cardFits, cardNotice, newCardId, normalizeCardAction, type NormalizedCardAction } from './integration-cards.js';
import { receiptListOptions, receiptView } from './integration-receipt-view.js';
import { redactDeep } from '../secrets/redact.js';
import { viewerAllows } from '../users/surfaces.js';
import type {
  PluginConnectionAccess, PluginConnectionInput, PluginConnectionPatch, PluginConnectionPlace, PluginConnectionStatus,
  PluginInboundMessage, PluginInboundResult, PluginIntegrationDisposer, PluginJsonObject, PluginJsonValue, PluginMessagePlace,
  PluginMessageSender, PluginConnectionReceipts, PluginMessagingConnection, PluginPromptChoice, PluginPromptOutcome,
  PluginReplyTarget, PluginSinkErrorCode, PluginTransportContext, PluginTransportDefinition, PluginTransportPlaces,
  PluginTransportPrompt, PluginTransportRequest, PluginTransportSink, PluginCardResult,
} from './integration-types.js';

/** What the host hands an agent for one message. */
export type InboundTurn = { message: StoredMessage; attachments: readonly StoredAttachment[]; fromOwner: boolean };
export type IntegrationHost = {
  assert(pluginId: string, permission: string): void;
  secret(pluginId: string, name: string): string | undefined | Promise<string | undefined>;
  spawn(connection: PluginMessagingConnection, receipt: IntegrationReceipt, signal: AbortSignal, turn: InboundTurn): Promise<string>;
  /**
   * The next turn of a followed conversation. `busy`: the mission is on another
   * turn, ask again later. `gone`: no such mission of this connection any more.
   * Called again for a receipt already sent, it answers `sent` and sends nothing.
   */
  send?(connection: PluginMessagingConnection, receipt: IntegrationReceipt, missionId: string, signal: AbortSignal, turn: InboundTurn): Promise<'sent' | 'busy' | 'gone'>;
  /** `receiptId`: only the events of the turn this receipt opened, when the mission holds several. */
  mission(id: string, ownerUserId: string, receiptId: string): Promise<MissionReplySource | undefined>;
  /** An HTML card the agent showed in this mission, as it is stored. */
  card?(missionId: string, documentId: string): { html: string; expectsReply: boolean; height: number | null } | undefined;
  /** Cuts the turn under way, not the conversation. */
  interrupt?(missionId: string): void;
  /** Both answer false when the card is no longer waiting, or takes no such answer. */
  answerQuestion?(connection: PluginMessagingConnection, cardId: string, answers: Record<string, AnswerValue>): boolean;
  decidePermission?(connection: PluginMessagingConnection, cardId: string, allow: boolean): boolean;
  /** Someone new asks to talk to the agent. */
  accessRequested?(connection: PluginMessagingConnection, sender: PluginMessageSender): void;
  /** A receipt ran out of retries. Optional: a store without a host still keeps it. */
  gaveUp?(connection: PluginMessagingConnection, receipt: IntegrationReceipt): void;
};

/** What a sink throws. `code` is the contract, the message is for the plugin's log. */
export class PluginSinkError extends Error {
  constructor(readonly code: PluginSinkErrorCode, message: string) { super(message); this.name = 'PluginSinkError'; }
}
function sinkError(error: unknown): PluginSinkError {
  if (error instanceof PluginSinkError) return error;
  if (error instanceof PluginIntegrationError && error.code === 'invalid') return new PluginSinkError('invalid', error.message);
  if (!(error instanceof IntegrationQueueError)) return new PluginSinkError('unavailable', 'Timon could not take the message');
  const code = error.status === 429 ? 'rate_limited' : error.status === 409 || error.status === 404 ? 'closed' : error.status < 500 ? 'invalid' : 'unavailable';
  return new PluginSinkError(code, error.message);
}

const HOOK_TIMEOUT_MS = 10_000;
/** 18 MiB over a slow home line. A transport that asks for more gets it. */
const FILE_TIMEOUT_MS = 120_000;
const MAX_PROGRESS_TEXT = 4_000;
const MAX_POST_TEXT = 16_000;
const POSTS_PER_MINUTE = 20;
/** Strangers' messages leave no receipt, so the receipts' own budget does not count them. */
const REFUSED_PER_MINUTE = 60;
const MAX_EARLY_CARDS = 100;
export const NEW_CONVERSATION_NOTICE = 'New conversation started. Your next message opens a fresh mission.';
const STOPPED_NOTICE = 'Stopped.';

function jsonObject(value: unknown): PluginJsonObject {
  const parsed = integrationJson(value);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new IntegrationQueueError(400, 'Expected a JSON object');
  return parsed;
}
function agentName(value: unknown): string {
  const name = typeof value === 'string' ? normalizeAgentName(value) : '';
  // Plugins never act as the daemon's own `_main` or `_eph-…` agents.
  if (!isValidAgentName(name) || name.startsWith('_')) throw new IntegrationQueueError(400, 'Invalid connection agent');
  return name;
}
function secretReferences(value: unknown): Record<string, string> {
  const parsed = jsonObject(value);
  if (Object.keys(parsed).length > 32 || Object.entries(parsed).some(([key, value]) => !/^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(key)
    || typeof value !== 'string' || !value.trim() || value.length > 128)) throw new IntegrationQueueError(400, 'Invalid secret references');
  return parsed as Record<string, string>;
}
function idleMinutes(value: unknown): { idleMinutes?: number } {
  if (value === undefined) return {};
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > MAX_IDLE_MINUTES) {
    throw new IntegrationQueueError(400, `idleMinutes must be a whole number from 0 to ${MAX_IDLE_MINUTES}`);
  }
  return { idleMinutes: value };
}
function noSecretValues(value: PluginJsonValue, secrets: Set<string>): void {
  if (typeof value === 'string' && [...secrets].some((secret) => secret && value.includes(secret))) {
    throw new IntegrationQueueError(400, 'Transport returned a credential in persistable data');
  }
  if (value && typeof value === 'object') for (const [key, child] of Object.entries(value)) {
    noSecretValues(key, secrets); noSecretValues(child, secrets);
  }
}
const masked = (text: string): string => String(redactDeep(text));
/**
 * The reason a receipt shows its owner. Plugin code wrote the message, so one
 * that echoes a credential read during the call is dropped rather than patched:
 * an encoded or truncated copy of the value would survive a replacement.
 */
function failureText(error: unknown, secrets: ReadonlySet<string>): string {
  const message = error instanceof Error ? error.message : '';
  if (!message.trim()) return 'Unknown failure';
  if ([...secrets].some((secret) => secret && message.includes(secret))) return 'Failure message withheld: it contained a credential';
  return masked(message).slice(0, 500);
}
const messageOf = (row: IntegrationReceipt): StoredMessage => JSON.parse(row.message) as StoredMessage;
const targetOf = (row: IntegrationReceipt): PluginReplyTarget =>
  ({ replyContext: integrationJson(messageOf(row).replyContext), conversationKey: row.conversation_key });

/** So many calls a minute for one connection. In memory: a restart forgives. */
class MinuteBudget {
  readonly #used = new Map<string, { at: number; count: number }>();
  constructor(private readonly limit: number) {}
  spend(id: string, now = Date.now()): void {
    for (const [key, entry] of this.#used) if (now - entry.at >= 60_000) this.#used.delete(key);
    const entry = this.#used.get(id) ?? { at: now, count: 0 };
    if (entry.count >= this.limit) throw new IntegrationQueueError(429, 'Connection rate limited');
    entry.count++;
    this.#used.set(id, entry);
  }
}

/**
 * Runtime shared by public ingress, the listeners, the durable worker and the
 * facades. Its identities stay `unattended` (the default): transport callbacks
 * serve inbound traffic, and a connection's owner is passed by plugin code that
 * may be a job, so no human vouches for what they run.
 */
export class IntegrationService {
  readonly #controller = new AbortController();
  readonly #operations = new Map<AbortController, string>();
  readonly #hooks = new Map<string, Promise<void>>();
  readonly #earlyCards = new Map<string, PromptCard>();
  readonly #refused = new MinuteBudget(REFUSED_PER_MINUTE);
  readonly #posts = new MinuteBudget(POSTS_PER_MINUTE);
  readonly #prompts = new IntegrationPrompts(masked);
  readonly listeners: IntegrationListeners;
  #receiving = 0;
  constructor(readonly store: IntegrationStore, readonly host: IntegrationHost, timing: Partial<ListenerTiming> = {}) {
    this.listeners = new IntegrationListeners({
      wanted: () => this.wantedListeners(),
      open: (target, signal, secrets, controls) => this.openListener(target, signal, secrets, controls),
      reason: failureText,
    }, timing);
  }

  get(pluginId: string, ownerUserId: string, id: string): PluginMessagingConnection | undefined {
    integrationRequestIdentity(pluginId, ownerUserId);
    const connection = this.store.getConnection(id);
    return connection?.pluginId === pluginId && connection.identity.ownerUserId === ownerUserId ? connection : undefined;
  }
  list(pluginId: string, ownerUserId: string): PluginMessagingConnection[] {
    integrationRequestIdentity(pluginId, ownerUserId);
    return this.store.listConnections(pluginId, ownerUserId);
  }
  /**
   * The follow-up of one connection, read by its plugin. Ownership is checked
   * before anything is counted, so another account's connection and a missing
   * one answer alike.
   */
  receipts(pluginId: string, ownerUserId: string, id: string, options: unknown): PluginConnectionReceipts {
    const parsed = receiptListOptions.safeParse(options ?? {});
    if (options === null || !parsed.success) throw new IntegrationQueueError(400, 'Invalid receipt options');
    const connection = this.readable(pluginId, ownerUserId, id);
    return {
      counts: this.store.receiptCounts(connection.id),
      receipts: this.store.listTroubled(connection.id, parsed.data.status ?? null, parsed.data.limit).map(receiptView),
    };
  }
  status(pluginId: string, ownerUserId: string, id: string): PluginConnectionStatus {
    return this.listeners.status(this.readable(pluginId, ownerUserId, id).id);
  }
  access(pluginId: string, ownerUserId: string, id: string): PluginConnectionAccess {
    return this.store.access.read(this.readable(pluginId, ownerUserId, id).id);
  }
  private readable(pluginId: string, ownerUserId: string, id: string): PluginMessagingConnection {
    const connection = typeof id === 'string' ? this.get(pluginId, ownerUserId, id) : undefined;
    if (!connection) throw new IntegrationQueueError(404, 'Connection not found');
    // A request may retain its viewer after the account's permissions change.
    if (ownerUserId !== `plugin:${pluginId}` && !viewerAllows(integrationRequestIdentity(pluginId, ownerUserId).viewer, 'connections:read')) {
      throw new IntegrationQueueError(403, 'Owner lacks connections:read');
    }
    return connection;
  }
  async create(pluginId: string, ownerUserId: string, input: PluginConnectionInput): Promise<PluginMessagingConnection> {
    const value = jsonObject(input);
    if (Object.keys(value).some((key) => !['transport', 'agent', 'config', 'secretRefs', 'idleMinutes'].includes(key))) throw new IntegrationQueueError(400, 'Unknown connection field');
    const lease = typeof value.transport === 'string' && integrationRegistries.transports.get(value.transport);
    if (!lease || lease.pluginId !== pluginId) throw new IntegrationQueueError(400, 'Transport belongs to another plugin or is unavailable');
    this.host.assert(pluginId, 'transports:register');
    const identity = integrationRequestIdentity(pluginId, ownerUserId);
    const config = await lease.invoke((definition) => runPluginRequest(identity, () => jsonObject(parseIntegrationValue(definition.configSchema, value.config ?? {}))));
    this.#controller.signal.throwIfAborted(); lease.signal.throwIfAborted();
    const connection: PluginMessagingConnection = {
      id: randomUUID(), pluginId, identity: { ownerUserId }, transport: lease.id, agent: agentName(value.agent),
      config, secretRefs: secretReferences(value.secretRefs ?? {}), enabled: true, revision: 1, ...idleMinutes(value.idleMinutes),
    };
    integrationRequestIdentity(pluginId, ownerUserId);
    this.host.assert(pluginId, 'transports:register');
    this.capability(connection, 'connections:write');
    this.store.createConnection(connection);
    this.listeners.changed();
    return connection;
  }
  async update(pluginId: string, ownerUserId: string, id: string, patch: PluginConnectionPatch): Promise<PluginMessagingConnection> {
    this.host.assert(pluginId, 'transports:register');
    const old = this.get(pluginId, ownerUserId, id);
    if (!old) throw new IntegrationQueueError(404, 'Connection not found');
    const value = jsonObject(patch);
    if (Object.keys(value).some((key) => !['agent', 'config', 'secretRefs', 'enabled', 'idleMinutes'].includes(key))) throw new IntegrationQueueError(400, 'Connection identity and transport are immutable');
    if (value.enabled !== undefined && typeof value.enabled !== 'boolean') throw new IntegrationQueueError(400, 'Invalid enabled flag');
    let config = old.config;
    if (value.config !== undefined) {
      const lease = integrationRegistries.transports.get(old.transport);
      if (!lease) throw new IntegrationQueueError(503, 'Transport unavailable');
      config = await lease.invoke((definition) => runPluginRequest(integrationRequestIdentity(pluginId, ownerUserId), () => jsonObject(parseIntegrationValue(definition.configSchema, value.config))));
      lease.signal.throwIfAborted();
    }
    this.#controller.signal.throwIfAborted();
    const next: PluginMessagingConnection = {
      ...old, config, revision: old.revision + 1,
      agent: value.agent === undefined ? old.agent : agentName(value.agent),
      secretRefs: value.secretRefs === undefined ? old.secretRefs : secretReferences(value.secretRefs),
      enabled: value.enabled === undefined ? old.enabled : value.enabled,
      ...idleMinutes(value.idleMinutes),
    };
    integrationRequestIdentity(pluginId, ownerUserId);
    this.host.assert(pluginId, 'transports:register');
    this.capability(next, 'connections:write');
    this.store.updateConnection(next, old.revision);
    if (!next.enabled) this.abortOperations(id, 'Connection disabled');
    this.listeners.changed();
    return next;
  }
  remove(pluginId: string, ownerUserId: string, id: string): void {
    const connection = typeof id === 'string' ? this.get(pluginId, ownerUserId, id) : undefined;
    if (!connection) throw new IntegrationQueueError(404, 'Connection not found');
    this.capability(connection, 'connections:write');
    this.store.removeConnection(id);
    this.abortOperations(id, 'Connection removed');
    this.listeners.changed();
  }
  private abortOperations(connectionId: string, reason: string): void {
    for (const [controller, id] of this.#operations) if (id === connectionId) controller.abort(new Error(reason));
  }

  private live(connection: PluginMessagingConnection): void {
    this.#controller.signal.throwIfAborted();
    const current = this.store.getConnection(connection.id);
    if (!current?.enabled || current.pluginId !== connection.pluginId || current.transport !== connection.transport
      || current.identity.ownerUserId !== connection.identity.ownerUserId) throw new IntegrationQueueError(503, 'Connection unavailable');
    integrationRequestIdentity(connection.pluginId, connection.identity.ownerUserId);
    this.host.assert(connection.pluginId, 'transports:register');
  }
  private capability(connection: PluginMessagingConnection, permission: string): void {
    this.host.assert(connection.pluginId, permission);
    const identity = integrationRequestIdentity(connection.pluginId, connection.identity.ownerUserId);
    if (connection.identity.ownerUserId !== `plugin:${connection.pluginId}` && !viewerAllows(identity.viewer, permission)) {
      throw new IntegrationQueueError(403, 'Connection owner lacks the required capability');
    }
  }
  private can(connection: PluginMessagingConnection, permission: string): boolean {
    try { this.capability(connection, permission); return true; } catch { return false; }
  }

  /** What plugin code gets to work for one connection. Dead as soon as one of `signals` aborts. */
  private contextFor(connection: PluginMessagingConnection, signal: AbortSignal, signals: readonly AbortSignal[], secrets: Set<string>): PluginTransportContext {
    const check = () => { for (const one of [signal, ...signals]) one.throwIfAborted(); this.live(connection); };
    return {
      signal, identity: Object.freeze({ ...connection.identity }), connection: jsonObject(connection) as unknown as PluginMessagingConnection,
      secret: async (alias) => {
        check();
        if (!Object.hasOwn(connection.secretRefs, alias)) return undefined;
        this.capability(connection, 'secrets:read');
        const secret = await this.host.secret(connection.pluginId, connection.secretRefs[alias]!);
        check(); this.capability(connection, 'secrets:read');
        if (secret !== undefined) secrets.add(secret);
        return secret;
      },
    };
  }

  private async run<T>(connection: PluginMessagingConnection,
    work: (definition: Readonly<PluginTransportDefinition>, context: PluginTransportContext, protect: (value: PluginJsonValue) => void) => Promise<T> | T,
    options: { timeoutMs?: number; signal?: AbortSignal; secrets?: Set<string> } = {},
  ): Promise<T> {
    this.live(connection);
    const lease = integrationRegistries.transports.get(connection.transport);
    if (!lease) throw new IntegrationQueueError(503, 'Transport unavailable');
    const controller = new AbortController();
    this.#operations.set(controller, connection.id);
    try {
      const result = await callIntegration((signal) => runPluginRequest(integrationRequestIdentity(connection.pluginId, connection.identity.ownerUserId), async () => {
        const secrets = options.secrets ?? new Set<string>();
        return work(lease.definition, this.contextFor(connection, signal, [controller.signal], secrets), (value) => noSecretValues(value, secrets));
      }), {
        timeoutMs: options.timeoutMs ?? lease.definition.timeoutMs,
        signals: [this.#controller.signal, controller.signal, lease.signal, ...(options.signal ? [options.signal] : [])],
      });
      lease.signal.throwIfAborted(); controller.signal.throwIfAborted(); this.live(connection);
      return result;
    } finally {
      this.#operations.delete(controller);
      controller.abort(new Error('Integration operation finished'));
    }
  }

  async receive(id: string, request: PluginTransportRequest, signal?: AbortSignal): Promise<IntegrationReceipt | null> {
    const connection = this.store.getConnection(id);
    if (!connection?.enabled) throw new IntegrationQueueError(404, 'Connection not found');
    if (!(request.body instanceof Uint8Array) || request.body.byteLength > 256 * 1024) throw new IntegrationQueueError(413, 'Payload too large');
    if (this.#receiving >= 8) throw new IntegrationQueueError(503, 'Inbound capacity reached');
    this.#receiving++;
    try {
      const inbound = await this.run(connection, async (definition, context, protect) => {
        // A transport that only listens has no door here.
        if (!definition.receive) throw new IntegrationQueueError(404, 'Connection not found');
        let received: PluginInboundMessage | null;
        try { received = await definition.receive(context, { body: new Uint8Array(request.body), headers: { ...request.headers } }); }
        catch { context.signal.throwIfAborted(); throw new IntegrationQueueError(401, 'Transport authentication failed'); }
        return received === null ? null : { ...this.normalize(received, protect), access: definition.access! };
      }, { signal });
      if (!inbound) return null;
      const result = this.accept(connection, inbound, inbound.access);
      return 'receiptId' in result ? this.store.getReceipt(result.receiptId) ?? null : null;
    } finally { this.#receiving--; }
  }
  private normalize(received: unknown, protect: (value: PluginJsonValue) => void): NormalizedInbound {
    const inbound = normalizeInbound(received);
    protect(inbound.message as unknown as PluginJsonValue);
    for (const file of inbound.attachments) protect(file.name);
    return inbound;
  }

  /** The one way in, for the HTTP route and the sinks alike: who may write, then what becomes of the message. */
  private accept(connection: PluginMessagingConnection, inbound: NormalizedInbound, access: 'host' | 'transport'): PluginInboundResult {
    const { message, attachments } = inbound;
    const { sender, place } = message;
    if (access === 'host' && (!sender || !place)) throw new IntegrationQueueError(400, 'A message needs its sender and its place');
    const known = this.store.findReceipt(connection.id, message.externalId);
    if (known) return { status: 'duplicate', receiptId: known.id };
    if (this.store.claimOwner(connection, message)) return { status: 'claimed' };
    if (access === 'host') {
      const verdict = this.store.access.check(connection.id, sender!, place!);
      if (!verdict.allowed) {
        this.#refused.spend(connection.id);
        if (verdict.asked) {
          try { this.host.accessRequested?.(connection, sender!); }
          catch { console.error('[integrations] could not report an access request'); }
        }
        return { status: 'refused', notify: verdict.notify };
      }
    }
    const question = this.questionAnsweredBy(connection, inbound);
    const { receipt, fresh } = this.store.acceptInbound(connection, message, { attachments });
    if (!fresh) return { status: 'duplicate', receiptId: receipt.id };
    // Stored as a turn first: when the question took no answer (expired, or answered in Timon meanwhile), it stays one.
    if (question && this.tookAnswer(connection, question.promptId, message.text)) this.store.settleAnswer(receipt.id, question.missionId);
    else this.hook(connection, receipt, 'onAccepted', (definition, context) => definition.onAccepted?.(context, targetOf(receipt)));
    return { status: 'accepted', receiptId: receipt.id };
  }
  /** Never throws: the message is stored by now, and the platform must hear so. */
  private tookAnswer(connection: PluginMessagingConnection, promptId: string, text: string): boolean {
    try { return this.answerPrompt(connection, promptId, { text }) === 'accepted'; }
    catch { console.error('[integrations] a question took no answer; its message goes to the agent'); return false; }
  }

  /**
   * A tap on a card. It becomes a turn of its own and nothing else: it is never
   * a claim code, a command, or the answer to a question or a permission.
   */
  private tap(connection: PluginMessagingConnection, input: unknown, access: 'host' | 'transport', secrets: ReadonlySet<string>): PluginCardResult {
    const action = normalizeCardAction(input);
    noSecretValues(action as unknown as PluginJsonValue, new Set(secrets));
    if (access === 'host' && !action.place) throw new IntegrationQueueError(400, 'A card action needs its place');
    const known = this.store.findReceipt(connection.id, action.externalId);
    if (known) return { status: 'duplicate', receiptId: known.id };
    const card = this.store.card(connection.id, action.cardId);
    // Sent by this connection, in the place the tap comes from, for the agent that still answers it.
    if (!card || card.agent !== connection.agent || (card.place && card.place.id !== action.place?.id)) return { status: 'gone' };
    if (!this.mayTap(connection, card, action, access)) {
      this.#refused.spend(connection.id);
      return { status: 'forbidden' };
    }
    const place = action.place ?? card.place;
    const { receipt, fresh } = this.store.acceptInbound(connection, {
      externalId: action.externalId, text: action.data, replyContext: card.replyContext, sender: action.sender,
      ...(card.conversationKey === null ? {} : { conversationKey: card.conversationKey }),
      ...(place ? { place } : {}),
      tap: { cardId: card.id, title: card.title, missionId: card.missionId },
    });
    if (!fresh) return { status: 'duplicate', receiptId: receipt.id };
    this.hook(connection, receipt, 'onAccepted', (definition, context) => definition.onAccepted?.(context, targetOf(receipt)));
    return { status: 'accepted', receiptId: receipt.id };
  }
  /** The owner, or the person whose message the card answered while they may still write there. */
  private mayTap(connection: PluginMessagingConnection, card: SentCard, { sender, place }: NormalizedCardAction, access: 'host' | 'transport'): boolean {
    if (this.store.access.isOwner(connection.id, sender.id)) return true;
    if (card.authorId === null || card.authorId !== sender.id) return false;
    return access === 'transport' || (place !== undefined && this.store.access.allows(connection.id, sender.id, place));
  }

  private wantedListeners(): WantedListener[] {
    const wanted: WantedListener[] = [];
    for (const lease of integrationRegistries.transports.list()) {
      if (!lease.definition.listen) continue;
      for (const connection of this.store.connectionsOf(null)) {
        if (connection.transport !== lease.id) continue;
        // An account that was disabled or lost the plugin stops listening too.
        try { this.live(connection); } catch { continue; }
        wanted.push({ connection, lease });
      }
    }
    return wanted;
  }
  private async openListener(target: WantedListener, signal: AbortSignal, secrets: Set<string>, controls: ListenerControls): Promise<PluginIntegrationDisposer | void> {
    const { connection, lease } = target;
    this.live(connection);
    return runPluginRequest(integrationRequestIdentity(connection.pluginId, connection.identity.ownerUserId), () =>
      lease.definition.listen!(this.contextFor(connection, signal, [lease.signal], secrets), this.sinkFor(connection, lease, secrets, controls)));
  }
  private sinkFor(connection: PluginMessagingConnection, lease: TransportLease, secrets: Set<string>, controls: ListenerControls): PluginTransportSink {
    const guarded = async <T>(work: () => T): Promise<T> => {
      if (controls.closed()) throw new PluginSinkError('closed', 'This listener was stopped');
      try { this.live(connection); return work(); }
      catch (error) { throw sinkError(error); }
    };
    return Object.freeze({
      message: (message) => guarded(() =>
        this.accept(connection, this.normalize(message, (value) => noSecretValues(value, secrets)), lease.definition.access!)),
      status: (state, reason) => {
        if (controls.closed()) throw new PluginSinkError('closed', 'This listener was stopped');
        if (state !== 'connecting' && state !== 'online' && state !== 'error') throw new PluginSinkError('invalid', 'Unknown listener state');
        controls.report(state, reason);
      },
      answer: (promptId, choice, senderId) => guarded(() => this.answer(connection, promptId, choice, senderId)),
      stop: (conversationKey, senderId) => guarded(() => this.stopTurn(connection, conversationKey, senderId)),
      cardAction: (action) => guarded(() => this.tap(connection, action, lease.definition.access!, secrets)),
      claimOwner: (sender) => guarded(() => this.store.access.claimByLink(connection.id, normalizeSender(sender))),
    } satisfies PluginTransportSink);
  }

  /** Best effort, in order for one receipt, and never waited for by the reply. */
  private hook(
    connection: PluginMessagingConnection, row: IntegrationReceipt, name: string,
    call: (definition: Readonly<PluginTransportDefinition>, context: PluginTransportContext) => void | Promise<void>,
    options: { skipWhenBusy?: true } = {},
  ): void {
    const previous = this.#hooks.get(row.id);
    if (previous && options.skipWhenBusy) return;
    const definition = integrationRegistries.transports.get(connection.transport)?.definition;
    if (!definition) return;
    const next = (previous ?? Promise.resolve())
      .then(() => this.run(connection, (current, context) => call(current, context), { timeoutMs: Math.min(HOOK_TIMEOUT_MS, definition.timeoutMs ?? HOOK_TIMEOUT_MS) }))
      .catch(() => { if (!this.#controller.signal.aborted) console.error(`[integrations] ${name} of receipt ${row.id} failed`); })
      .finally(() => { if (this.#hooks.get(row.id) === next) this.#hooks.delete(row.id); });
    this.#hooks.set(row.id, next);
  }
  /** Resolves once the hooks started so far have settled. */
  async hooksSettled(): Promise<void> { while (this.#hooks.size) await Promise.all(this.#hooks.values()); }

  private turnFor(row: IntegrationReceipt, message: StoredMessage): InboundTurn {
    return { message, attachments: this.store.attachments(row.id), fromOwner: this.store.access.isOwner(row.connection_id, message.sender?.id) };
  }
  async processInbox(now = Date.now()): Promise<boolean> {
    const row = this.store.claim('inbox', now);
    if (!row) return false;
    const connection = JSON.parse(row.connection) as PluginMessagingConnection;
    const secrets = new Set<string>();
    try {
      this.capability(connection, 'missions:spawn');
      const turn = this.turnFor(row, messageOf(row));
      let missionId: string | undefined;
      let followed: string | undefined;
      if (turn.message.tap) {
        // Back to the mission that showed the card, however long ago: its data is no command.
        followed = turn.message.tap.missionId;
      } else if (row.conversation_key !== null) {
        const decision = decideConversationTurn({
          text: turn.message.text, hasFiles: turn.attachments.length > 0, agent: connection.agent, at: row.created_at,
          conversation: this.store.conversation(connection.id, row.conversation_key), idleMinutes: connection.idleMinutes,
        });
        if (decision.kind === 'reset') { this.store.resetConversation(row, NEW_CONVERSATION_NOTICE); return true; }
        if (decision.kind === 'new') turn.message = { ...turn.message, text: decision.text };
        else followed = decision.missionId;
      }
      if (followed !== undefined && this.host.send) {
        const outcome = await this.run(connection, (_definition, context) => this.host.send!(connection, row, followed, context.signal, turn), { timeoutMs: 60_000, secrets });
        if (outcome === 'busy') { this.store.defer(row, false); return true; }
        if (outcome === 'sent') missionId = followed;
      }
      missionId ??= await this.run(connection, (_definition, context) => this.host.spawn(connection, row, context.signal, turn), { timeoutMs: 60_000, secrets });
      if (typeof missionId !== 'string' || !missionId) throw new Error('Mission creation returned no id');
      this.capability(connection, 'missions:spawn');
      if (this.store.attachMission(row, missionId)) this.offerEarlyCards(missionId);
    } catch (error) { this.failed(connection, row, error, secrets); }
    return true;
  }
  async processReply(now = Date.now()): Promise<boolean> {
    const row = this.store.claim('reply', now);
    if (!row) return false;
    const connection = JSON.parse(row.connection) as PluginMessagingConnection;
    const secrets = new Set<string>();
    const transport = integrationRegistries.transports.get(connection.transport)?.definition;
    try {
      this.capability(connection, 'missions:read');
      let text = row.reply_text;
      let files = row.reply_files ? JSON.parse(row.reply_files) as ReplyFiles : null;
      if (text === null) {
        const mission = await this.run(connection, () => this.host.mission(row.mission_id!, connection.identity.ownerUserId, row.id), { timeoutMs: 30_000, secrets });
        // A followed conversation goes on without the mission somebody deleted; alone, a message keeps its retries.
        if (!mission && row.conversation_key === null) throw new Error('Mission unavailable');
        const result = turnResult(mission ?? { status: 'failed', events: [] });
        if (result === undefined) {
          this.progress(connection, row, mission!);
          this.store.defer(row, false);
          return true;
        }
        // Read again: someone may have asked to stop while the mission was read.
        const stopped = this.store.getReceipt(row.id)?.outcome === 'stopped';
        text = (stopped && result.empty ? STOPPED_NOTICE : masked(result.text)).slice(0, 64_000);
        files = replyFiles(mission?.events ?? [], { cards: !!transport?.cards });
        // Files and cards are the whole answer: no words stand for the ones the agent did not write.
        const wordless = files !== null && result.empty && result.status === 'done' && !stopped;
        const unsendable = !!files && !transport?.sendsAttachments && (files.pending.length > 0 || files.missed);
        if (files && unsendable && !files.cards && (wordless || text.length + FILE_NOTICE.length + 2 <= 64_000)) {
          text = wordless ? FILE_NOTICE : `${text}\n\n${FILE_NOTICE}`;
          files = null;
        } else if (files) {
          // With cards to send, the files' notice follows them.
          if (unsendable && files.cards) { files.pending = []; files.missed = true; }
          if (wordless) { text = ''; files.textDone = true; }
        }
        if (!this.store.saveReplyText(row, text, files, result.status)) return true;
      }
      this.capability(connection, 'missions:read');
      const target = targetOf(row);
      const key = `integration:${row.id}`;
      const uploading = !!files?.textDone && files.pending.length > 0;
      const showing = !!files?.textDone && !uploading && !!files.cards?.length;
      // A file or a card gets one attempt: it is not spent on a listener that is still coming back.
      if ((uploading || showing) && transport?.listen && this.listeners.status(connection.id).state !== 'online') {
        throw new Error(`A ${uploading ? 'file' : 'card'} waits for the connection to be online`);
      }
      const notice = files?.textDone && !uploading && !showing;
      const delivery = await this.run(connection, async (definition, context, protect) => {
        if (files && showing) return this.sendCard(connection, row, files, definition, context);
        if (files?.textDone && files.pending.length) {
          const file = files.pending.shift()!;
          const attachment = definition.sendsAttachments && await readReplyFile(row.mission_id!, file, files.remaining);
          if (attachment) {
            context.signal.throwIfAborted();
            this.capability(connection, 'missions:read');
            files.remaining -= attachment.size;
            if (!this.store.startFile(row, files)) return null;
            try {
              const sent = await definition.send(context, {
                text: '', replyContext: target.replyContext, idempotencyKey: `${key}:file:${file}`,
                checkpoint: null, attachments: [attachment],
              });
              if (sent.done !== true) files.missed = true;
            } catch {
              // The platform's error may quote the file or a credential.
              files.missed = true;
            }
          } else files.missed = true;
          return { done: replyOver(files), checkpoint: null };
        }
        const value = jsonObject(await definition.send(context, {
          text: notice ? replyNotice(files!) : text!, replyContext: target.replyContext, idempotencyKey: notice ? `${key}:notice` : key,
          checkpoint: integrationJson(JSON.parse(row.checkpoint)),
        }));
        if (typeof value.done !== 'boolean' || !Object.hasOwn(value, 'checkpoint')) throw new Error('Invalid delivery checkpoint');
        protect(value.checkpoint!);
        if (value.done && files && !notice) {
          files.textDone = true;
          return { done: false, checkpoint: null };
        }
        return { done: value.done, checkpoint: value.checkpoint! };
      }, { secrets, ...(uploading ? { timeoutMs: Math.max(FILE_TIMEOUT_MS, transport?.timeoutMs ?? 0) } : {}) });
      if (delivery && this.store.saveDelivery(row, delivery.checkpoint, delivery.done, files) && delivery.done) {
        this.finished(connection, row, this.store.getReceipt(row.id)?.outcome ?? 'done');
      }
    } catch (error) { this.failed(connection, row, error, secrets); }
    return true;
  }
  /**
   * One card of an answer, tried once. A card over the platform's limits, or one
   * it does not take, leaves its title in the note that ends the answer.
   */
  private async sendCard(
    connection: PluginMessagingConnection, row: IntegrationReceipt, files: ReplyFiles,
    definition: Readonly<PluginTransportDefinition>, context: PluginTransportContext,
  ): Promise<{ done: boolean; checkpoint: null }> {
    const { id: documentId, title: shown } = files.cards!.shift()!;
    const title = masked(shown);
    const notes = files.notes ??= [];
    const page = this.host.card?.(row.mission_id!, documentId);
    const html = page && masked(page.html);
    if (!page || html === undefined || !definition.cards) notes.push(cardNotice(title, 'gone'));
    else if (!cardFits(html, definition.cards)) notes.push(cardNotice(title, 'too_large'));
    else {
      const message = messageOf(row);
      const target = targetOf(row);
      const card: SentCard = {
        id: newCardId(), connectionId: connection.id, missionId: row.mission_id!, agent: connection.agent, title,
        conversationKey: row.conversation_key, replyContext: target.replyContext,
        authorId: message.sender?.id ?? null, place: message.place ?? null,
      };
      context.signal.throwIfAborted();
      this.capability(connection, 'missions:read');
      // A crash after the platform took the card must leave a note, never a second card.
      notes.push(cardNotice(title, 'unconfirmed'));
      if (!this.store.saveProgress(row, files)) return { done: false, checkpoint: null };
      this.store.putCard(card);
      let taken = false;
      try {
        const sent = await definition.send(context, {
          text: '', replyContext: target.replyContext, idempotencyKey: `integration:${row.id}:card:${documentId}`, checkpoint: null,
          card: { id: card.id, title, html, expectsReply: page.expectsReply, height: page.height },
        });
        taken = sent.done === true;
      } catch {
        // The platform's error may quote the page or a credential.
      }
      notes.pop();
      if (!taken) {
        this.store.forgetCard(connection.id, card.id);
        notes.push(cardNotice(title, 'refused'));
      }
    }
    return { done: replyOver(files), checkpoint: null };
  }

  private progress(connection: PluginMessagingConnection, row: IntegrationReceipt, mission: MissionReplySource): void {
    if (!integrationRegistries.transports.get(connection.transport)?.definition.onProgress) return;
    const written = turnSoFar(mission);
    const state = mission.waiting ? 'waiting' as const : 'working' as const;
    this.hook(connection, row, 'onProgress', (definition, context) => definition.onProgress?.(context, {
      ...targetOf(row), state, text: written === null ? null : masked(written).slice(0, MAX_PROGRESS_TEXT),
    }), { skipWhenBusy: true });
  }
  private finished(connection: PluginMessagingConnection, row: IntegrationReceipt, status: 'done' | 'failed' | 'stopped'): void {
    this.hook(connection, row, 'onFinished', (definition, context) => definition.onFinished?.(context, { ...targetOf(row), status }));
  }
  private failed(connection: PluginMessagingConnection, row: IntegrationReceipt, error: unknown, secrets: ReadonlySet<string>): void {
    const givenUp = this.store.defer(row, true, undefined, failureText(error, secrets));
    if (!givenUp) { console.error(`[integrations] receipt ${row.id} ${row.stage} failed; retry scheduled`); return; }
    console.error(`[integrations] receipt ${row.id} ${row.stage} failed ${row.attempts + 1} times; retries stopped until replayed`);
    try { this.host.gaveUp?.(connection, row); }
    catch { console.error('[integrations] could not report a failed receipt'); }
    this.finished(connection, row, 'failed');
  }

  /**
   * The agent asks something in a mission a connection opened. A question goes
   * to the conversation; a permission does only when the connection's owner
   * wrote the message being answered. Whatever is not carried waits in Timon.
   */
  offerCard(card: PromptCard): void {
    const row = this.store.turnOfMission(card.missionId);
    if (!row) {
      // The agent may ask before its mission is written on the receipt.
      if (this.#earlyCards.size < MAX_EARLY_CARDS) this.#earlyCards.set(card.id, card);
      return;
    }
    const connection = this.store.getConnection(row.connection_id);
    if (!connection?.enabled || !integrationRegistries.transports.get(connection.transport)?.definition.onQuestion) return;
    if (!this.can(connection, 'questions:answer')) return;
    const { sender, tap } = messageOf(row);
    const author = sender?.id;
    // A turn a tap opened asks for no permission here: the owner did not write what led to it.
    if (author === undefined || (card.kind === 'permission' && (tap !== undefined || !this.store.access.isOwner(connection.id, author)))) return;
    const prompt = this.#prompts.start(card, { connectionId: connection.id, ...targetOf(row) });
    if (prompt) this.carry(connection, row, prompt);
  }
  private carry(connection: PluginMessagingConnection, row: IntegrationReceipt, prompt: PluginTransportPrompt): void {
    this.hook(connection, row, 'onQuestion', (definition, context) => definition.onQuestion?.(context, prompt));
  }
  private offerEarlyCards(missionId: string): void {
    for (const card of [...this.#earlyCards.values()]) if (card.missionId === missionId) { this.#earlyCards.delete(card.id); this.offerCard(card); }
  }
  /** The card is settled: no prompt of it takes an answer any more. */
  closeCard(cardId: string): void { this.#earlyCards.delete(cardId); this.#prompts.close(cardId); }

  /** The author of the message being answered, or the owner. Only the owner for a permission. */
  private mayAnswer(connection: PluginMessagingConnection, prompt: PluginTransportPrompt, senderId: string): boolean {
    if (typeof senderId !== 'string' || !senderId || !this.can(connection, 'questions:answer')) return false;
    if (this.store.access.isOwner(connection.id, senderId)) return true;
    if (prompt.kind === 'permission') return false;
    const missionId = this.#prompts.missionOf(prompt.id);
    const row = missionId === undefined ? undefined : this.store.turnOfMission(missionId);
    return row !== undefined && messageOf(row).sender?.id === senderId;
  }
  private answer(connection: PluginMessagingConnection, promptId: string, choice: PluginPromptChoice, senderId: string): PluginPromptOutcome {
    const prompt = typeof promptId === 'string' ? this.#prompts.get(connection.id, promptId) : undefined;
    if (!prompt) return 'gone';
    if (!this.mayAnswer(connection, prompt, senderId)) return 'forbidden';
    return this.answerPrompt(connection, promptId, choice);
  }
  private answerPrompt(connection: PluginMessagingConnection, promptId: string, choice: PluginPromptChoice): PluginPromptOutcome {
    const missionId = this.#prompts.missionOf(promptId);
    const step = this.#prompts.answer(connection.id, promptId, choice);
    if (step.outcome !== 'accepted') return step.outcome;
    if ('next' in step) {
      const row = missionId === undefined ? undefined : this.store.turnOfMission(missionId);
      if (row) this.carry(connection, row, step.next);
      return 'accepted';
    }
    const settled = 'allow' in step.decision
      ? this.host.decidePermission?.(connection, step.card.id, step.decision.allow)
      : this.host.answerQuestion?.(connection, step.card.id, step.decision.answers);
    return settled ? 'accepted' : 'gone';
  }
  /** A plain message in a conversation where a question waits is its answer, from someone who may give it. */
  private questionAnsweredBy(connection: PluginMessagingConnection, { message, attachments }: NormalizedInbound): { promptId: string; missionId: string } | null {
    if (!message.conversationKey || !message.sender || attachments.length || message.text.length > MAX_ANSWER || message.text.trimStart().startsWith('/')) return null;
    const prompt = this.#prompts.question(connection.id, message.conversationKey);
    if (!prompt || !this.mayAnswer(connection, prompt, message.sender.id)) return null;
    const missionId = this.#prompts.missionOf(prompt.id);
    return missionId === undefined ? null : { promptId: prompt.id, missionId };
  }

  private stopTurn(connection: PluginMessagingConnection, conversationKey: string, senderId: string): boolean {
    if (typeof conversationKey !== 'string' || typeof senderId !== 'string' || !senderId) return false;
    const row = this.store.currentTurn(connection.id, conversationKey);
    if (!row?.mission_id || !this.host.interrupt) return false;
    if (messageOf(row).sender?.id !== senderId && !this.store.access.isOwner(connection.id, senderId)) return false;
    this.store.markStopped(row.id);
    this.host.interrupt(row.mission_id);
    this.store.wake(row.mission_id);
    return true;
  }

  /** The places the bot could write to, for the owner to choose from. */
  async availablePlaces(connection: PluginMessagingConnection, cursor?: string): Promise<PluginTransportPlaces> {
    return this.run(connection, async (definition, context, protect) => {
      if (!definition.places) return { places: [] };
      const value = jsonObject(await definition.places(context, cursor === undefined ? {} : { cursor }));
      if (!Array.isArray(value.places) || value.places.length > 1_000) throw new IntegrationQueueError(502, 'The transport returned no list of places');
      protect(value);
      const places: PluginMessagePlace[] = value.places.map(normalizePlace);
      return { places, ...(typeof value.cursor === 'string' && value.cursor && value.cursor.length <= 1_000 ? { cursor: value.cursor } : {}) };
    });
  }
  /** The places of a connection an agent may write to on its own. */
  postPlaces(connection: PluginMessagingConnection): PluginConnectionPlace[] {
    return this.store.access.places(connection.id).filter((place) => place.post);
  }
  async post(connection: PluginMessagingConnection, placeId: string, text: string): Promise<{ messageId?: string }> {
    // The same answer for a place that is closed and one that does not exist.
    if (!this.postPlaces(connection).some((place) => place.id === placeId)) throw new IntegrationQueueError(403, 'This place is not open to agents');
    const shown = masked(text);
    if (!shown.trim() || shown.length > MAX_POST_TEXT) throw new IntegrationQueueError(400, `A message has 1 to ${MAX_POST_TEXT} characters`);
    const lease = integrationRegistries.transports.get(connection.transport);
    if (lease && !lease.definition.post) throw new IntegrationQueueError(409, 'This service takes no message of an agent');
    this.#posts.spend(connection.id);
    const secrets = new Set<string>();
    try {
      return await this.run(connection, async (definition, context, protect) => {
        const value = jsonObject(await definition.post!(context, { placeId, text: shown, idempotencyKey: `post:${randomUUID()}` }));
        protect(value);
        return typeof value.messageId === 'string' ? { messageId: value.messageId.slice(0, 256) } : {};
      }, { secrets });
    } catch (error) {
      if (error instanceof IntegrationQueueError) throw error;
      throw new IntegrationQueueError(502, failureText(error, secrets));
    }
  }

  stop(): void { this.#controller.abort(new Error('Integration runtime stopped')); }
}

/** One daemon worker, with exclusive claims also protecting against a second worker. */
export function startIntegrationWorker(service: IntegrationService, intervalMs = 1000): () => Promise<void> {
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: Promise<void> = Promise.resolve();
  const tick = () => {
    pending = (async () => {
      for (let count = 0; count < 10 && !stopped; count++) {
        const worked = await Promise.all([service.processInbox(), service.processReply()]);
        if (!worked.some(Boolean)) break;
      }
    })().catch(() => { console.error('[integrations] worker failed; retry scheduled'); }).finally(() => {
      if (!stopped) timer = setTimeout(tick, intervalMs);
    });
  };
  const forget = integrationRegistries.transports.onChange(() => service.listeners.changed());
  service.listeners.start();
  tick();
  return async () => {
    stopped = true; if (timer) clearTimeout(timer);
    forget();
    // Before the service: a listener closing still reads its own connection.
    await service.listeners.stop();
    service.stop(); await pending; await service.hooksSettled();
  };
}
