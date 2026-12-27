/**
 * The "code" half of the board: per-task git worktrees, and the chain of a code
 * task up to its merge. Needs the `git` binary and the board; the project's own
 * git screens are the package `git`.
 */
import { registerRoutes } from './routes.js';
import { timon, useTimon, type PluginScope } from './timon.js';

export function apply(ctx: PluginScope): void {
  useTimon(ctx.timon);
  // Mounted at the root: the routes already carry their public prefix,
  // moving them would break the front proxy, the CLI and the agents.
  registerRoutes(timon.http.router());

  ctx.effect(() => {
    let active = true;
    let stop: (() => void) | undefined;
    void timon.code.whenProvidersLoaded().then(() => {
      if (!active) return;
      timon.code.seedLibrarianAgent();
      stop = timon.code.startLibrarian();
    }).catch((error: Error) => console.error(`[librarian] initialization failed: ${error.message}`));
    return () => { active = false; stop?.(); };
  });
  ctx.effect(() => timon.code.startMergeIntegrityCheck());
  ctx.effect(() => timon.code.startDeployHook());

  // Invariants specific to the code → review → merge chain. Registered here and
  // not in `reconcile.ts`: without this package, nothing owes a review or a merge.
  ctx.effect(() => timon.code.registerReconcileRule({
    name: 'code-without-review',
    invariant: 'Every DONE code task in the full pipeline with a non-empty diff has a child review task.',
    cadence: 'both',
    run: timon.code.reconcileMissingReviews,
  }));
  ctx.effect(() => timon.code.registerReconcileRule({
    name: 'review-without-merge',
    invariant: 'Every DONE review with verdict `pass` has a child merge task.',
    cadence: 'both',
    run: timon.code.reconcileMissingMerges,
  }));
  ctx.effect(() => timon.code.registerReconcileRule({
    name: 'changes-requested-without-iteration',
    invariant: 'Every DONE review with verdict `changes_requested` in a verification chain has a code iteration N+1 on that chain (unless the iteration cap is reached).',
    cadence: 'both',
    run: timon.code.reconcileMissingChangesRequested,
  }));
  ctx.effect(() => timon.code.registerReconcileRule({
    name: 'user-pipeline-step-missing',
    invariant: 'Every DONE step of a chain that follows a user pipeline has the next step its definition names (unless it waits for a person, or its root is BLOCKED).',
    cadence: 'both',
    run: timon.code.reconcileMissingUserSteps,
  }));
  ctx.effect(() => timon.code.registerReconcileRule({
    name: 'librarian-config',
    invariant: 'The on-disk librarian config matches what the code requires.',
    cadence: 'both',
    run: timon.code.reconcileLibrarianConfig,
  }));
}
