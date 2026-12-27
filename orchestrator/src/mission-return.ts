/**
 * Work return of a mission to its pilot — one producer for all paths.
 *
 * These paths must send exactly the same return:
 *  - END OF TURN (`turn_complete` → `wake.ts handleMissionTurnComplete`): the
 *    nominal path for an autonomous mission WITHOUT a task. It is instant.
 *  - A SILENT SETTLEMENT: the last item a finished turn awaited went away
 *    without sending anything that would start another turn.
 *  - DEATH OF THE PROCESS (`agent.ts notifyParentOnComplete`): the fallback for
 *    a mission that never finished a turn — crash, SIGTERM mid-turn, kill.
 *
 * Before this module the second path was the ONLY one. With a persistent backend
 * (claude) the process does not die at the end of the turn: it waits for the idle
 * reap, `TIMON_REAP_IDLE_MS` (600 000 ms). Measured 11/09/2026 on two
 * `mission_spawn` delegations: turn done at 12:34 → return at 12:48, turn done at
 * 13:08 → return at 13:20. The pilot got its return ten minutes late, in the
 * middle of another conversation.
 *
 * `mission-wait.ts` states the rule these paths follow. `missions.return_owed`
 * is the debt: it lasts from the input that opens it to the return that settles
 * it. `missions.return_notified` only says that the pilot heard from the agent
 * during the current turn, and is cleared when the next one starts.
 *
 * The `mission_complete` BUS event is NOT touched here: `verification-loop.ts`,
 * `doc-task.ts`, `dispatcher.ts` and `librarian.ts` listen to it to create
 * follow-up work. Only the trigger of the MESSAGE enqueue moves.
 */
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { bus } from './bus.js';
import { db, dbApi, MISSION_OUTCOMES, type MissionRow } from './db.js';
import { decodeDaemonMessage } from './daemon-message.js';
import { toInterruptionReason, triggersBackendFallback } from './interruption.js';
import { truncateFinalReport } from './wake-digest.js';
import {
  askerAfter, hasAbandonedRequest, instructedByPilot, leftWithoutConclusion, missionInTurn, missionWaitingFor, owesReturn, returnVerdict,
  RETURN_BROKEN, RETURN_OWED, RETURN_STUCK, sharedAsker, turnAsker, turnOpensDebt,
} from './mission-wait.js';
import type { ReportedOutcome } from './prompt-presentation.js';
import { currentTaskOrigin } from './task-origin.js';
import { isPluginOwner } from './users/api-tokens.js';
import type { UserEventOrigin } from './user-origin.js';

export type MissionReturnStatus = 'completed' | 'failed' | 'terminated';

/** Older versions queued a generic return from each workflow node to its pilot,
 * on top of the engine's report. Pinned to a live pilot mission, it escapes the
 * stale-message expiry and would wake the pilot after its run ended. */
export function discardLegacyWorkflowReturns(): void {
  db.prepare(
    `UPDATE agent_messages AS message SET status = 'expired'
     WHERE status = 'pending' AND kind = 'notification'
       AND CASE WHEN json_valid(payload) THEN json_extract(payload, '$.kind') END = 'mission_complete'
       AND EXISTS (
         SELECT 1 FROM missions node JOIN missions pilot ON pilot.id = node.parent_mission_id
         WHERE node.id = message.from_mission AND pilot.id = message.to_mission
           AND node.workflow_node_id IS NOT NULL AND pilot.workflow_node_id IS NULL
           AND node.workflow_run_id = pilot.workflow_run_id
       )`,
  ).run();
}

/** A mission whose return follows the debt rule. Tasks report at closure,
 *  workflow nodes through their engine, plugin jobs at the end of each turn. */
function owesByJob(m: MissionRow): boolean {
  return !!m.parent_agent && m.parent_agent !== m.agent_name
    && !m.task_id && !m.workflow_node_id && !isPluginOwner(m.owner_user_id);
}

/** Is the mission a job whose outcome its agent can report? Asked at launch, when the
 *  lineage columns may still be empty: some launchers fill them once the mission runs. */
export function isDelegatedJob(m: MissionRow): boolean {
  if (m.source_channel !== 'agent') return false;
  let meta: { parent_agent?: unknown; task_id?: unknown } = {};
  try { meta = (JSON.parse(m.source_meta ?? '{}') as typeof meta | null) ?? {}; } catch { /* no lineage to read */ }
  const text = (value: unknown) => (typeof value === 'string' && value ? value : null);
  return owesByJob({ ...m, parent_agent: m.parent_agent ?? text(meta.parent_agent), task_id: m.task_id ?? text(meta.task_id) });
}

/** An input nobody typed was stored: does it owe the pilot a return? The opener
 *  of the turn decides, unless the pilot itself wrote the input. `resumed`: Timon
 *  moved the job to another provider after it broke down, so it goes on. */
export function recordTurnInput(missionId: string, origin?: UserEventOrigin | null, resumed = false): void {
  const m = dbApi.getMission(missionId);
  if (!m || !owesByJob(m)) return;
  const instructed = instructedByPilot(m, origin);
  if (instructed && !resumed) {
    // What the agent declared answered the previous instruction.
    dbApi.setMissionOutcome(missionId, null);
    dbApi.setMissionAskedBy(missionId, askerAfter(m, origin));
  }
  if (!instructed && !turnOpensDebt(resumed ? { id: m.id, return_owed: 0 } : m)) return;
  dbApi.setMissionReturnOwed(missionId, RETURN_OWED);
}

/** A retry answers both the original request and the turn that restarted it.
 *  Only two known pilot turns can authorize sending the result text. */
export function recordTaskRestart(taskId: string): void {
  const task = dbApi.getTask(taskId);
  if (task?.status !== 'PENDING' || !task.creator_mission_id || currentTaskOrigin().kind !== 'agent') return;
  const asker = sharedAsker([task.asked_by, turnAsker(task.creator_mission_id)]);
  if (asker !== task.asked_by) dbApi.setTaskAskedBy(taskId, asker);
}

/** A few lines: the full report stays one command away. */
export const OUTCOME_SUMMARY_MAX = 1_000;

/** Body of `POST /api/missions/:id/report`. */
export const MissionReportSchema = z.object({
  outcome: z.enum(MISSION_OUTCOMES),
  summary: z.string().trim().min(1).max(OUTCOME_SUMMARY_MAX),
}).strict();

export type DeclaredOutcome =
  /** `waiting_for`: what still holds a `done`. */
  | { ok: true; reported: 'now' | 'at_turn_end' | 'after_pending_work'; waiting_for: number }
  | { ok: false; reason: 'task' | 'workflow_node' | 'not_delegated' | 'already_reported' };

/** The agent of a delegated mission declares how its job stands. The end of the
 *  turn reports it, or this call when no turn is open (a job left in the background). */
export function declareOutcome(missionId: string, declared: z.infer<typeof MissionReportSchema>): DeclaredOutcome {
  const result = declare.immediate(missionId, declared);
  if (result.ok) bus.publish({ kind: 'mission_outcome', missionId, outcome: declared.outcome, at: Date.now() });
  return result;
}

const declare = db.transaction((missionId: string, declared: z.infer<typeof MissionReportSchema>): DeclaredOutcome => {
  const m = dbApi.getMission(missionId);
  if (m?.task_id) return { ok: false, reason: 'task' };
  if (m?.workflow_node_id) return { ok: false, reason: 'workflow_node' };
  if (!m || !owesByJob(m)) return { ok: false, reason: 'not_delegated' };
  const inTurn = missionInTurn(m);
  // One return per turn: this one already gave its own.
  if (!inTurn && m.return_notified) return { ok: false, reason: 'already_reported' };
  dbApi.setMissionOutcome(missionId, declared);
  const waiting = missionWaitingFor(missionId).length;
  if (declared.outcome === 'done' && waiting > 0) return { ok: true, reported: 'after_pending_work', waiting_for: waiting };
  if (inTurn) return { ok: true, reported: 'at_turn_end', waiting_for: waiting };
  queueReturn(missionId, null, 'sweep');
  return { ok: true, reported: 'now', waiting_for: waiting };
});

/**
 * The process of `missionId` ended: enqueue the return it still owes. `released`
 * says that only an idle process was let go, the conversation can resume.
 *
 * Returns true when a message was actually enqueued.
 */
export function enqueueMissionReturn(
  missionId: string,
  status: MissionReturnStatus,
  released = false,
): boolean {
  // Serialize the check and the write even across connections. A failed
  // enqueue must leave the return owed.
  return publishReturn.immediate(missionId, status, released ? 'release' : 'exit');
}

/** The turn of `missionId` ended, its process may live on. */
export function reportTurnEnd(missionId: string, failed: boolean): boolean {
  return publishReturn.immediate(missionId, failed ? 'failed' : null, 'turn');
}

type ReturnCause = 'turn' | 'exit' | 'release' | 'sweep';

/** What the pilot is told when no process exit says it. */
function lastTurnStatus(m: MissionRow): MissionReturnStatus {
  const cut = dbApi.lastTurnCut(m.id);
  if (cut) return cut;
  if (dbApi.lastTurnFailed(m.id)) return 'failed';
  // The process can be gone without a result, or since a turn that succeeded.
  if (dbApi.missionTurnEnded(m.id) || m.status === 'running') return 'completed';
  return m.status === 'failed' ? 'failed' : 'terminated';
}

/** A crash, a kill or an exhausted quota. The recorded cause decides: a quota
 *  can end on a clean exit, a kill and an idle reap both end as 'terminated'.
 *  A person who stops one turn (`stopped`) does not stop the job. */
function jobBroken(m: MissionRow, status: MissionReturnStatus, cause: ReturnCause): boolean {
  if (cause === 'sweep') return false;
  const reason = toInterruptionReason(m.interrupted_reason);
  if (reason && triggersBackendFallback(reason)) return true;
  return cause === 'exit' && reason !== 'stopped' && status !== 'completed';
}

/** The last text of the job. It can predate the last turn, but never comes from a
 *  turn that served a person, nor from one that nobody can attribute. */
function reportText(m: MissionRow): string | null {
  // A plugin's job reports each of its turns, whoever opened it.
  if (!owesByJob(m)) {
    const text = dbApi.getMissionFinalText(m.id, 40, dbApi.turnInputBounds(m.id).after);
    if (text) return text;
  }
  let end: number | undefined;
  while (turnAsker(m.id, end) === 'pilot') {
    const { after } = dbApi.turnInputBounds(m.id, end);
    const text = dbApi.getMissionFinalText(m.id, 40, after);
    if (text || after < 0) return text;
    end = after;
  }
  return null;
}

function queueReturn(missionId: string, ended: MissionReturnStatus | null, cause: ReturnCause): boolean {
  const m = dbApi.getMission(missionId);
  if (!m || !m.parent_agent) return false;
  // Self-notification is useless.
  if (m.parent_agent === m.agent_name) return false;
  // A workflow node reports to its pilot through the engine (`workflow-report:`
  // rows, `finishAgentNode`), crash included. A second, generic return is pinned
  // to the pilot mission, so it escapes the inbox expiry and wakes the pilot
  // long after its run ended.
  if (m.workflow_node_id) return false;
  const task = m.task_id ? dbApi.getTask(m.task_id) : null;
  const status = ended ?? lastTurnStatus(m);
  let settled: 0 | typeof RETURN_BROKEN | typeof RETURN_STUCK = 0;
  let inconclusive = false;
  if (owesByJob(m)) {
    const broken = jobBroken(m, status, cause);
    const left = cause === 'sweep' && leftWithoutConclusion(m);
    const owed = left || owesReturn(m);
    const verdict = returnVerdict({
      owed,
      outcome: m.outcome,
      answered: !!m.return_notified,
      inTurn: cause === 'sweep' && missionInTurn(m),
      waiting: missionWaitingFor(missionId).length > 0,
      broken,
    });
    if (verdict !== 'send') {
      // The answer its agent gave the pilot came before the end of the work: the return is still due.
      if (verdict === 'hold' && owed && cause !== 'sweep') dbApi.setMissionReturnOwed(missionId, RETURN_OWED);
      if (verdict === 'none' && m.return_owed === RETURN_OWED) dbApi.setMissionReturnOwed(missionId, 0);
      return false;
    }
    // A person's own work that got stuck stays theirs once the pilot was told.
    const stuck = !!m.outcome && m.outcome !== 'done' && (owed || m.return_owed === RETURN_STUCK);
    if (broken) settled = RETURN_BROKEN;
    else if (stuck) settled = RETURN_STUCK;
    inconclusive = left || (cause === 'sweep' && hasAbandonedRequest(missionId));
  } else if (cause === 'sweep' || task?.return_notified || m.return_notified) return false;

  const finalText = task || m.outcome ? null : reportText(m);
  // Nothing to read and no failure to explain it: the pilot must not take it for a success.
  if (owesByJob(m) && status === 'completed' && !finalText) inconclusive = true;
  const outcome: ReportedOutcome | null = m.outcome ?? (inconclusive ? 'no_conclusion' : null);
  // enqueueMessage publishes synchronously. A listener can re-enter this
  // path before it returns, so both markers must already be visible.
  if (task) dbApi.markTaskReturnNotified(task.id);
  dbApi.setMissionReturnOwed(missionId, settled);
  dbApi.setMissionLastOutcome(missionId, outcome, m.outcome_summary);
  dbApi.enqueueMessage({
    id: randomUUID(),
    fromMission: missionId,
    fromAgent: m.agent_name,
    toAgent: m.parent_agent,
    toMission: m.parent_mission_id ?? null,
    kind: 'notification',
    payload: JSON.stringify({
      kind: 'mission_complete',
      mission_id: missionId,
      agent: m.agent_name,
      status,
      task_id: m.task_id ?? null,
      task_title: task?.title ?? null,
      task_status: task?.status ?? null,
      // type + pipeline: the wake digest uses them to make the return legible
      // AND to decide whether it justifies a wake-up on its own (a `doc` task,
      // no; a `changes_requested` review, always). cf. wake-digest.
      task_type: task?.type ?? null,
      pipeline: task?.pipeline ?? null,
      merged_commit_sha: task?.merged_commit_sha ?? null,
      done_comment: task?.done_comment ?? null,
      // Declared by the agent of a delegated job: the pilot reads these lines in
      // place of the final text. `no_conclusion` is Timon's own word.
      outcome,
      summary: task?.done_summary ?? m.outcome_summary,
      blocked_reason: task?.blocked_reason ?? null,
      blocked_reason_code: decodeDaemonMessage(task?.blocked_reason_code),
      // group_id: identifies the batch of tasks this one belongs to, so the
      // orchestrator knows which batch this recap comes from on wake-up.
      group_id: task?.group_id ?? null,
      // Final report of a mission WITHOUT a task (`mission_spawn` delegation):
      // nothing else in this payload carries what the agent actually wrote, so
      // the parent used to get a bare "mission terminated" line. A task closes
      // with `done_comment`, which already says it — duplicating it here would
      // only inflate the wake digest. Its own ceiling, wider than a comment's:
      // this text IS the deliverable, no task holds it in full, and the pointer
      // has to name a command that actually opens it.
      final_text: finalText ? truncateFinalReport(finalText, missionId) : null,
    }),
  });
  if (outcome === 'no_conclusion') bus.publish({ kind: 'mission_quiet', missionId, at: Date.now() });
  return true;
}

// The first terms are those of `idx_missions_return_open`, word for word, or SQLite scans
// every mission. A stuck job nobody took further since its return has nothing to add.
const open = db.prepare(`SELECT id FROM missions WHERE (return_owed > 0 OR outcome IS NOT NULL)
  AND (return_owed <> ${RETURN_STUCK} OR return_notified = 0 OR outcome IS NOT NULL)`).pluck();
const publishReturn = db.transaction(queueReturn);

/** Some settlements start no turn, a restart ends one without a word, and a job
 *  can go quiet for good (`QUIET_MS`). Look again at every return still owed and
 *  every stuck job, even if its process is gone. */
export function reconcileMissionReturns(): void {
  for (const id of open.all() as string[]) {
    try {
      publishReturn.immediate(id, null, 'sweep');
    } catch (err) {
      console.error(`[wake] owed return failed ${id}: ${(err as Error).message}`);
    }
  }
}
