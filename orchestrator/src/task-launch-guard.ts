/**
 * Who already works on a task, before the dispatcher launches it (TODO #1263).
 *
 * Night of 29/11/2026: six code tasks were launched at 00:03, then an agent put
 * them back to PENDING through `kanban_update` while their missions were in
 * their first turn, and the next tick launched each one a second time in the
 * same worktree. Two agents then wrote the same uncommitted files.
 *
 * A task is held while a mission of its own, or any mission working in its
 * worktree, is in the middle of a turn. An idle mission is not writing
 * anything: a task requeued after its agent blocked it starts again at once.
 * A mission whose own task is closed has handed the worktree over (the coder
 * finishing its last message while its review starts).
 */
import { resolve } from 'node:path';
import { getTurnState, isRunning } from './agent.js';
import { dbApi, type TaskRow } from './db.js';

export interface LiveHolder {
  missionId: string;
  /** Why it holds the task: the task's own mission, or its worktree. */
  via: 'task' | 'worktree';
}

/** File systems compare case-insensitively on Windows. */
function samePath(a: string, b: string): boolean {
  const x = resolve(a);
  const y = resolve(b);
  return process.platform === 'win32' ? x.toLowerCase() === y.toLowerCase() : x === y;
}

/** The task a dispatcher launch was for, read before `task_id` is written. */
function launchedFor(sourceMeta: string | null): string | null {
  if (!sourceMeta) return null;
  try {
    const meta: unknown = JSON.parse(sourceMeta);
    if (meta && typeof meta === 'object' && 'task_id' in meta && typeof meta.task_id === 'string') return meta.task_id;
  } catch { /* not JSON: no task */ }
  return null;
}

function midTurn(missionId: string): boolean {
  return isRunning(missionId) && getTurnState(missionId)?.turnActive === true;
}

export function liveTaskHolder(
  task: Pick<TaskRow, 'id' | 'mission_id'>,
  worktreePath: string | null,
): LiveHolder | null {
  for (const m of dbApi.listRunningMissions()) {
    const ownTask = m.id === task.mission_id || m.task_id === task.id || launchedFor(m.source_meta) === task.id;
    const inWorktree = !ownTask && !!worktreePath && !!m.cwd_override && samePath(m.cwd_override, worktreePath);
    if (!ownTask && !inWorktree) continue;
    if (!midTurn(m.id)) continue;
    const otherTask = inWorktree ? m.task_id ?? launchedFor(m.source_meta) : null;
    if (otherTask) {
      const status = dbApi.getTask(otherTask)?.status;
      if (status === 'DONE' || status === 'BLOCKED') continue;
    }
    return { missionId: m.id, via: ownTask ? 'task' : 'worktree' };
  }
  return null;
}
