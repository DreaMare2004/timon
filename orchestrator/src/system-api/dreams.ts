/**
 * System area `dreams`: the nightly passes over the projects and what they
 * proposed. The passes, their settings and their tables stay in the daemon;
 * the package decides that they run, and shows what they bring back.
 */
import { dbApi } from '../db.js';
import {
  closeDreamsCardIfDone, isDreamEnabled, readDreamInstructionsRaw, runDreamNow, seedDreamInstructions, setDreamEnabled, startDreamer,
  writeDreamInstructions,
} from '../dreaming.js';
import { runScoringNow, startProjectScorer } from '../memory-score.js';
import type { DbViewer } from '../users/owned.js';
import { scopedDb } from '../users/scoped-db.js';
import type { SystemScope } from './index.js';

export function open({ ctx }: SystemScope) {
  return {
    /** What this caller may review, by default the queue: pending, and snoozed ones that are due. */
    list(viewer: DbViewer | null, status?: string) {
      const scope = scopedDb(viewer);
      const dreams = !status || status === 'active'
        ? scope.listActiveDreams()
        : scope.listDreamProposals(status === 'all' ? {} : { status });
      return { dreams, active: scope.countActiveDreams() };
    },
    /** `null` when this caller sees no such dream. */
    decide(viewer: DbViewer | null, id: number, status: 'accepted' | 'rejected' | 'snoozed', snoozeUntil: number | null) {
      if (!scopedDb(viewer).getDreamProposal(id)) return null;
      const row = dbApi.decideDream(id, status, snoozeUntil);
      // The "N tracks to review" card has nothing left to ask once the queue is empty.
      if (row) closeDreamsCardIfDone();
      return row ?? null;
    },
    isDreamEnabled, setDreamEnabled, readDreamInstructionsRaw, writeDreamInstructions, runDreamNow, runScoringNow,
    /** The two nightly passes, until the package unloads, and the template of the instructions they read. */
    startNightly(): void {
      ctx.effect(() => startProjectScorer());
      ctx.effect(() => startDreamer());
      seedDreamInstructions();
    },
  };
}
