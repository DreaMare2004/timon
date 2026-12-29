/**
 * Tabs a person lent to an agent from the Chrome side panel.
 *
 * Opt-in, one tab at a time, revocable: the extension announces the tabs the
 * person lent to ONE conversation (presence); a lease is only as fresh as its
 * last presence. An agent reaches a tab through `dispatch`, which pushes a
 * command to the stream of the conversation that lent it and waits for the
 * extension's answer.
 *
 * Everything lives in memory on purpose: a lease must not survive a daemon
 * restart, and a stale one must never act.
 */
import { createHash, randomUUID } from 'node:crypto';

/** The daemon forgets a lease this long after the last presence (the extension repeats every 30 s). */
export const PRESENCE_TTL_MS = 75_000;
/** Longest wait for an answer; the extension stops acting COMMAND_MARGIN_MS before it. */
export const COMMAND_TIMEOUT_MS = 120_000;
export const COMMAND_MARGIN_MS = 10_000;
/** Most tabs one conversation can hold. */
export const LEASE_TABS_MAX = 10;

/** What an agent may do on a lent tab. Scripts, secrets and uploads are not here, by design. */
export const TAB_ACTIONS = ['snapshot', 'screenshot', 'navigate', 'click', 'type', 'press', 'scroll', 'wait_for', 'close_tab'] as const;
export type TabAction = (typeof TAB_ACTIONS)[number];
export function isTabAction(value: unknown): value is TabAction {
  return typeof value === 'string' && (TAB_ACTIONS as readonly string[]).includes(value);
}

export type LentTab = { tabId: number; url: string; title: string };
export type TabCommand = { id: string; tab: number; action: TabAction; args: Record<string, unknown>; deadline: number };

export class TabLeaseError extends Error {
  constructor(readonly code: 'tab_not_lent' | 'tab_unreachable' | 'timeout' | 'revoked', message: string) {
    super(message);
  }
}

type Lease = { tokenId: string; agent: string; tabs: Map<number, LentTab>; seenAt: number };
type Pending = {
  tokenId: string; missionId: string; tab: number;
  resolve: (r: TabResult) => void; reject: (e: TabLeaseError) => void; timer: ReturnType<typeof setTimeout>;
};
export type TabResult = { ok: boolean; error?: string; data?: unknown };
type Listener = (command: TabCommand) => void;

const leases = new Map<string, Lease>();
const pending = new Map<string, Pending>();
const listeners = new Map<string, Set<{ tokenId: string; push: Listener }>>();

/** Id the agent sees: bound to the conversation and the paired extension, never a bare tab number. */
export function tabRef(tokenId: string, missionId: string, tabId: number): string {
  const hash = createHash('sha256').update(`${tokenId}:${missionId}`).digest('hex').slice(0, 8);
  return `chrome:${hash}:${tabId}`;
}

/** The tab number behind a reference, or null if the reference is not one this conversation holds. */
export function tabOfRef(tokenId: string, missionId: string, ref: string): number | null {
  const m = /^chrome:([0-9a-f]{8}):(\d{1,10})$/.exec(ref);
  if (!m) return null;
  const tabId = Number(m[2]);
  return tabRef(tokenId, missionId, tabId) === ref ? tabId : null;
}

/** Replaces what one extension lends to one conversation. An empty list is a revocation. */
export function announce(tokenId: string, missionId: string, agent: string, tabs: LentTab[], now = Date.now()): void {
  const kept = new Map<number, LentTab>();
  for (const t of tabs.slice(0, LEASE_TABS_MAX)) kept.set(t.tabId, t);
  const before = leases.get(missionId);
  if (before && before.tokenId === tokenId) {
    for (const id of before.tabs.keys()) if (!kept.has(id)) failPending(missionId, id, 'revoked', 'The person stopped lending this tab.');
  }
  if (kept.size === 0) { leases.delete(missionId); return; }
  leases.set(missionId, { tokenId, agent, tabs: kept, seenAt: now });
}

function live(missionId: string, now: number): Lease | null {
  const lease = leases.get(missionId);
  if (!lease) return null;
  if (now - lease.seenAt > PRESENCE_TTL_MS) {
    endLease(missionId);
    return null;
  }
  return lease;
}

/** The tabs an agent can see for one conversation (empty once the lease expired). */
export function listLent(missionId: string, now = Date.now()): Array<{ id: string; url: string; title: string }> {
  const lease = live(missionId, now);
  if (!lease) return [];
  return [...lease.tabs.values()].map((t) => ({ id: tabRef(lease.tokenId, missionId, t.tabId), url: t.url, title: t.title }));
}

/** Which of these conversations holds a live lease on a browser tab (the lock of a group: one holder at a time). */
export function holderOfTab(tokenId: string, missionIds: string[], tabId: number, now = Date.now()): { missionId: string; agent: string } | null {
  for (const missionId of missionIds) {
    const lease = live(missionId, now);
    if (lease && lease.tokenId === tokenId && lease.tabs.has(tabId)) return { missionId, agent: lease.agent };
  }
  return null;
}

function failPending(missionId: string, tab: number | null, code: TabLeaseError['code'], message: string): void {
  for (const [id, p] of pending) {
    if (p.missionId === missionId && (tab === null || p.tab === tab)) {
      clearTimeout(p.timer);
      pending.delete(id);
      p.reject(new TabLeaseError(code, message));
    }
  }
}

/** Ends every lease of a conversation (conversation over, token revoked): pending commands fail. */
export function endLease(missionId: string): void {
  leases.delete(missionId);
  failPending(missionId, null, 'revoked', 'The lease ended.');
}

/**
 * What a conversation event does to its lease: nothing, on purpose. `mission_complete` fires whenever
 * the agent's process exits (idle reaper, interrupt, stop, end of a turn on a one-shot backend), with
 * status 'terminated' for most of those, and the next message resumes the same conversation. Ending
 * the lease there would drop the tabs between two turns. The lease ends by a revocation, a closed
 * tab, 75 s without presence (the side panel closed: what really says the person is gone), or a
 * revoked extension token.
 */
export function onConversationEvent(_ev: { kind: string; missionId?: string | null; status?: string }): void {
  // Intentionally empty: see above.
}

/** A revoked extension token ends every lease it held. */
export function endTokenLeases(tokenId: string): void {
  for (const [missionId, lease] of [...leases]) if (lease.tokenId === tokenId) endLease(missionId);
}

/** The stream of a conversation registers here to receive its commands. Returns the unsubscribe. */
export function subscribe(tokenId: string, missionId: string, push: Listener): () => void {
  const entry = { tokenId, push };
  let set = listeners.get(missionId);
  if (!set) { set = new Set(); listeners.set(missionId, set); }
  set.add(entry);
  return () => {
    set!.delete(entry);
    if (set!.size === 0) listeners.delete(missionId);
  };
}

/**
 * Sends one command to the extension that lent the tab and waits for its answer.
 * Refused (never queued) when the tab is not lent, the lease expired, or no stream of the
 * lending extension is open: a command must not wait for a tab that may be gone.
 */
export function dispatch(
  missionId: string, ref: string, action: TabAction, args: Record<string, unknown>,
  opts: { now?: number; timeoutMs?: number } = {},
): Promise<TabResult> {
  const now = opts.now ?? Date.now();
  const lease = live(missionId, now);
  const tab = lease ? tabOfRef(lease.tokenId, missionId, ref) : null;
  if (!lease || tab === null || !lease.tabs.has(tab)) {
    return Promise.reject(new TabLeaseError('tab_not_lent', 'This tab is not lent to this conversation.'));
  }
  const targets = [...(listeners.get(missionId) ?? [])].filter((l) => l.tokenId === lease.tokenId);
  if (targets.length === 0) return Promise.reject(new TabLeaseError('tab_unreachable', 'The browser that lent this tab is not connected.'));
  const timeoutMs = opts.timeoutMs ?? COMMAND_TIMEOUT_MS;
  const id = randomUUID();
  const command: TabCommand = { id, tab, action, args, deadline: now + timeoutMs };
  return new Promise<TabResult>((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new TabLeaseError('timeout', 'The browser did not answer in time.'));
    }, timeoutMs);
    timer.unref?.();
    pending.set(id, { tokenId: lease.tokenId, missionId, tab, resolve, reject, timer });
    for (const l of targets) l.push(command);
  });
}

/** The extension's answer. Only the token the command was sent to may answer it. */
export function complete(tokenId: string, commandId: string, result: TabResult): boolean {
  const p = pending.get(commandId);
  if (!p || p.tokenId !== tokenId) return false;
  clearTimeout(p.timer);
  pending.delete(commandId);
  // A closed tab ends its lease at once, without waiting for the next presence.
  if (!result.ok && result.error === 'tab_closed') {
    const lease = leases.get(p.missionId);
    lease?.tabs.delete(p.tab);
    if (lease && lease.tabs.size === 0) leases.delete(p.missionId);
  }
  p.resolve(result);
  return true;
}

/** Test seam: forget everything. */
export function resetLeases(): void {
  for (const p of pending.values()) clearTimeout(p.timer);
  pending.clear();
  leases.clear();
  listeners.clear();
}
