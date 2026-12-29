/**
 * A pull request as the daemon reads it from the forge
 * (`GET /api/projects/:slug/pull-requests/:number`, `pull-request-page.ts`).
 * Types only: `@timon/ui` hands it to the plugins (`usePullRequestDialog`).
 */

export type ForgeLabel = { name: string; color: string | null };
export type IssueReference = { repo: string | null; number: number; url: string | null };

export type PullState = 'open' | 'closed' | 'merged';
export type ReviewState = 'approved' | 'changes_requested' | 'commented' | 'dismissed' | 'pending';
export type CheckStatus = 'pass' | 'fail' | 'pending' | 'skipped';

export const REACTION_CONTENTS = ['thumbs_up', 'thumbs_down', 'laugh', 'hooray', 'confused', 'heart', 'rocket', 'eyes'] as const;
export type ReactionContent = (typeof REACTION_CONTENTS)[number];
/** How many people reacted with one emoji. */
export type PageReaction = { content: ReactionContent; count: number };

export type PageComment = {
  kind: 'comment';
  author: string | null;
  body: string;
  bodyTruncated: boolean;
  createdAt: string;
  url: string | null;
  hidden: boolean;
  /** Absent from an older daemon. */
  reactions?: PageReaction[];
};

export type PageReview = {
  kind: 'review';
  author: string | null;
  state: ReviewState;
  body: string;
  bodyTruncated: boolean;
  createdAt: string;
  reactions?: PageReaction[];
};

/** A label added to or removed from the pull request. */
export type PageLabelEvent = { kind: 'labeled' | 'unlabeled'; actor: string | null; createdAt: string; label: ForgeLabel };

/** Its branch rewritten: the heads before and after, and GitHub's comparison of the two. */
export type PageForcePushEvent = {
  kind: 'force_pushed';
  actor: string | null;
  createdAt: string;
  before: string | null;
  after: string | null;
  url: string | null;
};

export type PageEvent = PageLabelEvent | PageForcePushEvent;

export type PageTimelineItem = PageComment | PageReview | PageEvent;

export type PageThreadComment = {
  author: string | null;
  body: string;
  bodyTruncated: boolean;
  createdAt: string;
  url: string | null;
  reactions?: PageReaction[];
};

export type PageThread = {
  path: string | null;
  line: number | null;
  resolved: boolean;
  outdated: boolean;
  comments: PageThreadComment[];
  commentsMore: number;
};

export type PageCommit = { sha: string; headline: string; author: string | null; date: string; url: string | null };
export type PageFile = { path: string; additions: number; deletions: number };
export type PageCheck = {
  name: string;
  status: CheckStatus;
  url: string | null;
  workflow: string | null;
  startedAt: string | null;
  completedAt: string | null;
};

export type PullRequestPage = {
  number: number;
  title: string;
  url: string;
  state: PullState;
  isDraft: boolean;
  author: string | null;
  createdAt: string;
  updatedAt: string;
  mergedAt: string | null;
  closedAt: string | null;
  baseRef: string;
  headRef: string;
  headSha: string | null;
  headOwner: string | null;
  headRepository: string | null;
  isCrossRepository: boolean;
  maintainerCanModify: boolean;
  mergeable: 'mergeable' | 'conflicting' | 'unknown';
  mergeStateStatus: string;
  reviewDecision: 'approved' | 'changes_requested' | 'review_required' | null;
  additions: number;
  deletions: number;
  changedFiles: number;
  body: string;
  bodyTruncated: boolean;
  /** The reactions to the description; absent from an older daemon. */
  reactions?: PageReaction[];
  labels: ForgeLabel[];
  milestone: { title: string; url: string | null } | null;
  assignees: string[];
  assigneesMore: number;
  reviewRequests: string[];
  reviewRequestsMore: number;
  closingIssues: IssueReference[];
  timeline: PageTimelineItem[];
  timelineMore: number;
  commits: PageCommit[];
  commitsMore: number;
  files: PageFile[];
  filesMore: number;
  checks: PageCheck[];
  checksMore: number;
  /** Fields the account or gh could not read (`statusCheckRollup`: the
   *  checks); absent from an older daemon. */
  unreadable?: string[];
  threads: PageThread[];
  threadsMore: number;
  threadsError: string | null;
  /** Login → address of their GitHub picture; absent from an older daemon,
   *  empty when GitHub's timeline could not be read. */
  avatars?: Record<string, string>;
};

export type Read<T> = { ok: true; value: T } | { ok: false; message: string };

export type CheckLog = { tail: string; truncated: boolean };
