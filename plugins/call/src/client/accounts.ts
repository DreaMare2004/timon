/** On which of an engine's accounts a call opens, and in which order the others are tried. */
import type { AccountChoice, VoiceAccount } from '@timon/system';
import { formatDateTime, formatTime } from '@timon/ui';

/** `id` as the engine takes it. `label`: `null` when there is no choice, so nothing to say of it. */
export type Attempt = { readonly id: string | null; readonly label: string | null };
export type AccountPlan = {
  /** Never empty, each account once. */
  readonly attempts: readonly Attempt[];
  /** The account expected to carry the call: the chosen one, else the usual one. */
  readonly expected: Attempt;
  /** A chosen account the engine no longer offers. */
  readonly gone: AccountChoice | null;
};

const USUAL: Attempt = { id: null, label: null };

/** `listed`: `null` when the engine declares no accounts, or did not say. */
export function planAccounts(listed: readonly VoiceAccount[] | null, chosen: AccountChoice | null): AccountPlan {
  if (!listed) {
    // The engine checks it again: what it refuses is said, never replaced unseen.
    const only = chosen ?? USUAL;
    return { attempts: [only], expected: only, gone: null };
  }
  const mine = chosen && listed.find((account) => account.id === chosen.id);
  const gone = chosen && !mine ? chosen : null;
  if (listed.length < 2) return { attempts: [USUAL], expected: USUAL, gone };
  const expected = mine ?? listed[0]!;
  const ordered = [expected, ...listed.filter((account) => account !== expected)];
  // What is known of a limit may be out of date: such an account comes last, it is not left out.
  const attempts = [...ordered.filter((account) => account.usable), ...ordered.filter((account) => !account.usable)];
  return { attempts: attempts.map(({ id, label }) => ({ id, label })), expected: { id: expected.id, label: expected.label }, gone };
}

/** When the first of them reopens. `null` while one can still answer, or when no time is known. */
export function firstReopening(listed: readonly VoiceAccount[] | null, now = Date.now()): number | null {
  if (!listed?.length || listed.some((account) => account.usable)) return null;
  const times = listed.flatMap(({ reopensAt }) => (reopensAt !== undefined && reopensAt > now ? [reopensAt] : []));
  return times.length ? Math.min(...times) : null;
}

/** The time alone today, with its day otherwise. */
export function whenText(at: number, now = Date.now()): string {
  return new Date(at).toDateString() === new Date(now).toDateString()
    ? formatTime(at)
    : formatDateTime(at, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
}
