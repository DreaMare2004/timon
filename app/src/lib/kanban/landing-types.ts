/**
 * A Kanban job on its way to its target, as the daemon answers it
 * (`orchestrator/src/integration-preview.ts`, routes `/api/kanban/landings`).
 * Types only: `@timon/ui` hands a job to the plugins (`useJobDialog`).
 */

export type LandingState = 'branch' | 'open' | 'merged' | 'closed';
export type CheckStatus = 'pass' | 'fail' | 'pending' | 'skipped';

export type LandingChecks = {
  read_at: number;
  draft: boolean;
  mergeable: 'mergeable' | 'conflicting' | 'unknown';
  review: 'approved' | 'changes_requested' | 'review_required' | null;
  counts: Record<CheckStatus, number>;
  items: Array<{ name: string; status: CheckStatus; url: string | null }>;
  /** Absent from an older daemon. */
  merge_state?: string;
  unresolved_threads?: number | null;
  /** Fields the account or gh could not read: `statusCheckRollup` means the
   *  checks are unknown, not absent. */
  unreadable?: string[];
};

/** What a repair of one of our jobs fixes (`orchestrator/src/landing-repair.ts`). */
export type RepairKind = 'checks' | 'comments' | 'conflict';

export type LandingRepair = {
  id: string;
  kind: RepairKind;
  state: 'running' | 'pushed' | 'unchanged' | 'failed';
  task_id: string;
  head_after: string | null;
  /** The daemon's own wording, in English. */
  error: string | null;
  created_at: number;
  updated_at: number;
};

/** The repairs of a job: the counter and what the forge last said needs one. */
export type LandingRepairs = {
  used: number;
  max: number;
  running: LandingRepair | null;
  last: LandingRepair | null;
  needs: RepairKind[];
};

/** An idea a job carries (`orchestrator/src/forge-links.ts`), among those the reader sees. */
export type LinkedTodo = {
  id: number;
  /** At most 300 characters. */
  text: string;
  status: string;
  progress: string | null;
  project: string | null;
};

/** An issue a job touches. `closes`: the pull request's description says so
 *  (its author's claim); otherwise one of our ideas is linked to it. */
export type LinkedIssue = {
  repo: string;
  number: number;
  url: string | null;
  todo_id: number | null;
  closes: boolean;
};

/** The way back from a job to its ideas, issues and pilot mission. */
export type JobLinks = {
  todos: LinkedTodo[];
  issues: LinkedIssue[];
  series_id: string | null;
  /** The mission piloting the job's series, when the reader may open it. */
  pilot_mission_id: string | null;
};

export type Landing = {
  id: string;
  project: string | null;
  series_id: string | null;
  branch: string;
  remote: string;
  target: string;
  mode: string;
  state: LandingState;
  pr_number: number | null;
  pr_url: string | null;
  head_sha: string | null;
  merge_sha: string | null;
  landed: boolean;
  created_at: number;
  updated_at: number;
  checks: LandingChecks | null;
  conflict: boolean | null;
  checks_running: boolean;
  pr_title: string | null;
  /** Absent from an older daemon. */
  links?: JobLinks;
  /** Absent from an older daemon. */
  repairs?: LandingRepairs;
  /** What the planner chose for the job's end; absent from an older daemon. */
  finish?: 'merge' | 'keep' | null;
  /** The planner kept the job on its branch: it waits for a person to land it. */
  kept?: boolean;
  /** Tasks of a kept job still waiting or running: the daemon refuses to land it meanwhile. */
  under_way?: number;
  /** The latest task of a kept job merged into its branch. */
  last_merge?: { sha: string; at: number } | null;
  /** Commits the branch holds beyond its open pull request, which the landing
   *  gesture pushes to it; null when unknown, absent from an older daemon. */
  ahead?: number | null;
};

/** What a pull request's opening sends; a local merge sends nothing. */
export type LandRequest = { title?: string; body?: string };
