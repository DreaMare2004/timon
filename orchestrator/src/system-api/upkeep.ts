/** System area `upkeep`: the rules the daemon's reconciler runs, and the operator's settings they read. */
import { registerReconcileRule, type ReconcileRule } from '../reconcile.js';
import { settingInt } from '../settings.js';
import type { SystemScope } from './index.js';

export function open({ ctx }: SystemScope) {
  return {
    /** Runs at its cadence until the package unloads. */
    rule(rule: ReconcileRule): void {
      ctx.effect(() => registerReconcileRule(rule));
    },
    settingInt,
  };
}
