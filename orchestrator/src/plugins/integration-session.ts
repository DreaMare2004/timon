import { integrationRegistries, grantIntegrationPermissions, integrationRequestIdentity, assertIntegrationPermission } from './integration-host.js';
import { callIntegration, integrationJson, PluginContractError, PluginIntegrationError } from './integration-primitives.js';
import { currentPluginOwnerUserId, currentPluginViewer, pluginCallBySession, runPluginRequest, type PluginRequestIdentity } from './als.js';
import { publishPluginBusinessEvent } from './business-events.js';
import { integrationService } from './integration-runtime.js';
import { PluginIntegrationScope } from './integration-registry.js';
import {
  callContract, contractImplementation, listContractImplementers, ownContract, watchContractImplementers, type ContractCallOptions,
} from './integration-contracts.js';
import { viewerAllows } from '../users/surfaces.js';
import { publicUserConnection, UserConnectionError, userConnectionService, type ConnectionActor } from './user-connections.js';
import { ownCreateSchema, ownIdSchema, ownUpdateSchema } from './user-connection-schemas.js';
import { dbApi } from '../db.js';
import { freeAccountAllowed } from '../users/free-access.js';
import { SIGNED_ONLY_PLUGIN_PERMISSIONS, type PluginPermission } from './manifest.js';
import type {
  PluginBusinessEvent, PluginBusinessEventHandler, PluginJsonValue, PluginReceivedBusinessEvent, PluginBusinessEventDefinition, PluginBusinessEventInput, PluginConnectionInput, PluginConnectionPatch, PluginConnectionTypeDefinition, PluginUserConnection,
  PluginConnectionAccess, PluginConnectionReceipts, PluginConnectionStatus, PluginConnections, PluginContractDefinition, PluginContractHandler, PluginContractImplementer, PluginMessagingConnection, PluginTransportDefinition, PluginWorkflowExecutorDefinition, PluginWorkflowTriggerDefinition,
} from './integration-types.js';

/** Internal binding owned by one plugin load; never returned to the plugin. */
export type PluginIntegrationSession = Pick<PluginConnections, 'createOwn' | 'updateOwn' | 'removeOwn'> & {
  dispose(): void;
  registerEvent(definition: PluginBusinessEventDefinition): () => void;
  publishEvent(owner: string, type: string, input: PluginBusinessEventInput, connectionId?: string, namedOwner?: true): Promise<string[]>;
  listenEvent(type: string, handler: PluginBusinessEventHandler): () => void;
  registerTrigger(definition: PluginWorkflowTriggerDefinition): () => void;
  registerExecutor(definition: PluginWorkflowExecutorDefinition): () => void;
  registerTransport(definition: PluginTransportDefinition): () => void;
  createConnection(owner: string, input: PluginConnectionInput): Promise<PluginMessagingConnection>;
  getConnection(owner: string, id: string): PluginMessagingConnection | undefined;
  listConnections(owner: string): PluginMessagingConnection[];
  connectionReceipts(owner: string, id: string, options: unknown): PluginConnectionReceipts;
  updateConnection(owner: string, id: string, patch: PluginConnectionPatch): Promise<PluginMessagingConnection>;
  connectionStatus(owner: string, id: string): PluginConnectionStatus;
  connectionAccess(owner: string, id: string): PluginConnectionAccess;
  removeConnection(owner: string, id: string): void;
  registerConnectionType(definition: PluginConnectionTypeDefinition): () => void;
  listUserConnections(owner: string): PluginUserConnection[];
  userConnectionSecret(owner: string, id: string, name: string): string | undefined;
  defineContract(definition: PluginContractDefinition): () => void;
  implementContract(contract: string, handler: PluginContractHandler): () => void;
  contractImplementers(contract: string, options?: { ownerUserId?: string }): PluginContractImplementer[];
  callContract(contract: string, implementer: string, operation: string, request: PluginJsonValue, options?: ContractCallOptions): Promise<PluginJsonValue>;
  watchImplementers(contract: string, listener: () => void): () => void;
};

function deepFreeze(value: PluginJsonValue): PluginJsonValue {
  if (value && typeof value === 'object') {
    for (const item of Object.values(value)) deepFreeze(item);
    Object.freeze(value);
  }
  return value;
}

/**
 * The identity a listener's handler runs in, or `undefined` when the event must
 * not reach it. The account comes from the published event, which the host
 * stamped, never from its payload. It must still be an active account allowed
 * to use the publisher AND the listener: a plugin's own job identity is no
 * account, and an administrator gets no other account's events either, since
 * the identity is the event's account and never the one holding the listener.
 */
function listenerIdentity(listenerId: string, publisherId: string, event: PluginBusinessEvent): PluginRequestIdentity | undefined {
  const owner = event.identity.ownerUserId;
  if (typeof owner !== 'string' || owner.startsWith('plugin:')) return undefined;
  try {
    integrationRequestIdentity(publisherId, owner);
    return integrationRequestIdentity(listenerId, owner);
  } catch { return undefined; }
}

function eventOwnerIdentity(pluginId: string, owner: string, namedOwner?: true): PluginRequestIdentity {
  if (!namedOwner) return integrationRequestIdentity(pluginId, owner);
  try {
    const identity = integrationRequestIdentity(pluginId, owner);
    if (identity.user) return identity;
  } catch {
    // Refuse unknown, disabled and inaccessible accounts with the same message.
  }
  throw new Error('Business event owner is unavailable');
}

export type PluginIntegrationSessionOptions = {
  /** Full event names the manifest lists in `listens`. */
  listens?: readonly string[];
  /** The contract the manifest was written for. */
  apiVersion?: number;
  /** Full contract names the manifest lists in `implements`. */
  implements?: readonly string[];
  /** The plugin's display name, from its manifest. */
  label?: string;
  /** Signed, shipped with Timon, or admitted by `developer.unsignedPlugins`. Absent, `SIGNED_ONLY_PLUGIN_PERMISSIONS` stay closed. */
  trusted?: boolean;
};

/** First contract that reads more than three fields in what `receive` returns. */
const LISTENING_API_VERSION = 40;
/**
 * A transport written before may carry members, or return fields, of its own
 * under names that mean something since: they stay ignored, as they were.
 */
function withLegacyReceive(definition: PluginTransportDefinition): PluginTransportDefinition {
  const receive = definition?.receive;
  if (typeof receive !== 'function') {
    if (typeof definition?.listen !== 'function') return definition;
    throw new PluginIntegrationError('invalid', `A transport that listens needs \`apiVersion: ${LISTENING_API_VERSION}\``);
  }
  return {
    name: definition.name, version: definition.version, configSchema: definition.configSchema, timeoutMs: definition.timeoutMs,
    send: typeof definition.send === 'function' ? definition.send.bind(definition) : definition.send,
    async receive(context, request) {
      const message = await receive.call(definition, context, request);
      if (!message || typeof message !== 'object') return message;
      // Same prototype, same descriptors: the strict check that follows still sees what the plugin made.
      const { conversationKey: _key, sender: _sender, place: _place, attachments: _files, ...kept } =
        Object.getOwnPropertyDescriptors(message) as PropertyDescriptorMap;
      return Object.create(Object.getPrototypeOf(message) as object | null, kept) as typeof message;
    },
  };
}

export function openIntegrationSession(
  pluginId: string, permissions: readonly PluginPermission[], options: PluginIntegrationSessionOptions = {},
): PluginIntegrationSession {
  const revoke = grantIntegrationPermissions(pluginId, permissions);
  const scope = new PluginIntegrationScope(pluginId);
  const grants = new Set(permissions);
  const listens = new Set(options.listens ?? []);
  const implemented = new Set(options.implements ?? []);
  const signedOnly: ReadonlySet<string> = new Set(SIGNED_ONLY_PLUGIN_PERMISSIONS);
  const subscriptions = new Set<() => void>();
  const unloaded = new AbortController();
  let disposed = false;
  const assert = (permission: PluginPermission) => {
    if (disposed) throw new Error('Plugin integration session was unloaded');
    if (!grants.has(permission)) throw new Error(`Plugin ${pluginId} lacks ${permission}`);
    if (signedOnly.has(permission) && !options.trusted) {
      throw new PluginContractError('forbidden', `Plugin ${pluginId} must be signed to use ${permission}`);
    }
  };
  /** Bounds a listener to this load: it stops with the plugin, or with the returned function. */
  const untilUnload = (remove: () => void) => {
    let active = true;
    const stop = () => {
      if (!active) return;
      active = false;
      subscriptions.delete(stop);
      remove();
    };
    subscriptions.add(stop);
    return stop;
  };
  const writeActor = (): ConnectionActor => {
    assert('connections:users:write');
    const owner = currentPluginOwnerUserId(pluginId);
    const viewer = currentPluginViewer(pluginId);
    const user = pluginCallBySession() && owner ? dbApi.getUserById(owner) : undefined;
    if (!user?.is_superadmin || user.status !== 'active' || !viewer?.isSuperadmin || viewer.id !== user.id || !freeAccountAllowed(user.id)) {
      throw new UserConnectionError(403, 'A superadmin browser session is required');
    }
    return { userId: user.id, isAdmin: true, pluginId };
  };
  return {
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const stop of [...subscriptions]) stop();
      unloaded.abort(new PluginIntegrationError('unloaded', `Plugin ${pluginId} was unloaded`));
      revoke(); scope.dispose();
    },
    registerEvent(definition) { assert('events:register'); return scope.register(integrationRegistries.events, definition).dispose; },
    listenEvent(type, handler) {
      assert('events:listen');
      // The same refusal whether or not the publisher is installed: it says nothing about it.
      if (typeof type !== 'string' || !listens.has(type)) throw new Error(`Plugin ${pluginId} does not list this event in \`listens\``);
      if (typeof handler !== 'function') throw new PluginIntegrationError('invalid', 'handler must be a function');
      const remove = integrationRegistries.listeners.subscribe({
        pluginId, type,
        async deliver(event, publisherId, publisherSignal) {
          if (disposed) return;
          assertIntegrationPermission(pluginId, 'events:listen');
          const identity = listenerIdentity(pluginId, publisherId, event);
          if (!identity) return;
          const received: PluginReceivedBusinessEvent = Object.freeze({
            id: event.id, type: event.type, occurredAt: event.occurredAt,
            // A copy per listener: one listener cannot change what the next one reads.
            payload: deepFreeze(structuredClone(event.payload)),
            identity: Object.freeze({ ownerUserId: identity.ownerUserId! }),
          });
          if (publisherSignal.aborted) return;
          // Bounded: a handler that never settles must not hold this plugin's queue forever.
          // A running handler finishes even if the publisher unloads; this plugin's unload cuts it.
          try { await callIntegration(() => runPluginRequest(identity, () => handler(received)), { signals: [unloaded.signal] }); }
          catch (error) { if (!unloaded.signal.aborted) throw error; }
        },
      });
      return untilUnload(remove);
    },
    async publishEvent(owner, type, input, connectionId, namedOwner) {
      const authorize = () => {
        assert('events:publish');
        if (namedOwner) assert('events:publish:users');
        const identity = eventOwnerIdentity(pluginId, owner, namedOwner);
        if (owner !== `plugin:${pluginId}` && !viewerAllows(identity.viewer, 'events:publish')) throw new Error('Owner lacks events:publish');
        if (connectionId !== undefined && !integrationService().get(pluginId, owner, connectionId)?.enabled) throw new Error('Connection unavailable for this owner');
        return identity;
      };
      return publishPluginBusinessEvent(pluginId, type, owner, input, connectionId, authorize);
    },
    registerTrigger(definition) { assert('workflows:triggers:register'); return scope.register(integrationRegistries.triggers, definition).dispose; },
    registerExecutor(definition) { assert('workflows:executors:register'); return scope.register(integrationRegistries.executors, definition).dispose; },
    registerTransport(definition) {
      assert('transports:register');
      const legacy = (options.apiVersion ?? LISTENING_API_VERSION) < LISTENING_API_VERSION;
      return scope.register(integrationRegistries.transports, legacy ? withLegacyReceive(definition) : definition).dispose;
    },
    connectionStatus(owner, id) { assert('connections:read'); return integrationService().status(pluginId, owner, id); },
    connectionAccess(owner, id) { assert('connections:read'); return integrationService().access(pluginId, owner, id); },
    removeConnection(owner, id) { assert('connections:write'); integrationService().remove(pluginId, owner, id); },
    async createConnection(owner, input) { assert('connections:write'); return integrationService().create(pluginId, owner, input); },
    getConnection(owner, id) { assert('connections:read'); return integrationService().get(pluginId, owner, id); },
    listConnections(owner) { assert('connections:read'); return integrationService().list(pluginId, owner); },
    connectionReceipts(owner, id, options) { assert('connections:read'); return integrationService().receipts(pluginId, owner, id, options); },
    async updateConnection(owner, id, patch) { assert('connections:write'); return integrationService().update(pluginId, owner, id, patch); },
    registerConnectionType(definition) { assert('connections:register'); return scope.register(integrationRegistries.connectionTypes, definition).dispose; },
    async createOwn(type, input) {
      const actor = writeActor();
      const result = ownCreateSchema.safeParse(integrationJson([type, input]));
      if (!result.success) throw new UserConnectionError(400, 'Invalid connection payload');
      const [qualified, { ownerUserId, ...body }] = result.data;
      if (ownerUserId !== undefined && ownerUserId !== actor.userId) throw new UserConnectionError(403, 'Connection owner mismatch');
      return publicUserConnection(await userConnectionService().create(actor, { ...body, type: qualified }));
    },
    async updateOwn(id, patch) {
      const actor = writeActor();
      const result = ownUpdateSchema.safeParse(integrationJson([id, patch]));
      if (!result.success) throw new UserConnectionError(400, 'Invalid connection payload');
      return publicUserConnection(await userConnectionService().update(actor, ...result.data));
    },
    async removeOwn(id) {
      const actor = writeActor();
      const result = ownIdSchema.safeParse(id);
      if (!result.success) throw new UserConnectionError(400, 'Invalid connection id');
      userConnectionService().remove(actor, result.data);
    },
    listUserConnections(owner) { assert('connections:users:read'); return userConnectionService().forUser(pluginId, owner); },
    userConnectionSecret(owner, id, name) { assert('connections:users:read'); return userConnectionService().secret(pluginId, owner, id, name); },
    defineContract(definition) { assert('contracts:define'); return scope.register(integrationRegistries.contracts, definition).dispose; },
    implementContract(contract, handler) {
      assert('contracts:implement');
      // The same refusal whether or not the owner is installed: it says nothing about it.
      if (typeof contract !== 'string' || !implemented.has(contract)) {
        throw new PluginContractError('forbidden', `Plugin ${pluginId} does not list this contract in \`implements\``);
      }
      return scope.register(integrationRegistries.implementations, contractImplementation(contract, options.label ?? null, handler)).dispose;
    },
    contractImplementers(contract, callOptions) {
      assert('contracts:define');
      return listContractImplementers(pluginId, contract, { ownerUserId: callOptions?.ownerUserId, namesAccounts: grants.has('contracts:call:users') });
    },
    async callContract(contract, implementer, operation, request, callOptions) {
      assert('contracts:define');
      return callContract(pluginId, contract, implementer, operation, request, { ...callOptions, namesAccounts: grants.has('contracts:call:users') });
    },
    watchImplementers(contract, listener) {
      assert('contracts:define');
      ownContract(pluginId, contract);
      if (typeof listener !== 'function') throw new PluginContractError('invalid', 'listener must be a function');
      return untilUnload(watchContractImplementers(pluginId, contract, listener));
    },
  };
}
