/**
 * A publication proposed on a project's forge, as the daemon answers it
 * (`orchestrator/src/forge-proposals.ts`). Types only: `@timon/ui` hands it to
 * the plugins (`usePublishDialog`).
 */

export type ForgeProposalState = 'draft' | 'publishing' | 'published' | 'failed' | 'discarded';
export type ForgeProposalTrigger = 'person' | 'landing' | 'todo_resolved' | 'plugin';
export type ForgeTargetType = 'issue' | 'pull';
/** A comment; GitHub merging the base into a pull request's branch; our
 *  resolution of a contributor's conflict pushed to their branch, then a comment;
 *  the closing of an issue declined or duplicated; the deletion of a landed
 *  job's branch on the remote. */
export type ForgeProposalKind = 'comment' | 'update_branch' | 'conflict_push' | 'close_issue' | 'delete_branch';

export type ForgeProposal = {
  id: string;
  project: string;
  repo: string;
  kind: ForgeProposalKind;
  target: { type: ForgeTargetType; number: number; url: string };
  /** The comment; for `update_branch`, the daemon's own summary, never edited. */
  body: string;
  state: ForgeProposalState;
  trigger: ForgeProposalTrigger;
  /** The plugin that proposed it (`trigger: 'plugin'`, daemon API 19); absent from an older daemon. */
  plugin?: string | null;
  key: string;
  source_ref: string | null;
  /** What a branch update or a conflict push runs with, written by the
   *  daemon (`BranchUpdateDetails`, `ConflictPushDetails`); absent from an older daemon. */
  details?: Record<string, unknown> | null;
  /** Whether the text may change before publishing; absent from an older daemon (a comment). */
  editable?: boolean;
  /** The account it was published as, once published. */
  account: string | null;
  /** The comment on the forge, once published. */
  url: string | null;
  error: { code: string; reason: string | null } | null;
  created_at: number;
  updated_at: number;
  published_at: number | null;
};
