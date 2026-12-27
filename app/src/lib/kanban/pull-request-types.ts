/**
 * A pull request of the "Open pull requests" widget, as the daemon answers it
 * (`GET /api/projects/:slug/pull-requests`), and the gestures a person has on
 * it. Types only: `@timon/ui` hands them to the plugins (`usePullRequestDialog`).
 */
import type { JobLinks } from './landing-types';

/** Why no one here may write a contributor's branch (`branchGestures`). */
export type BranchLock = 'not_allowed' | 'fork_deleted';

/** What the pull request list says may be done about a branch (`branchGestures`). */
export type BranchGestures = {
  update_branch: boolean;
  ask_contributor: boolean;
  resolve_conflict: boolean;
  /** Absent from an older daemon. */
  locked?: BranchLock | null;
};

export type ReviewVerdict = 'mergeable' | 'changes_requested' | 'reject' | 'product_decision';
export type ReviewState = 'draft' | 'running' | 'done' | 'failed';

export type PullReview = {
  id: string;
  number: number;
  state: ReviewState;
  agent: string;
  verdict: ReviewVerdict | null;
  report: string | null;
  mission_id: string | null;
  pr_updated_at: string | null;
  updated_at: number;
};

/** The way back from a pull request (`forge-links.ts`): our job behind it, when the reader sees it. */
export type PullRequestLinks = JobLinks & { job_id: string | null };

export type PullRequestItem = {
  number: number;
  title: string;
  author: string | null;
  url: string;
  isDraft: boolean;
  updatedAt: string;
  headOwner: string | null;
  external: boolean;
  review: PullReview | null;
  /** Absent from an older daemon. */
  links?: PullRequestLinks;
  /** How GitHub sees the branch against its base (`dirty`: in conflict, `behind`); absent from an older daemon. */
  mergeStateStatus?: string;
  /** What the person may do about the branch (`forge-branch-update.ts`); absent from an older daemon. */
  gestures?: BranchGestures;
};

/** A gesture on a pull request, from its row's menu or from its window. */
export type PullActionId = 'resolveConflict' | 'updateBranch' | 'review' | 'report' | 'askContributor' | 'comment' | 'forge';

/** A branch gesture that runs a moment before its dialog opens. */
export type PullBranchWork = 'updateBranch' | 'askContributor';

/** Why a gesture shows greyed rather than not at all: a person must read why it is refused. */
export type PullActionBlock = BranchLock | 'branch_busy' | 'review_running';

export type PullAction = {
  id: PullActionId;
  /** Greyed, with this reason; null when it can be done. */
  blocked: PullActionBlock | null;
  /** This very gesture is under way: its button shows a spinner. */
  busy: boolean;
};

/**
 * One button filled when the state calls for one, a few outlined beside it,
 * the rest in "…". A pull request with nothing to unblock has no filled
 * button: the review brief is a help, not the next step.
 */
export type PullActions = { primary: PullAction | null; secondary: PullAction[]; overflow: PullAction[] };
