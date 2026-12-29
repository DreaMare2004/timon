/**
 * The landing of Kanban jobs as the daemon answers it
 * (`orchestrator/src/integration-preview.ts`, routes `/api/kanban/landings`):
 * the types, the reads, and the small decisions the island takes on them.
 */
import { refusalText, type JobLinks, type Landing, type LandRequest, type RepairKind } from '@timon/system';
import { apiErrorMessage } from '@timon/ui';

export type {
  CheckStatus, JobLinks, Landing, LandingChecks, LandingRepair, LandingRepairs, LandingState, LandRequest, LinkedIssue, LinkedTodo, RepairKind,
} from '@timon/system';

/** The order a row offers them: a conflict first (the checks do not run on a
 *  branch that does not merge), then the checks, then the review. */
export const REPAIR_KINDS: readonly RepairKind[] = ['conflict', 'checks', 'comments'];

export const NO_LINKS: JobLinks = { todos: [], issues: [], series_id: null, pilot_mission_id: null };

export type PrecheckName =
  | 'branch_name' | 'account' | 'remote_url' | 'target' | 'commits' | 'commit_identity'
  | 'commit_messages' | 'pr_text' | 'private_paths' | 'public_tree' | 'remote_branch';

export type Precheck = { name: PrecheckName; ok: boolean; skipped?: boolean; detail: string };

export type PreviewFile = {
  path: string;
  additions: number | null;
  deletions: number | null;
  binary: boolean;
  patch: string | null;
  patch_truncated: boolean;
};

export type LandingPreview = {
  integration: Landing;
  head_sha: string | null;
  target_sha: string | null;
  problem: string | null;
  commit_count: number;
  commits: Array<{ sha: string; short: string; author: string; subject: string }>;
  commits_truncated: boolean;
  files: PreviewFile[];
  files_truncated: boolean;
  patch_truncated: boolean;
  totals: { files: number; additions: number; deletions: number };
  conflict: { state: 'clean' | 'conflicting' | 'unknown'; files: string[] };
  pull_request: { title: string; body: string } | null;
  prechecks: { ran: true; ready: boolean; checks: Precheck[] } | { ran: false; reason: string };
};

/** How often the island asks for the checks while one of them runs. */
export const CHECKS_REFRESH_MS = 60_000;

export type Answer<T> = { ok: true; value: T } | { ok: false; message: string };

async function answer<T>(res: Response, pick: (body: unknown) => T): Promise<Answer<T>> {
  const body: unknown = await res.json().catch(() => null);
  return res.ok ? { ok: true, value: pick(body) } : { ok: false, message: apiErrorMessage(body, { status: res.status }) };
}

function failure(): { ok: false; message: string } {
  return { ok: false, message: apiErrorMessage(null) };
}

const BASE = '/api/ui/kanban/landings';

export async function listLandings(project: string | null, fetchImpl: typeof fetch = fetch): Promise<Answer<Landing[]>> {
  const query = project ? `?project=${encodeURIComponent(project)}` : '';
  try {
    return await answer(await fetchImpl(`${BASE}${query}`, { cache: 'no-store' }), (b) => (b as { landings?: Landing[] }).landings ?? []);
  } catch {
    return failure();
  }
}

/** One job, with its links: what an idea's badge opens. */
export async function getLanding(id: string, fetchImpl: typeof fetch = fetch): Promise<Answer<Landing>> {
  try {
    const out = await answer(await fetchImpl(`${BASE}/${encodeURIComponent(id)}`, { cache: 'no-store' }), (b) => (b as { landing?: Landing }).landing);
    return out.ok && !out.value ? failure() : out as Answer<Landing>;
  } catch {
    return failure();
  }
}

/** Asks the daemon for the forge's checks; it answers its stored copy when
 *  they were read less than a minute ago. */
export async function refreshLandingChecks(id: string, fetchImpl: typeof fetch = fetch): Promise<Answer<Landing>> {
  try {
    const res = await fetchImpl(`${BASE}/${encodeURIComponent(id)}/checks`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}',
    });
    return await answer(res, (b) => (b as { landing: Landing }).landing);
  } catch {
    return failure();
  }
}

/**
 * Asks the daemon to repair the job's pull request: it reads the forge again,
 * refuses when there is nothing of that kind to fix, and otherwise starts a
 * `code` task on the job's branch. Answers the job with its new counter.
 */
export async function requestLandingRepair(id: string, kind: RepairKind, fetchImpl: typeof fetch = fetch): Promise<Answer<Landing>> {
  try {
    const res = await fetchImpl(`${BASE}/${encodeURIComponent(id)}/repairs`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind }),
    });
    return await answer(res, (b) => (b as { landing: Landing }).landing);
  } catch {
    return failure();
  }
}

/** The daemon's answer to a landing gesture (`orchestrator/src/integration-land.ts`). */
export type LandOutcome =
  | { ok: true; outcome: 'merged' | 'pull_request'; already: boolean; pr_url: string | null; updated: boolean; landing: Landing | null }
  | { ok: false; code: string | null; message: string; files: string[] };

/**
 * Lands a job kept on its branch: merged into its local target in a project
 * that merges locally, its pull request opened in one that lands through pull
 * requests (`title` required there). The daemon refuses a conflict (with its
 * files), a target checked out with changes, a task still running, a caller
 * without `projects:manage`.
 */
export async function landJob(id: string, request: LandRequest = {}, fetchImpl: typeof fetch = fetch): Promise<LandOutcome> {
  try {
    const res = await fetchImpl(`${BASE}/${encodeURIComponent(id)}/land`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(request),
    });
    const body: unknown = await res.json().catch(() => null);
    const b = (body ?? {}) as {
      outcome?: unknown; already?: unknown; pr_url?: unknown; updated?: unknown; landing?: Landing; code?: unknown; files?: unknown;
    };
    if (res.ok) {
      return {
        ok: true,
        outcome: b.outcome === 'pull_request' ? 'pull_request' : 'merged',
        already: b.already === true,
        pr_url: typeof b.pr_url === 'string' ? b.pr_url : null,
        updated: typeof b.updated === 'object' && b.updated !== null,
        landing: b.landing ?? null,
      };
    }
    return {
      ok: false,
      code: typeof b.code === 'string' ? b.code : null,
      message: refusalText(body) ?? apiErrorMessage(body, { status: res.status }),
      files: Array.isArray(b.files) ? b.files.filter((f): f is string => typeof f === 'string') : [],
    };
  } catch {
    return { ok: false, code: null, message: apiErrorMessage(null), files: [] };
  }
}

/** The job merges into a local target: no remote, no pull request. */
export function landsInPlace(landing: Landing): boolean {
  return landing.remote === '';
}

/** The ideas of the job still waiting for its landing. */
export function waitingTodos(landing: Landing): number {
  return (landing.links?.todos ?? []).filter((todo) => todo.status !== 'done').length;
}

export async function previewLanding(id: string, fetchImpl: typeof fetch = fetch): Promise<Answer<LandingPreview>> {
  try {
    const res = await fetchImpl(`${BASE}/${encodeURIComponent(id)}/preview`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}',
    });
    return await answer(res, (b) => b as LandingPreview);
  } catch {
    return failure();
  }
}

/** Open pull requests whose checks should be asked again now. */
export function landingsToRefresh(landings: readonly Landing[]): Landing[] {
  return landings.filter((l) => l.state === 'open' && (l.checks === null || l.checks_running));
}

export type DiffLineKind = 'add' | 'del' | 'hunk' | 'meta' | 'context';

/** How one line of a unified diff is painted. */
export function diffLineKind(line: string): DiffLineKind {
  if (line.startsWith('@@')) return 'hunk';
  if (line.startsWith('+++') || line.startsWith('---') || line.startsWith('diff --git')
    || line.startsWith('index ') || line.startsWith('new file') || line.startsWith('deleted file')
    || line.startsWith('Binary files') || line.startsWith('similarity') || line.startsWith('old mode')
    || line.startsWith('new mode')) return 'meta';
  if (line.startsWith('+')) return 'add';
  if (line.startsWith('-')) return 'del';
  return 'context';
}

/** The lines of a file's patch the reader needs: from the first hunk on. */
export function patchBody(patch: string): string[] {
  const lines = patch.split('\n');
  const first = lines.findIndex((l) => l.startsWith('@@') || l.startsWith('Binary files'));
  return first === -1 ? lines : lines.slice(first);
}

/**
 * The groups of the jobs widget, in the order they show: what calls for a
 * gesture first, then what waits on the forge, then what is not pushed yet,
 * then what the planner kept on its branch until someone lands it, then
 * what landed lately. Groups, not columns: a rail is 300 px wide.
 */
export type LandingGroup = 'attention' | 'review' | 'progress' | 'kept' | 'landed';

export const LANDING_GROUPS: readonly LandingGroup[] = ['attention', 'review', 'progress', 'kept', 'landed'];

/** How long a landed job stays in its group, and a closed one in "attention". */
export const LANDED_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * The group of `landing` at `now`; null once it is old news. An open pull
 * request needs attention when a check fails, it conflicts with its target or
 * a reviewer asked for changes. A pull request closed without its merge
 * needs a decision (reopen it, or drop the job) for a week, then leaves;
 * a kept job's stays, its ideas waiting for the new one.
 */
export function landingGroup(landing: Landing, now: number): LandingGroup | null {
  const recent = now - landing.updated_at <= LANDED_WINDOW_MS;
  switch (landing.state) {
    case 'branch': return landing.kept ? 'kept' : 'progress';
    case 'merged': return recent ? 'landed' : null;
    // A kept job's ideas still wait for it: it stays until it is landed.
    case 'closed': return recent || landing.kept === true ? 'attention' : null;
    case 'open': {
      const checks = landing.checks;
      const failing = !!checks && checks.counts.fail > 0;
      const conflict = landing.conflict === true || checks?.mergeable === 'conflicting';
      return failing || conflict || checks?.review === 'changes_requested' ? 'attention' : 'review';
    }
  }
}

/** The non-empty groups of `landings`, each newest first. */
export function groupLandings(landings: readonly Landing[], now: number): Array<{ group: LandingGroup; landings: Landing[] }> {
  const byGroup = new Map<LandingGroup, Landing[]>();
  for (const landing of landings) {
    const group = landingGroup(landing, now);
    if (!group) continue;
    byGroup.set(group, [...(byGroup.get(group) ?? []), landing]);
  }
  return LANDING_GROUPS
    .filter((group) => byGroup.has(group))
    .map((group) => ({ group, landings: byGroup.get(group)!.sort((a, b) => b.updated_at - a.updated_at) }));
}

/** Whether a person may ask for one more repair now: an open pull request,
 *  none under way, the cap not reached. */
export function canRepair(landing: Landing): boolean {
  const r = landing.repairs;
  return !!r && landing.state === 'open' && r.running === null && r.used < r.max;
}

/** The repairs the forge calls for, in the order a row offers them. */
export function repairsNeeded(landing: Landing): RepairKind[] {
  const needs = landing.state === 'open' ? landing.repairs?.needs ?? [] : [];
  return REPAIR_KINDS.filter((k) => needs.includes(k));
}

/** The repair the row offers as its main action, if one may start now. */
export function mainRepair(landing: Landing): RepairKind | null {
  return canRepair(landing) ? repairsNeeded(landing)[0] ?? null : null;
}

/** Repairs are spent while the forge still asks for one: a person takes the job over. */
export function repairsSpent(landing: Landing): boolean {
  const r = landing.repairs;
  return !!r && r.running === null && r.used >= r.max && repairsNeeded(landing).length > 0;
}

/** A job kept on its branch the landing gesture may take: never landed yet,
 *  or its pull request closed without a merge (the gesture opens a new one). */
export function landable(landing: Landing): boolean {
  return landing.kept === true && (landing.state === 'branch' || landing.state === 'closed');
}

/** The job's pull request is open and its branch holds commits it lacks (a
 *  task integrated afterwards): the landing gesture pushes them to it. */
export function pushable(landing: Landing): boolean {
  return landing.state === 'open' && (landing.ahead ?? 0) > 0;
}

/**
 * How often the list is read again while it shows a kept job: a task merged
 * into its branch announces nothing on the stream, so its "last merge" chip
 * (and the count of tasks still running) would wait for the slow poll.
 */
export const KEPT_REFRESH_MS = 60_000;

/** True when `landings` holds a job whose chips follow its branch: a kept
 *  one, or an open pull request whose branch may get commits. */
export function followsKept(landings: readonly Landing[]): boolean {
  return landings.some((l) => landable(l) || l.state === 'open');
}

/** The row's main action: the landing of a job kept on its branch, the
 *  repair the forge calls for when one may start, the push of new commits to
 *  the open pull request, else the preview while the job has something to
 *  land, its pull request once it is merged or closed (the preview is empty
 *  then). */
export function landingAction(landing: Landing): 'land' | 'repair' | 'push' | 'preview' | 'openPr' {
  if (landable(landing)) return 'land';
  if (mainRepair(landing)) return 'repair';
  if (pushable(landing)) return 'push';
  return (landing.state === 'merged' || landing.state === 'closed') && landing.pr_url ? 'openPr' : 'preview';
}

/** The job of `branch` in `landings`, the latest touched when several remotes
 *  carry one; null when the list no longer has it. */
export function findLanding(landings: readonly Landing[], branch: string): Landing | null {
  return [...landings].filter((l) => l.branch === branch).sort((a, b) => b.updated_at - a.updated_at)[0] ?? null;
}
