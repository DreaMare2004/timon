/**
 * Live re-check of a sidelined backend, BEFORE a spawn is refused.
 *
 * WHY (tester incident, macOS, 0.1.5-rc.8, 2026-10-18). A codex turn ended on a
 * usage-limit sentence at 15:26; `backend_cooldowns` estimated the reopening at
 * "now + 5 h" (a textual hit carries no time) and every spawn until 20:26 was
 * refused — while the LLM Quota widget, which asks the provider, showed the
 * account green after its real reset. The registry was being trusted as the
 * truth; it is only a record of the last failure.
 *
 * Rule (decision of 2026-10-18): a recorded exclusion never decides on its own
 * whether an LLM call may start. Before each spawn the backend is re-tested:
 *
 *   1. for a QUOTA exclusion, the account's usage probe (`getBackendUsage`, the
 *      same one the widget reads) decides — a full window keeps the refusal and
 *      replaces the estimate with the provider's reset time; no full window
 *      lifts the exclusion;
 *   2. with no answer to read (no probe for this backend, probe down, not
 *      signed in) and for the two other families (402 without credit, circuit
 *      breaker), the spawn itself is the test: ONE attempt per backend per
 *      `RECHECK_INTERVAL_MS`. A turn that succeeds lifts the exclusion
 *      (`clearBackendCooldown` in agent.ts), a new failure records it again.
 *
 * The interval is also how long the failure that recorded the exclusion stays
 * the freshest evidence there is: probes cache their answer (up to 2 min for
 * copilot), so a reading taken in that window may predate the failure itself.
 * Without that bound, the night of 2026-08-22 (36 turns into a dry backend in a
 * row) would come back, one spawn per minute.
 */
import { dbApi } from './db.js';
import { asBackendName, getBackend, type BackendName } from './backends/index.js';
import type { AccountUsage } from './backends/types.js';
import { quotaGroupOf } from './backends/quota-groups.js';
import { getBackendUsage } from './usage.js';
import { messageTime } from './message-dates.js';

/** Minimum gap between two real tests of the same sidelined backend. */
export const RECHECK_INTERVAL_MS = 2 * 60_000;

/** A probe slower than this answers nothing: the spawn path must not hang on
 *  a provider endpoint (copilot spawns its CLI to answer). */
const PROBE_TIMEOUT_MS = 10_000;

/** What a test is about: a whole backend, or one quota group of its account. The
 *  maps below are keyed by it, so the groups of one account never share a slot. */
const testKey = (name: BackendName, group: string | null): string => (group ? `${name}\u0000${group}` : name);

/** Last trial spawn allowed per `testKey`, in ms epoch. In memory on purpose: a
 *  restart that forgets it costs one extra attempt, nothing more. */
const lastTrial = new Map<string, number>();

/** Probe running per `testKey`: a spawn and the sweep asking at the same moment
 *  share one request instead of hitting the provider twice. */
const inflight = new Map<string, Promise<UsageVerdict | null>>();

/** Last probe started per `testKey`, whoever asked. Only the sweep reads it: a
 *  spawn keeps its own rule (a probe with no answer leaves room for a trial). */
const lastProbe = new Map<string, number>();

/** A full window, and when it reopens. */
type Dry = { resetsAt: number; window: string };

export type UsageVerdict =
  | { state: 'open' }
  | ({ state: 'dry' } & Dry);

/**
 * Whether the account can still be served past a full window: billed overage
 * switched on, and not itself at its monthly cap. The balance behind it is not
 * reported, so this says "may", never "will".
 */
function overageAvailable(extra: AccountUsage['extra']): boolean {
  if (!extra?.is_enabled) return false;
  if (extra.utilization >= 100) return false;
  // No cap (absent or zero) means the provider sets no monthly ceiling.
  return !(extra.monthly_limit > 0 && extra.used_credits >= extra.monthly_limit);
}

/**
 * What a usage reading says about the quota, or null when it says nothing
 * (no window reported). A window counts as full at 100 % with a reset still
 * ahead; the latest such reset is when the account reopens.
 *
 * A full window with no reset time says nothing either: it is not open, and
 * there is no instant to sideline the account until. The caller then falls back
 * to a trial spawn, as with a probe that gave no answer.
 *
 * A full window on an account whose billed overage is available also says
 * nothing: the provider may serve the next turn from that credit, and only a
 * spawn can tell. Calling it dry kept an account that had just bought credit
 * sidelined until its window reopened.
 *
 * `group` names a quota group to judge alone: a window of another group is then
 * ignored, so one dry group never dries the account's other reserves. A window
 * with NO group speaks for the whole account and still counts.
 *
 * Without a group, the verdict is the account's: one group with quota left is
 * enough to keep it open, so it is dry only once EVERY group is, and until the
 * first of them reopens. A full window with no group still dries it alone.
 */
export function usageVerdict(usage: AccountUsage, now = Date.now(), group?: string | null): UsageVerdict | null {
  /** What the windows of one group say together; the key `null` is the whole account's. */
  const reserves = new Map<string | null, { undatedFull: boolean; dry: Dry | null }>();
  for (const [window, w] of Object.entries(usage.windows)) {
    if (!w) continue;
    const key = w.group || null;
    if (group && key && key !== group) continue;
    const reserve = reserves.get(key) ?? { undatedFull: false, dry: null };
    reserves.set(key, reserve);
    if (w.utilization >= 100 && w.resets_at === null) reserve.undatedFull = true;
    const resetsAt = w.resets_at ? Date.parse(w.resets_at) : Number.NaN;
    if (w.utilization < 100 || !Number.isFinite(resetsAt) || resetsAt <= now) continue;
    if (!reserve.dry || resetsAt > reserve.dry.resetsAt) reserve.dry = { resetsAt, window };
  }
  if (reserves.size === 0) return null;
  const account = reserves.get(null);
  reserves.delete(null);
  const groups = [...reserves.values()];

  const dryGroups = groups.flatMap(({ dry }) => (dry ? [dry] : []));
  const firstToReopen = dryGroups.length === groups.length
    ? dryGroups.sort((a, b) => a.resetsAt - b.resetsAt)[0]
    : undefined;
  // Closed on both counts: the later one is when a turn can go through again.
  const [dry] = [account?.dry, firstToReopen]
    .filter((d): d is Dry => !!d)
    .sort((a, b) => b.resetsAt - a.resetsAt);
  if (dry) return overageAvailable(usage.extra) ? null : { state: 'dry', ...dry };

  if (account?.undatedFull) return null;
  const open = groups.length === 0 || groups.some((g) => !g.dry && !g.undatedFull);
  return open ? { state: 'open' } : null;
}

type Probe = (backend: BackendName, group: string | null) => Promise<UsageVerdict | null>;

async function probeUsage(backend: BackendName, group: string | null): Promise<UsageVerdict | null> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), PROBE_TIMEOUT_MS);
    timer.unref();
  });
  try {
    const report = await Promise.race([getBackendUsage(backend), timeout]);
    if (!report || !report.supported || !report.connected) return null;
    return usageVerdict(report.usage, undefined, group);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

let probe: Probe = probeUsage;

/** One in-flight probe per (backend, group), so a spawn and the sweep asking for
 *  the same reserve share one request instead of hitting the provider twice. */
function probeOnce(name: BackendName, group: string | null): Promise<UsageVerdict | null> {
  const key = testKey(name, group);
  const running = inflight.get(key);
  if (running) return running;
  lastProbe.set(key, Date.now());
  const pending = probe(name, group).catch(() => null).finally(() => inflight.delete(key));
  inflight.set(key, pending);
  return pending;
}

/** Test seam: replaces the usage probe; `null` restores the real one. */
export function setUsageProbeForTest(fn: Probe | null): void {
  probe = fn ?? probeUsage;
  lastTrial.clear();
  lastProbe.clear();
  inflight.clear();
}

/** What re-testing one exclusion found: nothing left to hold a spawn back, a quota
 *  still closed, or no answer at all, which only a trial spawn can give. */
type Standing = 'open' | 'dry' | 'untested';

/**
 * True when `backend` must NOT be spawned right now — the only question a
 * spawn path may ask about a sidelined backend.
 *
 * A whole-backend exclusion (402, circuit breaker, sign-in, a limit nobody could
 * place in a group) refuses every model. Past it, `model`, when known, adds its
 * own quota group: a dry group refuses only that group, the account's other
 * reserves keep serving. Same order as `isBackendCoolingDownFor`.
 *
 * `claimTrial`: the caller is the spawn itself (`spawnTurn`, a message to a
 * live session) and takes the trial slot when it goes ahead without a probe
 * answer. An upstream router (dispatcher, wake) passes false: it only decides
 * whether to redirect, and the spawn it leads to claims the slot.
 */
export async function backendStillDry(
  backend: string | null | undefined,
  opts: { claimTrial: boolean; welcomeRetry?: boolean },
  model?: string | null,
): Promise<boolean> {
  const name = asBackendName(backend);
  if (!name) return false;
  const account = await accountStanding(name, opts.welcomeRetry);
  if (account === 'dry') return true;
  const group = quotaGroupOf(name, model);
  const reserve = group ? await groupStanding(name, group, opts.welcomeRetry) : 'open';
  if (reserve === 'dry') return true;
  if (!opts.claimTrial) return false;

  // Claimed only once both let the spawn go: a slot taken for a spawn the other
  // one refuses would hold the next two minutes for nothing.
  const untested: string[] = [];
  if (account === 'untested') untested.push(testKey(name, null));
  if (reserve === 'untested') untested.push(testKey(name, group));
  if (untested.length === 0) return false;
  // Spawns that waited on the same probe all reach here: the first one takes the trial.
  const now = Date.now();
  if (untested.some((key) => now - (lastTrial.get(key) ?? 0) < RECHECK_INTERVAL_MS)) return true;
  for (const key of untested) lastTrial.set(key, now);
  console.log(
    `[fallback] backend ${name}${reserve === 'untested' ? ` group ${group}` : ''}: `
    + 'sidelined, nothing to ask — this spawn is the test',
  );
  return false;
}

/** Re-tests the exclusion of the whole backend, if there is one. */
async function accountStanding(name: BackendName, welcomeRetry?: boolean): Promise<Standing> {
  const row = dbApi.getBackendCooldown(name);
  if (!row) return 'open';
  const now = Date.now();
  if (row.until <= now) {
    dbApi.clearBackendCooldown(name);
    return 'open';
  }
  // A click can test an estimate without taking the automatic trial slot.
  // All other failures keep their usual probe or trial after the interval.
  if (welcomeRetry && row.kind === 'rate_limit' && !row.exact) return 'open';
  if (now - Math.max(row.noted_at, lastTrial.get(testKey(name, null)) ?? 0) < RECHECK_INTERVAL_MS) return 'dry';

  if (row.kind === 'rate_limit') {
    const verdict = await probeOnce(name, null);
    // The registry may have moved while the probe ran: a turn that succeeded
    // cleared it, or a fresh failure re-recorded it. Its newest state wins.
    const current = dbApi.getBackendCooldown(name);
    if (!current) return 'open';
    if (current.noted_at !== row.noted_at) return current.until > Date.now() ? 'dry' : 'open';
    if (verdict?.state === 'open') {
      dbApi.clearBackendCooldown(name);
      console.log(`[fallback] backend ${name}: usage probe shows its quota open — exclusion lifted`);
      return 'open';
    }
    if (verdict?.state === 'dry') {
      // Kept for display: the provider's reset time replaces the estimate.
      dbApi.setBackendCooldown(name, verdict.resetsAt, verdict.window, true, 'rate_limit');
      console.warn(
        `[fallback] backend ${name}: usage probe confirms ${verdict.window} full ` +
        `— sidelined until ${messageTime(verdict.resetsAt)}`,
      );
      return 'dry';
    }
  }
  return 'untested';
}

/** The group twin of `accountStanding`: a quota exclusion on ONE reserve of an
 *  account, always a quota window. */
async function groupStanding(name: BackendName, group: string, welcomeRetry?: boolean): Promise<Standing> {
  const row = dbApi.getBackendGroupCooldown(name, group);
  if (!row) return 'open';
  const now = Date.now();
  if (row.until <= now) {
    dbApi.clearBackendGroupCooldown(name, group);
    return 'open';
  }
  if (welcomeRetry && !row.exact) return 'open';
  if (now - Math.max(row.noted_at, lastTrial.get(testKey(name, group)) ?? 0) < RECHECK_INTERVAL_MS) return 'dry';

  const verdict = await probeOnce(name, group);
  // The registry may have moved while the probe ran: a turn that succeeded
  // cleared it, or a fresh failure re-recorded it. Its newest state wins.
  const current = dbApi.getBackendGroupCooldown(name, group);
  if (!current) return 'open';
  if (current.noted_at !== row.noted_at) return current.until > Date.now() ? 'dry' : 'open';
  if (verdict?.state === 'open') {
    dbApi.clearBackendGroupCooldown(name, group);
    console.log(`[fallback] backend ${name} group ${group}: usage probe shows its quota open — exclusion lifted`);
    return 'open';
  }
  if (verdict?.state === 'dry') {
    // Kept for display: the provider's reset time replaces the estimate.
    dbApi.setBackendGroupCooldown(name, group, verdict.resetsAt, verdict.window, true);
    console.warn(
      `[fallback] backend ${name} group ${group}: usage probe confirms ${verdict.window} full ` +
      `— sidelined until ${messageTime(verdict.resetsAt)}`,
    );
    return 'dry';
  }
  return 'untested';
}

/** Gap between two sweeps of the quota exclusions. */
export const SWEEP_INTERVAL_MS = 3 * 60_000;

/** Probes run at once by a sweep: twenty accounts out of quota must not open
 *  twenty provider requests (copilot spawns its CLI to answer). */
const SWEEP_CONCURRENCY = 2;

/** Whether `name` has a usage probe to ask. Without one, only a spawn can test
 *  the backend, and the sweep has no spawn to offer. */
function hasUsageProbe(name: BackendName): boolean {
  try {
    return typeof getBackend(name).accountUsage === 'function';
  } catch {
    return false;
  }
}

let sweeping: Promise<void> | null = null;

/**
 * Re-tests every quota exclusion against its usage probe, with no spawn
 * needed (TIM-0122). The re-check above only runs when something is about to
 * start on the backend: an account nobody picks — precisely because it shows
 * "Out of quota" — kept its estimated 5 h exclusion while the quota widget,
 * reading the same probe, showed it open.
 *
 * Quota groups included, each on its own clock: one group's probe must not
 * silence the next. Of the whole-backend rows, only `rate_limit` ones: a 402 or
 * an open breaker are not settled by a usage window (cf. `accountStanding`). A sweep that is still running when the next
 * one is due is joined, not doubled.
 */
export function sweepQuotaCooldowns(): Promise<void> {
  sweeping ??= runSweep().finally(() => { sweeping = null; });
  return sweeping;
}

async function runSweep(): Promise<void> {
  const now = Date.now();
  const due: { name: BackendName; group: string | null }[] = [];
  const consider = (row: { backend: string; until: number; noted_at: number }, group: string | null): void => {
    if (row.until <= now) return;
    const name = asBackendName(row.backend);
    if (!name || !hasUsageProbe(name)) return;
    if (now - Math.max(row.noted_at, lastProbe.get(testKey(name, group)) ?? 0) < RECHECK_INTERVAL_MS) return;
    due.push({ name, group });
  };
  for (const row of dbApi.listBackendCooldowns()) if (row.kind === 'rate_limit') consider(row, null);
  for (const row of dbApi.listBackendGroupCooldowns()) consider(row, row.quota_group);
  const worker = async (): Promise<void> => {
    for (let next = due.shift(); next; next = due.shift()) {
      const { name, group } = next;
      try {
        await (group ? groupStanding(name, group) : accountStanding(name));
      } catch (err) {
        console.warn(`[fallback] backend ${name}${group ? ` group ${group}` : ''}: quota re-check failed: ${(err as Error).message}`);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(SWEEP_CONCURRENCY, due.length) }, worker));
}

/** Starts the periodic sweep; returns its stop. Owned by `@timon/backends`. */
export function startQuotaRecheckSweep(intervalMs = SWEEP_INTERVAL_MS): () => void {
  const timer = setInterval(() => { void sweepQuotaCooldowns(); }, intervalMs);
  timer.unref();
  return () => clearInterval(timer);
}
