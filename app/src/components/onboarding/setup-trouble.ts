/**
 * How loudly the setup conversation offers a way out: pure, so the decision is
 * tested without the page.
 *
 * The step must never trap anyone. A tester's agent had every Timon tool
 * refused (401): no card, no `setup_finish`, the step stayed open, and the
 * first-run gate kept sending every page back to `/setup/agent`. "Skip" only
 * lived on the "assistant unavailable" screen, which a chat that started and
 * then failed never reaches. So the way out is always on screen — quiet while
 * the conversation goes well, prominent as soon as something says it will not.
 */

/** What the chat itself reported (`ChatClient` `onSetupTrouble`). */
export type SetupChatSignal = 'tool_error' | 'interrupted' | 'spawn_failed' | 'ended';

/** The usage limit the AI met, as the daemon says it (`usage_limit`): `resetsAt` in epoch ms when the provider announced it. */
export type SetupLimit = { ai: string; resetsAt: number | null };

export type SetupMissionState = {
  /** `missions.status`: anything but `running` is a conversation that will not answer. */
  status: string | null;
  /** `missionLiveness` of the daemon, when it sent one. */
  liveness?: string | null;
  limit?: SetupLimit | null;
};

/** The mission's `usage_limit`; `null` when it met none, and from a daemon that says nothing of it. */
export function readLimit(raw: unknown): SetupLimit | null {
  const { ai, resets_at: resetsAt } = (raw ?? {}) as { ai?: unknown; resets_at?: unknown };
  return typeof ai === 'string' && ai ? { ai, resetsAt: typeof resetsAt === 'number' ? resetsAt : null } : null;
}

export type SetupTroubleInput = {
  signal: SetupChatSignal | null;
  /** The last status read, `null` until the first poll answered. */
  mission: SetupMissionState | null;
  /** Consecutive polls that got no answer: the daemon or the stream is gone. */
  pollFailures: number;
  /** The agent's first words (or its first card) are on screen. */
  spoke: boolean;
  /** Time since the conversation was put on screen. */
  elapsedMs: number;
  /**
   * This conversation met a usage limit before. The notice it left stays in the thread once the AI
   * answers again: it no longer says the conversation is interrupted, the mission's own state does.
   */
  metLimit?: boolean;
};

export type SetupTroubleReason = 'tool_error' | 'interrupted' | 'ended' | 'silent' | 'disconnected';

export type SetupTrouble =
  | { level: 'quiet' }
  | { level: 'prominent'; reason: SetupTroubleReason; canRestart: boolean }
  | { level: 'prominent'; reason: 'limit'; limit: SetupLimit };

/**
 * The daemon already waits up to 60 s for the first turn before it answers the
 * start request (`FIRST_TURN_MS`); this is on top of that, once the chat shows.
 */
export const SILENT_AFTER_MS = 30_000;
/** Two polls in a row without an answer (5 s): one lost request is not an outage. */
export const DISCONNECTED_AFTER = 2;

function missionDead(mission: SetupMissionState | null): boolean {
  if (!mission) return false;
  if (mission.status !== null && mission.status !== 'running') return true;
  return mission.liveness === 'ended' || mission.liveness === 'interrupted';
}

export function setupTrouble(input: SetupTroubleInput): SetupTrouble {
  // Before a dead mission: the conversation is whole, and goes on with the same AI later or starts over with another now.
  if (input.mission?.limit) return { level: 'prominent', reason: 'limit', limit: input.mission.limit };
  // Then a dead mission: it is the only case where starting over helps.
  if (missionDead(input.mission) || input.signal === 'ended' || input.signal === 'spawn_failed') {
    return { level: 'prominent', reason: input.signal === 'spawn_failed' ? 'interrupted' : 'ended', canRestart: true };
  }
  if (input.signal === 'tool_error') return { level: 'prominent', reason: 'tool_error', canRestart: false };
  if (input.signal === 'interrupted' && !input.metLimit) return { level: 'prominent', reason: 'interrupted', canRestart: false };
  if (input.pollFailures >= DISCONNECTED_AFTER) return { level: 'prominent', reason: 'disconnected', canRestart: false };
  if (!input.spoke && input.elapsedMs >= SILENT_AFTER_MS) return { level: 'prominent', reason: 'silent', canRestart: false };
  return { level: 'quiet' };
}

/** A tool answer that says the agent cannot act: an error, or an HTTP refusal it got as text. */
const REFUSAL = /\b(401|403)\b|unauthori[sz]ed|forbidden/i;

/**
 * Asking, delivering and ending: with one of them refused, the welcome cannot
 * end by itself. Matched on the last part of the name, whose prefix is the
 * harness's (`mcp__timon__setup_finish`, `timon_setup_finish`, `timon/setup_finish`).
 */
const VITAL_TOOLS = /(?:^|[^a-z])(?:question|ask_user|chat_post_message|setup_set_soul|setup_finish)$/;

/**
 * What a question brings back holds the person's own words, or the options they
 * picked: "explain the 403 error of my site" is an answer, not a refusal. Some
 * harnesses hand the result over still escaped, hence the optional backslash.
 */
const ASKING_TOOLS = /(?:^|[^a-z])(?:question|ask_user)$/;
const ANSWERS = /\\?"answers\\?"\s*:/;

function refused(tool: ToolLike): boolean {
  if (!tool.result) return false;
  if (tool.result.isError) return true;
  if (tool.name && ASKING_TOOLS.test(tool.name) && ANSWERS.test(tool.result.text)) return false;
  return REFUSAL.test(tool.result.text);
}

type ToolLike = { name?: string; result?: { text: string; isError: boolean } };
type MessageLike = { role: string; tools?: ToolLike[] };

/**
 * Reads the conversation for a failure the agent will not get past alone.
 *
 * Only the tools the welcome cannot do without count (`VITAL_TOOLS`): its first
 * result is real work, where a file that is not there, a folder typed wrong or
 * a search result quoting a "403" is ordinary, and the agent goes on. A call
 * with no name counts too: nothing says it is not one of them. A notice is what
 * the chat writes for an interrupted turn, a CLI that never started or a replay
 * given up on.
 */
export function chatTroubleSignal(messages: readonly MessageLike[]): SetupChatSignal | null {
  let signal: SetupChatSignal | null = null;
  for (const m of messages) {
    if (m.role === 'notice') signal = signal ?? 'interrupted';
    for (const tool of m.tools ?? []) {
      if (tool.name && !VITAL_TOOLS.test(tool.name)) continue;
      if (refused(tool)) return 'tool_error';
    }
  }
  return signal;
}
