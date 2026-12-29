/**
 * System area `memory`: what the agents remember. The rules, the facts and the
 * files stay in the daemon, which writes them into the prompts of the missions
 * while the package runs (`MEMORY_MODULE_ID`); the package serves them, shows
 * them, and runs the jobs that gather them.
 */
import { AGENT_DOC_MAX_BYTES, deleteDoc, deleteMemory, listDocs, listMemory, readDoc, readMemory, writeDoc, writeMemory } from '../agent.js';
import { dbApi } from '../db.js';
import { seedObjectives } from '../global-digest.js';
import { runBackfill } from '../memory-backfill.js';
import { startMemoryCapture } from '../memory-capture.js';
import { backfillMemoryFromFiles } from '../memory-migrate.js';
import { editMemoryRule, memoryOverview, previewMemoryRuleRemoval, removeMemoryRule, searchMemoryHits } from '../memory-queries.js';
import { MemoryRuleError, addMemoryRule } from '../memory-rule-add.js';
import { runSynthesisNow, startMemorySynthesizer } from '../memory-synthesize.js';
import { deleteProjectMemory, listProjectMemory, readProjectMemory, writeProjectMemory } from '../projects.js';
import type { DbViewer } from '../users/owned.js';
import { scopedDb } from '../users/scoped-db.js';
import type { SystemScope } from './index.js';

export function open({ ctx }: SystemScope) {
  return {
    /** The files of an agent: its memory, and the identity docs its prompt carries. */
    listMemory, readMemory, writeMemory, deleteMemory,
    AGENT_DOC_MAX_BYTES, listDocs, readDoc, writeDoc, deleteDoc,
    listProjectMemory, readProjectMemory, writeProjectMemory, deleteProjectMemory,

    MemoryRuleError, addMemoryRule, editMemoryRule, removeMemoryRule, previewMemoryRuleRemoval,
    getRule: dbApi.getRule, listRules: dbApi.listRules,

    groupedLearnings: dbApi.groupedLearnings,
    listAudit: dbApi.listMemoryAudit,
    memoryOverview, searchMemoryHits,
    /** A promotion waiting for a person, among those this caller may see. */
    getProposal: (viewer: DbViewer | null, id: number) => scopedDb(viewer).getProposal(id),
    decideProposal: (id: number, status: 'accepted' | 'rejected') => dbApi.decideProposal(id, status),

    runBackfill, runSynthesisNow,
    /** Readies the memory, then captures and synthesizes until the package unloads. */
    start(): void {
      // Files → DB backfill, idempotent, BEFORE anything that reads memory.
      try { backfillMemoryFromFiles(); }
      catch (err) { console.warn('[timon] memory backfill failed:', (err as Error).message); }
      seedObjectives();
      ctx.effect(() => startMemoryCapture());
      ctx.effect(() => startMemorySynthesizer());
    },
  };
}
