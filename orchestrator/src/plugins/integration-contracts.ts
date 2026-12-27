/**
 * Contracts between plugins (`ctx.contracts`, API 39): the plugin that owns a
 * contract calls one implementer it chose. The definitions and the
 * implementations are two registries like the other integration kinds; this
 * module holds the rules of a call.
 *
 * Neither plugin trusts the other. The caller and the account come from the
 * host, both sides validate, and what one plugin throws never reaches the
 * other: only a code and a sentence written here do. A call goes to the
 * implementer named and to no other; nothing goes through the business events.
 */
import { redactDeep } from '../secrets/redact.js';
import { currentPluginOwnerUserId, outsidePluginRequest, runPluginRequest, type PluginRequestIdentity } from './als.js';
import { integrationRegistries, integrationRequestIdentity } from './integration-host.js';
import { integrationTimeout, parseIntegrationId, parseIntegrationValue, integrationJson, PluginContractError, PluginIntegrationError } from './integration-primitives.js';
import { contractImplementationId, type ContractImplementation, type IntegrationRegistration } from './integration-registry.js';
import type {
  PluginContractCallContext, PluginContractDefinition, PluginContractHandler, PluginContractImplementer, PluginJsonValue,
} from './integration-types.js';

type AccountOptions = {
  ownerUserId?: string;
  /** The caller holds `contracts:call:users`. Read from its grants, never from its arguments. */
  namesAccounts: boolean;
};
export type ContractCallOptions = { ownerUserId?: string; timeoutMs?: number; signal?: AbortSignal };

/** Calls being served, per registration: a reloaded implementer starts from zero. */
const running = new WeakMap<IntegrationRegistration<ContractImplementation>, number>();

/** The registration of `contract` by one plugin. The contract may not be defined yet. */
export function contractImplementation(contract: string, label: string | null, handler: PluginContractHandler): ContractImplementation {
  const parsed = parseIntegrationId(contract);
  if (!parsed) throw new PluginContractError('invalid', 'Invalid contract name');
  // The contract sets the deadline of a call (`callContract`): this one is only the host's ceiling.
  return { name: parsed.name, version: parsed.version, contract, label, handler, timeoutMs: 300_000 };
}

/** Refuses a contract another plugin owns, defined or not: the refusal says nothing about it. */
export function ownContract(pluginId: string, contract: string): void {
  const parsed = parseIntegrationId(contract);
  if (!parsed) throw new PluginContractError('invalid', 'Invalid contract name');
  if (parsed.pluginId !== pluginId) throw new PluginContractError('forbidden', 'Only the plugin that owns a contract can use its implementers');
}

function definedContract(pluginId: string, contract: string): IntegrationRegistration<PluginContractDefinition> {
  ownContract(pluginId, contract);
  const lease = integrationRegistries.contracts.get(contract);
  if (!lease) throw new PluginContractError('not_found', 'This contract is not defined');
  return lease;
}

/** The identity of `account` inside `pluginId`; refuses an inactive account and one that may not use the plugin. */
function accountIdentity(pluginId: string, account: string): PluginRequestIdentity {
  try { return integrationRequestIdentity(pluginId, account); }
  // One message for an unknown, a disabled and an unauthorized account.
  catch { throw new PluginContractError('forbidden', 'The account cannot use this plugin'); }
}

/**
 * The account a call acts for. A request gives its own and can name no other;
 * a job has none and names one. A plugin's own identity is no account.
 */
function callAccount(pluginId: string, { ownerUserId, namesAccounts }: AccountOptions): string {
  if (ownerUserId !== undefined && (typeof ownerUserId !== 'string' || !ownerUserId)) {
    throw new PluginContractError('invalid', 'ownerUserId must be an account id');
  }
  const current = currentPluginOwnerUserId(pluginId);
  let account = current;
  if (current === `plugin:${pluginId}`) {
    if (ownerUserId === undefined) throw new PluginContractError('forbidden', 'Outside a request, a contract call needs an ownerUserId');
    if (!namesAccounts) throw new PluginContractError('forbidden', 'Naming an account requires contracts:call:users');
    account = ownerUserId;
  } else if (ownerUserId !== undefined && ownerUserId !== current) {
    throw new PluginContractError('forbidden', 'A request can only act for its own account');
  }
  if (!account || account.startsWith('plugin:')) throw new PluginContractError('forbidden', 'A contract call requires an account');
  accountIdentity(pluginId, account);
  return account;
}

/** One line per call the host refused or cut. Names a plugin got wrong are not repeated: they are its data. */
function audit(callerId: string, contract: unknown, implementer: unknown, error: unknown): void {
  // A handler's failure has its own line, with its redacted reason.
  if (!(error instanceof PluginContractError) || error.code === 'failed') return;
  const contractName = typeof contract === 'string' && parseIntegrationId(contract) ? contract : 'invalid';
  const implementerName = typeof implementer === 'string' && /^[a-z0-9-]{3,40}$/.test(implementer) ? implementer : 'invalid';
  console.warn(`[plugins] contract call refused: code=${error.code} contract=${contractName} caller=${callerId}`
    + (implementer === undefined ? '' : ` implementer=${implementerName}`));
}

/** What a plugin threw, for the log only. A thrown value may itself throw when read. */
function thrownText(error: unknown): string {
  try { return String(redactDeep(error instanceof Error ? error.message : String(error))); }
  catch { return 'unreadable error'; }
}

const atCapacity = (lease: IntegrationRegistration<ContractImplementation>, limit: number) => (running.get(lease) ?? 0) >= limit;
const concurrencyOf = (lease: IntegrationRegistration<PluginContractDefinition>) => lease.definition.concurrency ?? 4;

export function listContractImplementers(pluginId: string, contract: string, options: AccountOptions): PluginContractImplementer[] {
  try {
    const lease = definedContract(pluginId, contract);
    const account = callAccount(pluginId, options);
    return integrationRegistries.implementations.list()
      .filter((entry) => {
        if (entry.definition.contract !== contract) return false;
        // Like the gallery: a plugin the account may not use is not shown to exist.
        try { accountIdentity(entry.pluginId, account); return true; } catch { return false; }
      })
      .map((entry) => ({ pluginId: entry.pluginId, label: entry.definition.label, ready: !atCapacity(entry, concurrencyOf(lease)) }));
  } catch (error) {
    audit(pluginId, contract, undefined, error);
    throw error;
  }
}

/** Runs the implementer's handler as `account`. Everything it throws becomes one generic failure. */
async function runHandler(
  lease: IntegrationRegistration<ContractImplementation>, callerPluginId: string, account: string, operation: string,
  request: PluginJsonValue, signal: AbortSignal,
): Promise<PluginJsonValue> {
  const { contract, handler } = lease.definition;
  // Read again here: the account may have lost the plugin since the call was accepted.
  const identity = accountIdentity(lease.pluginId, account);
  // The caller's abort reason is an object of the caller: the implementer gets the host's instead.
  const cancelled = new AbortController();
  signal.addEventListener('abort', () => {
    const reason: unknown = signal.reason;
    cancelled.abort(reason instanceof PluginIntegrationError ? reason : new PluginIntegrationError('aborted', 'Contract call aborted by its caller'));
  }, { once: true });
  const context: PluginContractCallContext = Object.freeze({
    contract, callerPluginId, operation, signal: cancelled.signal, identity: Object.freeze({ ownerUserId: account }),
  });
  try {
    return integrationJson(await runPluginRequest(identity, () => handler(context, request)));
  } catch (error) {
    // Cut: the caller already has its answer, and a handler that throws on abort did what it should.
    if (!signal.aborted) console.error(`[plugin:${lease.pluginId}] contract ${contract} failed on ${operation}:`, thrownText(error));
    throw new PluginContractError('failed', 'The implementer failed');
  }
}

async function performCall(
  pluginId: string, contract: string, implementer: string, operation: string, input: PluginJsonValue, options: ContractCallOptions & AccountOptions,
): Promise<PluginJsonValue> {
  const lease = definedContract(pluginId, contract);
  const account = callAccount(pluginId, options);
  const { definition } = lease;
  if (typeof operation !== 'string' || !definition.operations.includes(operation)) {
    throw new PluginContractError('invalid', 'Unknown operation of this contract');
  }
  const { signal: callerSignal } = options;
  if (callerSignal !== undefined && !(callerSignal instanceof AbortSignal)) throw new PluginContractError('invalid', 'signal must be an AbortSignal');
  let timeoutMs: number;
  try { timeoutMs = integrationTimeout(options.timeoutMs ?? definition.timeoutMs); }
  catch { throw new PluginContractError('invalid', 'timeoutMs must be between 1 and 300000 ms'); }
  const target = typeof implementer === 'string'
    ? integrationRegistries.implementations.get(contractImplementationId(contract, implementer)) : undefined;
  if (!target) throw new PluginContractError('not_found', 'This plugin does not implement the contract');
  accountIdentity(target.pluginId, account);
  let request: PluginJsonValue;
  try { request = parseIntegrationValue(definition.requestSchema, input); }
  catch { throw new PluginContractError('invalid', 'The request does not pass the contract: its schema, 256 KiB and 32 levels'); }

  // No await between the check and the count: two calls cannot take the same place.
  if (atCapacity(target, concurrencyOf(lease))) throw new PluginContractError('busy', 'The implementer is at its concurrency limit');
  running.set(target, (running.get(target) ?? 0) + 1);
  let reply: PluginJsonValue;
  try {
    // Both registrations hold the call: the unload of either plugin aborts it.
    reply = await lease.invoke(
      (_contract, signal) => target.invoke((_implementation, inner) => runHandler(target, pluginId, account, operation, request, inner), { signal }),
      { signal: callerSignal, timeoutMs },
    );
  } catch (error) {
    if (error instanceof PluginContractError) throw error;
    if (error instanceof PluginIntegrationError && error.code === 'timeout') throw new PluginContractError('timeout', 'The implementer did not reply in time');
    if (error instanceof PluginIntegrationError && error.code === 'unloaded') throw new PluginContractError('unloaded', 'A plugin of this contract was unloaded during the call');
    // The caller's own abort: its reason goes back to it unchanged, as `fetch` does.
    if (callerSignal?.aborted) throw error;
    throw new PluginContractError('failed', 'The contract call failed');
  } finally {
    running.set(target, (running.get(target) ?? 1) - 1);
  }
  // Back in the caller's own context: `replySchema` is the owner's code.
  try { return parseIntegrationValue(definition.replySchema, reply); }
  catch {
    console.error(`[plugin:${target.pluginId}] contract ${contract}: the reply to ${operation} does not pass the contract`);
    throw new PluginContractError('failed', 'The implementer returned an invalid reply');
  }
}

export async function callContract(
  pluginId: string, contract: string, implementer: string, operation: string, request: PluginJsonValue, options: ContractCallOptions & AccountOptions,
): Promise<PluginJsonValue> {
  try {
    return await performCall(pluginId, contract, implementer, operation, request, options);
  } catch (error) {
    // `null`, not `undefined`: a call without an implementer is still a call.
    audit(pluginId, contract, implementer ?? null, error);
    throw error;
  }
}

/**
 * Tells the owner that the set of implementers of `contract` changed. Later and
 * outside any request: the change happens inside another plugin's `implement`
 * or unload, whose identity the owner must not run under.
 */
export function watchContractImplementers(pluginId: string, contract: string, listener: () => void): () => void {
  const current = () => integrationRegistries.implementations.list().filter((entry) => entry.definition.contract === contract);
  let known = current();
  let queued = false;
  let active = true;
  const failed = (error: unknown) => console.error(`[plugin:${pluginId}] implementers listener failed on ${contract}:`, thrownText(error));
  const stop = integrationRegistries.implementations.onChange(() => {
    if (queued) return;
    queued = true;
    outsidePluginRequest(() => queueMicrotask(() => {
      queued = false;
      const next = current();
      // Compared by registration: a reload in one go is a change too.
      const same = next.length === known.length && next.every((entry, index) => entry === known[index]);
      known = next;
      if (!active || same) return;
      // The listener is typed `void`, but nothing stops a plugin from passing an async one.
      void (async () => listener())().catch(failed);
    }));
  });
  return () => { active = false; stop(); };
}
