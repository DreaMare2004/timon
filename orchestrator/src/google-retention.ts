/**
 * The 30-day rule of the Google Workspace AI Tools Addendum, and the sweep
 * that finishes what a disconnect or a retention pass had to leave for later
 * (docs/ADR-GOOGLE-AGENTS-CONNECTOR.md §6).
 *
 *  - Daily: every Google result whose mark expired is erased (`google-purge.ts`), in
 *    the missions of the touch ledger that read an account long enough ago for
 *    one to have expired; a ledger row with nothing left to expire goes.
 *    Plugins get `google.retention.due` per account with the cutoff, and drop
 *    their own derived data read before it. `TIMON_GOOGLE_RETENTION_DAYS`
 *    shortens the delay, never lengthens it.
 *  - Hourly: the files of a mission that was running when its content was
 *    erased (its CLI's session, its scratch) go once it stopped, and the
 *    revocations Google could not be reached for are retried.
 * A running mission's content is erased in the database like any other's:
 * only its files wait.
 */
import { googleRetentionMs, googleTouches, deleteGoogleTouch, setGoogleTouchPurgePending } from './google-content.js';
import { listGoogleAccounts } from './plugins-bundled/google-connector/accounts.js';
import { isRunning } from './agent.js';
import { emitGoogleRetentionDue } from './google-events.js';
import {
  addPurgeCounts, defaultSessionRoots, emptyPurgeCounts, purgeGoogleContent, purgeMissionFiles,
  type GooglePurgeCounts, type GooglePurgeDeps,
} from './google-purge.js';
import { retryGoogleRevocations } from './google-revocations.js';

export const defaultPurgeDeps: GooglePurgeDeps = { isRunning, sessionRoots: defaultSessionRoots };

export type GoogleRetentionOutcome = { counts: GooglePurgeCounts; ledger_dropped: number; accounts: number };

/** One retention pass. Never throws on one mission: a failure is logged and the next one runs. */
export function runGoogleRetention(now: number = Date.now(), deps: GooglePurgeDeps = defaultPurgeDeps): GoogleRetentionOutcome {
  const cutoff = now - googleRetentionMs();
  const counts = emptyPurgeCounts();
  const rows = googleTouches();
  const due = new Map<string, string[]>();
  for (const row of rows) {
    if (!row.mission_id || row.first_touch_at > cutoff) continue;
    const list = due.get(row.account) ?? [];
    list.push(row.mission_id);
    due.set(row.account, list);
  }
  const pending = new Set<string>();
  const failed = new Set<string>();
  for (const [account, missions] of due) {
    try {
      const done = purgeGoogleContent(missions, { account, expiredBy: now, reason: 'retention', now }, deps);
      addPurgeCounts(counts, done.counts);
      for (const id of done.pending) pending.add(id);
    } catch (err) {
      failed.add(account);
      console.warn(`[google-connector] retention of account ${account} failed: ${(err as Error).message}`);
    }
  }
  let dropped = 0;
  for (const row of rows) {
    if (row.mission_id && pending.has(row.mission_id)) {
      setGoogleTouchPurgePending(row.account, row.holder, true);
      continue;
    }
    // Everything it read has now expired and been erased.
    if (row.last_touch_at <= cutoff && !row.purge_pending && !failed.has(row.account)) {
      deleteGoogleTouch(row.account, row.holder);
      dropped++;
    }
  }
  const accounts = new Set([...listGoogleAccounts().map((a) => a.id), ...rows.map((r) => r.account)]);
  for (const account of accounts) emitGoogleRetentionDue({ account, cutoff });
  if (counts.results || dropped) {
    console.log(`[google-connector] retention: ${counts.results} Google result(s) erased in ${counts.missions} mission(s), ${dropped} ledger row(s) closed`);
  }
  return { counts, ledger_dropped: dropped, accounts: accounts.size };
}

/**
 * Finishes the purges left pending: the files of missions that no longer run.
 * The row then goes when its account is gone or everything it read expired;
 * otherwise it stays, for the next expiries.
 */
export function finishPendingGooglePurges(now: number = Date.now(), deps: GooglePurgeDeps = defaultPurgeDeps): number {
  const cutoff = now - googleRetentionMs();
  const connected = new Set(listGoogleAccounts().map((a) => a.id));
  let finished = 0;
  for (const row of googleTouches()) {
    if (!row.purge_pending || !row.mission_id || deps.isRunning(row.mission_id)) continue;
    try {
      purgeMissionFiles(row.mission_id, deps);
    } catch (err) {
      console.warn(`[google-connector] files of mission ${row.mission_id} not purged yet: ${(err as Error).message}`);
      continue;
    }
    finished++;
    if (!connected.has(row.account) || row.last_touch_at <= cutoff) deleteGoogleTouch(row.account, row.holder);
    else setGoogleTouchPurgePending(row.account, row.holder, false);
  }
  return finished;
}

const HOUR = 3_600_000;

/** Starts the sweep: once shortly after boot, hourly after that, the retention once a day. Returns what stops it. */
export function startGoogleRetention(): () => void {
  let lastRetentionDay = '';
  let running = false;
  const tick = async (): Promise<void> => {
    if (running) return;
    running = true;
    try {
      const d = new Date();
      const day = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      if (day !== lastRetentionDay) {
        lastRetentionDay = day;
        runGoogleRetention();
      }
      finishPendingGooglePurges();
      await retryGoogleRevocations();
    } catch (err) {
      console.warn(`[google-connector] sweep failed: ${(err as Error).message}`);
    } finally {
      running = false;
    }
  };
  const first = setTimeout(() => { void tick(); }, 60_000);
  const timer = setInterval(() => { void tick(); }, HOUR);
  first.unref?.();
  timer.unref?.();
  return () => { clearTimeout(first); clearInterval(timer); };
}
