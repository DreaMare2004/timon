/**
 * System area `code`: the chain of a code task, for the package that runs it.
 * Its worktree, the watchers that start with it, and the invariants the
 * reconcile sweep holds while it is there.
 */
import { whenProvidersLoaded } from '../backends/registry.js';
import { startDeployHook } from '../deploy-hook.js';
import { parseMergedShaBody, parseWorktreeCreateBody, parseWorktreeDetachBody } from '../kanban/task-write-bodies.js';
import { reconcileLibrarianConfig, seedLibrarianAgent, startLibrarian } from '../librarian.js';
import { startMergeIntegrityCheck } from '../merge-integrity.js';
import { registerReconcileRule } from '../reconcile.js';
import { reconcileMissingChangesRequested, reconcileMissingMerges, reconcileMissingReviews, reconcileMissingUserSteps } from '../verification-loop.js';
import { createTaskWorktree, detachTaskWorktree, disposeTaskWorktree, WorktreeServiceError } from '../worktree-service.js';

export function open() {
  return {
    createTaskWorktree, detachTaskWorktree, disposeTaskWorktree, WorktreeServiceError,
    parseMergedShaBody, parseWorktreeCreateBody, parseWorktreeDetachBody,
    whenProvidersLoaded, reconcileLibrarianConfig, seedLibrarianAgent, startLibrarian,
    startDeployHook, startMergeIntegrityCheck,
    registerReconcileRule, reconcileMissingChangesRequested, reconcileMissingMerges, reconcileMissingReviews, reconcileMissingUserSteps,
  };
}
