import { instanceId } from './service.js';
/** A public health response must name both the product and the data directory.
 *  Authentication errors, redirects and old unidentified daemons are inconclusive. */

export type Identity = 'timon' | 'foreign';

export type HealthResult =
  /** `packaged` is absent before 0.1.6: unknown, never read as "not packaged". */
  | { ok: true; status: number; identity: Identity; instance?: string; updatePending?: boolean; packaged?: boolean }
  | { ok: false; status: number | null; error?: string };

/** The daemon's own id, as `plugins-bundled/http/routes.ts` publishes it. */
export const SERVICE_ID = 'timon';

async function identify(res: Response): Promise<{ identity: Identity; instance?: string; updatePending?: boolean; packaged?: boolean }> {
  if (!res.ok) return { identity: 'foreign' };
  try {
    const body = await res.json() as { service?: unknown; instance?: unknown; status?: unknown; packaged?: unknown } | null;
    if (body?.service !== SERVICE_ID) return { identity: 'foreign' };
    return { identity: 'timon', ...(body.status === 'update_pending' ? { updatePending: true } : {}), ...(typeof body.instance === 'string' ? { instance: body.instance } : {}),
      ...(typeof body.packaged === 'boolean' ? { packaged: body.packaged } : {}) };
  } catch { return { identity: 'foreign' }; }
}

/**
 * Why a probe got nothing, in words a log reader can act on. `fetch` says
 * "fetch failed" for every network error and hides the cause in `cause.code`;
 * a tester's log then reads the same whether nothing listens or a daemon
 * holds the port without replying (Windows, 21/10/2026: five exchanges to
 * tell the two apart). Kept with the diagnostic's copy in
 * `orchestrator/src/host/diagnostic-report.ts` — two packages, same wording.
 */
export function probeFailureReason(e: unknown): string {
  const error = e as { name?: string; message?: string; cause?: { code?: string; message?: string; errors?: { code?: string }[] } } | null;
  if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
    return 'connected, but no reply in time: the daemon is still starting, or busy';
  }
  // `localhost` resolves to two addresses: undici then wraps both failures in
  // an AggregateError whose own `code` is empty.
  const cause = error?.cause;
  const code = cause?.code ?? cause?.errors?.find((inner) => inner?.code)?.code
    ?? /\b(E[A-Z]{3,})\b/.exec(cause?.message ?? '')?.[1];
  if (code === 'ECONNREFUSED') return 'connection refused: nothing listens on the port';
  if (code === 'ECONNRESET') return 'connection reset: the daemon closed it without replying';
  if (code) return `${code}: ${error?.message ?? ''}`.trim();
  return error?.message ?? 'unknown';
}

/** One-shot probe. Never throws: a dead daemon is an expected state here. */
export async function probeHealth(origin: string, timeoutMs = 1500): Promise<HealthResult> {
  const signal = AbortSignal.timeout(timeoutMs);
  try {
    const res = await fetch(`${origin}/api/health`, { signal, redirect: 'manual' });
    return { ok: true, status: res.status, ...await identify(res) };
  } catch (e) {
    return { ok: false, status: null, error: probeFailureReason(e) };
  }
}

/** Answered, and answered as Timon. */
export function isTimon(result: HealthResult, home?: string): boolean {
  return result.ok && result.identity === 'timon' && (home === undefined || result.instance === instanceId(home));
}

/** Clock seams of the waits below: tests run them on a fake clock. */
export type HealthClock = { now: () => number; sleep: (ms: number) => Promise<void> };
const realClock: HealthClock = { now: () => Date.now(), sleep: (ms) => new Promise<void>((resolve) => setTimeout(resolve, ms)) };

/** Something answered, without naming itself as Timon. */
export function unidentified(result: HealthResult): boolean {
  return result.ok && result.identity === 'foreign';
}

/**
 * Pauses between the probes that check an unidentified answer again: about
 * 7 s in all. A daemon restarting answers 404 while its routes mount, then
 * refuses connections for a moment, then names itself (28/11/2026: the
 * desktop opened in the same second as a `systemctl restart` and told the
 * user to change the daemon's port).
 */
export const FOREIGN_RECHECK_DELAYS_MS: readonly number[] = [300, 600, 1200, 2400, 2400];
/** Unidentified answers in a row, spread over at least `FOREIGN_MIN_SPAN_MS`, that make the port taken. */
export const FOREIGN_STREAK = 3;
export const FOREIGN_MIN_SPAN_MS = 3000;

/**
 * Whether an unidentified answer really is another service. Anything else
 * (Timon, of this home or another, or no answer) comes back untouched. An
 * unidentified one is probed again with a backoff: Timon answering wins at
 * once; a refused connection breaks the streak (a daemon between two lives);
 * the port is called taken only after `FOREIGN_STREAK` unidentified answers
 * in a row over `FOREIGN_MIN_SPAN_MS`. When the schedule runs out first, the
 * last answer stands, a refusal included: the caller then starts a daemon.
 */
export async function confirmForeign(
  first: HealthResult,
  probe: () => Promise<HealthResult>,
  opts: { clock?: HealthClock; delaysMs?: readonly number[]; streak?: number; minSpanMs?: number } = {},
): Promise<HealthResult> {
  if (!unidentified(first)) return first;
  const clock = opts.clock ?? realClock;
  const needed = opts.streak ?? FOREIGN_STREAK;
  const minSpan = opts.minSpanMs ?? FOREIGN_MIN_SPAN_MS;
  let last = first;
  let streak = 1;
  let streakStart = clock.now();
  for (const delay of opts.delaysMs ?? FOREIGN_RECHECK_DELAYS_MS) {
    if (streak >= needed && clock.now() - streakStart >= minSpan) return last;
    await clock.sleep(delay);
    last = await probe();
    if (!last.ok) { streak = 0; continue; }
    if (!unidentified(last)) return last;
    if (streak === 0) streakStart = clock.now();
    streak += 1;
  }
  return last;
}

/**
 * Polls until the daemon answers or the budget runs out. Used by the embedded
 * mode (§5.2) after spawning the daemon, and by the tray to refresh its state.
 */
export async function waitForHealth(
  origin: string,
  budgetMs: number,
  intervalMs = 300,
): Promise<HealthResult> {
  const deadline = Date.now() + budgetMs;
  const probe = () => probeHealth(origin, Math.min(1500, intervalMs * 4));
  let last: HealthResult = { ok: false, status: null, error: 'not probed' };
  for (;;) {
    // A daemon still mounting its routes answers 404: checked again before it
    // counts. A foreign server will not become Timon by waiting; the caller
    // decides what to say about it.
    last = await confirmForeign(await probe(), probe);
    if (last.ok) return last;
    if (Date.now() + intervalMs >= deadline) return last;
    await new Promise((r) => setTimeout(r, intervalMs));
  }
}
