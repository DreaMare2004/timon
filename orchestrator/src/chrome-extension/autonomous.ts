/**
 * Autonomous agents in Chrome: the registry of the paired Chrome profiles and the routing of an agent's
 * browser commands to one of them.
 *
 * Same mechanics as the lent tabs (`tab-lease.ts`): the extension announces itself (presence), keeps one
 * stream open on its own token, and answers each command with a POST. What differs is the grant. A lent tab
 * is the person's gesture, one tab at a time; autonomous mode is a standing setting the person switches on
 * in the extension, OFF by default, so everything here refuses until the extension says it is on.
 *
 * Everything lives in memory on purpose (a connection must not survive a daemon restart, and a stale one
 * must never act), except two small facts worth keeping: the last label of each profile, so a closed profile
 * can still be named, and the profile each agent chose.
 */
import { randomUUID } from 'node:crypto';
import { db } from '../db.js';
import { ensureExtensionSchema } from './store.js';

/** The daemon forgets a connection this long after its last presence (the extension repeats every 30 s). */
export const AUTONOMOUS_TTL_MS = 75_000;
/** Longest wait for an answer; the extension stops acting AUTONOMOUS_MARGIN_MS before it. */
export const AUTONOMOUS_TIMEOUT_MS = 120_000;
export const AUTONOMOUS_MARGIN_MS = 10_000;

/** Tools the extension executes. `list_profiles` and `switch_profile` are answered here, from the registry. */
export const EXTENSION_TOOLS = [
  'tabs_context', 'tabs_create', 'tabs_close', 'navigate', 'get_page_text', 'read_page', 'find', 'computer', 'form_input', 'javascript_exec',
] as const;
export const LOCAL_TOOLS = ['list_profiles', 'switch_profile'] as const;
export const AUTONOMOUS_TOOLS = [...LOCAL_TOOLS, ...EXTENSION_TOOLS] as const;
export type ExtensionTool = (typeof EXTENSION_TOOLS)[number];
export function isExtensionTool(value: unknown): value is ExtensionTool {
  return typeof value === 'string' && (EXTENSION_TOOLS as readonly string[]).includes(value);
}

export type AutonomousAgent = { agent: string; windowId: number | null; site: string | null; tabs: number; since: number };
export type PresenceInput = {
  label: string; account: string | null; enabled: boolean; paused: boolean; javascript: boolean; agents: AutonomousAgent[];
};
export type AutonomousCommand = { id: string; agent: string; tool: ExtensionTool; args: Record<string, unknown>; deadline: number };
export type AutonomousResult = { ok: boolean; error?: string; data?: unknown };

export type AutonomousErrorCode =
  | 'not_connected' | 'profile_not_connected' | 'autonomous_off' | 'paused' | 'javascript_off' | 'timeout' | 'disconnected' | 'unknown_profile' | 'ambiguous_profile';

export class AutonomousError extends Error {
  constructor(readonly code: AutonomousErrorCode, message: string) {
    super(message);
  }
}

type Connection = PresenceInput & { tokenId: string; userId: string; connectedAt: number; seenAt: number };
type Pending = { tokenId: string; resolve: (r: AutonomousResult) => void; reject: (e: AutonomousError) => void; timer: ReturnType<typeof setTimeout> };
type Push = (command: AutonomousCommand) => void;

const connections = new Map<string, Connection>();
const pending = new Map<string, Pending>();
const listeners = new Map<string, Set<Push>>();

// ── Persistent facts ────────────────────────────────────────────────────────

let schemaReady = false;
function ensureSchema(): void {
  if (schemaReady) return;
  ensureExtensionSchema(); // the join below reads the tokens table
  db.exec(`
CREATE TABLE IF NOT EXISTS chrome_autonomous_profiles (
  token_id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  account TEXT,
  seen_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS chrome_autonomous_choice (
  user_id TEXT NOT NULL,
  agent TEXT NOT NULL,
  token_id TEXT NOT NULL,
  PRIMARY KEY (user_id, agent)
);
`);
  schemaReady = true;
}

type Known = { tokenId: string; label: string; account: string | null; seenAt: number };

/** The profiles of one person that were ever paired and seen: live or not. Revoked tokens are gone. */
function knownProfiles(userId: string): Known[] {
  ensureSchema();
  const rows = db.prepare(`
    SELECT p.token_id AS tokenId, p.label AS label, p.account AS account, p.seen_at AS seenAt
    FROM chrome_autonomous_profiles p JOIN chrome_extension_tokens t ON t.id = p.token_id
    WHERE t.user_id = ? AND t.revoked_at IS NULL ORDER BY p.seen_at DESC`).all(userId) as Known[];
  return rows;
}

export function chosenProfile(userId: string, agent: string): string | null {
  ensureSchema();
  const row = db.prepare(`SELECT token_id FROM chrome_autonomous_choice WHERE user_id = ? AND agent = ?`).get(userId, agent) as { token_id: string } | undefined;
  return row?.token_id ?? null;
}

function rememberChoice(userId: string, agent: string, tokenId: string): void {
  ensureSchema();
  db.prepare(`INSERT INTO chrome_autonomous_choice (user_id, agent, token_id) VALUES (?, ?, ?)
    ON CONFLICT(user_id, agent) DO UPDATE SET token_id = excluded.token_id`).run(userId, agent, tokenId);
}

// ── Presence ────────────────────────────────────────────────────────────────

/** The extension says who it is and how its settings stand. Repeated every 30 s; a connection is as fresh as its last one. */
export function announceConnection(tokenId: string, userId: string, input: PresenceInput, now = Date.now()): void {
  ensureSchema();
  const before = connections.get(tokenId);
  connections.set(tokenId, { ...input, tokenId, userId, connectedAt: before?.connectedAt ?? now, seenAt: now });
  db.prepare(`INSERT INTO chrome_autonomous_profiles (token_id, label, account, seen_at) VALUES (?, ?, ?, ?)
    ON CONFLICT(token_id) DO UPDATE SET label = excluded.label, account = excluded.account, seen_at = excluded.seen_at`)
    .run(tokenId, input.label, input.account, now);
  // Switching the mode off, or pausing, is felt at once: what is waiting for an answer is not worth waiting for.
  if (!input.enabled || input.paused) failPending(tokenId, input.paused ? 'paused' : 'autonomous_off', input.paused ? 'Timon is paused in Chrome.' : 'Autonomous agents were switched off in Chrome.');
}

function liveOf(tokenId: string, now: number): Connection | null {
  const c = connections.get(tokenId);
  if (!c) return null;
  if (now - c.seenAt > AUTONOMOUS_TTL_MS) {
    connections.delete(tokenId);
    failPending(tokenId, 'disconnected', 'Chrome stopped answering.');
    return null;
  }
  // A presence without an open stream cannot receive a command: not connected.
  return (listeners.get(tokenId)?.size ?? 0) > 0 ? c : null;
}

/** The live connections of one person, most recently connected first. */
export function liveConnections(userId: string, now = Date.now()): Connection[] {
  return [...connections.values()].filter((c) => c.userId === userId && liveOf(c.tokenId, now)).sort((a, b) => b.connectedAt - a.connectedAt);
}

/** Whether any Chrome profile is paired for anyone: the daemon only offers the `chrome` tools where one is. */
export function anyProfilePaired(): boolean {
  ensureSchema();
  return db.prepare(`SELECT 1 FROM chrome_autonomous_profiles p JOIN chrome_extension_tokens t ON t.id = p.token_id WHERE t.revoked_at IS NULL LIMIT 1`).get() !== undefined;
}

/** The autonomous agents of one person's Chrome profiles that are working right now (for the control room). */
export function runningAgents(userId: string, now = Date.now()): Array<{ agent: string; profile: string; windowId: number | null; site: string | null; tabs: number; since: number }> {
  return liveConnections(userId, now).flatMap((c) => c.agents.map((a) => ({ ...a, profile: c.label })));
}

// ── Streams ─────────────────────────────────────────────────────────────────

/** The extension's stream registers here to receive its commands. Returns the unsubscribe. */
export function subscribeConnection(tokenId: string, push: Push): () => void {
  let set = listeners.get(tokenId);
  if (!set) { set = new Set(); listeners.set(tokenId, set); }
  set.add(push);
  return () => {
    set!.delete(push);
    if (set!.size === 0) {
      listeners.delete(tokenId);
      failPending(tokenId, 'disconnected', 'The Chrome profile disconnected.');
    }
  };
}

function failPending(tokenId: string, code: AutonomousErrorCode, message: string): void {
  for (const [id, p] of pending) {
    if (p.tokenId !== tokenId) continue;
    clearTimeout(p.timer);
    pending.delete(id);
    p.reject(new AutonomousError(code, message));
  }
}

/** A revoked extension token ends its connection. */
export function endTokenConnection(tokenId: string): void {
  connections.delete(tokenId);
  failPending(tokenId, 'disconnected', 'The Chrome profile was unpaired.');
}

/** The extension's answer. Only the token the command was sent to may answer it. */
export function completeCommand(tokenId: string, commandId: string, result: AutonomousResult): boolean {
  const p = pending.get(commandId);
  if (!p || p.tokenId !== tokenId) return false;
  clearTimeout(p.timer);
  pending.delete(commandId);
  p.resolve(result);
  return true;
}

// ── Routing ─────────────────────────────────────────────────────────────────

const label = (k: { label: string; account: string | null }) => `${k.label}${k.account ? ` <${k.account}>` : ''}`;

/**
 * The connection an agent works through. A profile the agent chose is the only one it may use: when it is
 * not connected the answer is an error, never another profile (that would act with the wrong account).
 * Without a choice, the profile connected most recently.
 */
function connectionFor(userId: string, agent: string, now: number): Connection {
  const choice = chosenProfile(userId, agent);
  if (choice) {
    const known = knownProfiles(userId).find((k) => k.tokenId === choice);
    const live = connections.get(choice);
    if (live && live.userId === userId && liveOf(choice, now)) return live;
    throw new AutonomousError('profile_not_connected',
      `Your Chrome profile "${known ? label(known) : 'unknown'}" is not connected: Chrome is closed or the Timon extension is not running in it. Use switch_profile for another profile, or ask the user to open Chrome in that profile. Timon does not fall back to another profile.`);
  }
  const [first] = liveConnections(userId, now);
  if (!first) {
    throw new AutonomousError('not_connected', 'No Chrome is connected to Timon. Ask the user to open Chrome with the Timon extension and to switch on "Autonomous agents" in its settings.');
  }
  return first;
}

/**
 * Sends one command to the Chrome profile of the agent and waits for its answer.
 * Refused, never queued, when autonomous mode is off, Timon is paused, or no stream is open.
 */
export function dispatchAgentCommand(
  userId: string, agent: string, tool: ExtensionTool, args: Record<string, unknown>,
  opts: { now?: number; timeoutMs?: number } = {},
): Promise<AutonomousResult> {
  const now = opts.now ?? Date.now();
  let conn: Connection;
  try { conn = connectionFor(userId, agent, now); } catch (err) { return Promise.reject(err); }
  if (!conn.enabled) {
    return Promise.reject(new AutonomousError('autonomous_off', 'Autonomous agents are switched off in Chrome. Ask the user to switch them on in the Timon extension settings; do not try another route.'));
  }
  if (conn.paused) {
    return Promise.reject(new AutonomousError('paused', 'Timon is paused in Chrome. Ask the user to resume it from the extension.'));
  }
  if (tool === 'javascript_exec' && !conn.javascript) {
    return Promise.reject(new AutonomousError('javascript_off', 'javascript_exec is switched off in the Timon extension settings. Use get_page_text, read_page or find instead.'));
  }
  const targets = [...(listeners.get(conn.tokenId) ?? [])];
  const timeoutMs = opts.timeoutMs ?? AUTONOMOUS_TIMEOUT_MS;
  const id = randomUUID();
  const command: AutonomousCommand = { id, agent, tool, args, deadline: now + timeoutMs };
  return new Promise<AutonomousResult>((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new AutonomousError('timeout', 'Chrome did not answer in time.'));
    }, timeoutMs);
    timer.unref?.();
    pending.set(id, { tokenId: conn.tokenId, resolve, reject, timer });
    for (const push of targets) push(command);
  });
}

// ── The two tools answered here ─────────────────────────────────────────────

/** The profiles of the person, with the one the agent uses marked. Closed ones are listed from what was last seen. */
export function listProfilesText(userId: string, agent: string, now = Date.now()): string {
  const known = knownProfiles(userId);
  if (!known.length) return 'No Chrome profile is paired with Timon. Ask the user to install the Timon extension in Chrome and pair it.';
  const choice = chosenProfile(userId, agent);
  const current = choice ?? liveConnections(userId, now)[0]?.tokenId ?? null;
  const lines = known.map((k) => {
    const on = liveOf(k.tokenId, now) !== null;
    return `${k.tokenId === current ? '*' : ' '} ${label(k)} — ${on ? 'connected' : 'not connected (Chrome closed or extension not running)'}`;
  });
  return `${lines.join('\n')}\n\n* = profile you use. switch_profile selects a connected profile; Timon cannot open a closed one.`;
}

/** Chooses the profile an agent works in from now on, remembered across its conversations. */
export function switchProfile(userId: string, agent: string, query: string, now = Date.now()): string {
  const q = query.trim().toLowerCase();
  const matches = knownProfiles(userId).filter((k) => [k.label, k.account].some((v) => v && v.toLowerCase() === q));
  if (matches.length === 0) throw new AutonomousError('unknown_profile', `No profile named "${query}". See list_profiles.`);
  if (matches.length > 1) throw new AutonomousError('ambiguous_profile', `Several profiles match: ${matches.map(label).join('; ')}. Use the account email.`);
  const [profile] = matches;
  if (!liveOf(profile!.tokenId, now)) {
    throw new AutonomousError('profile_not_connected', `${label(profile!)} is not connected: ask the user to open Chrome in that profile. Your previous choice is unchanged.`);
  }
  rememberChoice(userId, agent, profile!.tokenId);
  return `Now using ${label(profile!)}. Tabs from your previous profile stay there.`;
}

/** Test seam: forget everything in memory. */
export function resetAutonomous(): void {
  for (const p of pending.values()) clearTimeout(p.timer);
  pending.clear();
  connections.clear();
  listeners.clear();
}
