/**
 * The ChatGPT accounts a person may open a call on, and what is known of their
 * usage limit: what Timon noted from their missions, and what a refused call
 * was told. Read when a call or the settings ask, never on a timer.
 */
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { schema, timon } from '../timon.js';
import { AUTH_FILE } from './home.js';

export type CodexAccount = {
  /** What a page names it by. Checked against this list again at each start. */
  id: string;
  /** Its name in Timon; `null` for the sign-in of this computer. */
  label: string | null;
  authFile: string;
  /** Its limit is known to be reached. A record: the service may have reopened it since. */
  exhausted: boolean;
  /** Epoch ms, when the service gave it. */
  reopensAt: number | null;
};

/**
 * Every sign-in this person may use, their missions' own first. Someone else's
 * account is never in it, and one removed or no longer granted has left it.
 */
export function codexAccounts(userId: string): CodexAccount[] {
  const { BackendAccountError, ownSignIns, signInFolder } = timon.backends;
  return ownSignIns('codex', userId).flatMap(({ id, name, coolingDown, reopensAt }) => {
    try {
      const dir = signInFolder(id, userId) ?? resolve(process.env.CODEX_AUTH_DIR || join(homedir(), '.codex'));
      return [{ id, label: name, authFile: join(dir, AUTH_FILE), exhausted: coolingDown, reopensAt }];
    } catch (error) {
      // Withdrawn between the two reads.
      if (error instanceof BackendAccountError) return [];
      throw error;
    }
  });
}

const Window = schema((z) => z.object({ usedPercent: z.number(), resetsAt: z.number().positive().nullable().optional() }).nullable().optional());
const RateLimits = schema((z) => z.object({
  ordinaryUsageAllowed: z.boolean().nullable().optional(),
  rateLimits: z.object({ primary: Window(), secondary: Window(), rateLimitReachedType: z.string().nullable().optional() }),
}));

/** `account/rateLimits/read`: whether the account has nothing left, `null` when that is not said; `used`, for the log. */
export function readUsage(answer: unknown): { spent: boolean; used: string } | null {
  const parsed = RateLimits().safeParse(answer);
  if (!parsed.success) return null;
  const { ordinaryUsageAllowed: allowed, rateLimits: { primary, secondary, rateLimitReachedType } } = parsed.data;
  const windows = [primary, secondary].flatMap((window) => (window ? [window.usedPercent] : []));
  return {
    // A full window may still be served, on credits: the service says so itself.
    spent: allowed === false || !!rateLimitReachedType || (allowed !== true && windows.some((used) => used >= 100)),
    used: windows.map((used) => `${Math.round(used)}%`).join(' / ') || 'not said',
  };
}

/** `account/rateLimits/read`: when the account answers again, `null` when that is not said. */
export function readReopening(answer: unknown): number | null {
  const parsed = RateLimits().safeParse(answer);
  if (!parsed.success) return null;
  const { primary, secondary } = parsed.data.rateLimits;
  // Both windows must have room again: the later one decides.
  const full = [primary, secondary].filter((window) => window && window.usedPercent >= 100);
  if (!full.length || full.some((window) => !window?.resetsAt)) return null;
  return Math.max(...full.map((window) => window!.resetsAt! * 1000));
}
