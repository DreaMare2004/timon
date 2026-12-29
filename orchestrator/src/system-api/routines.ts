/**
 * System area `routines`: the recurring tasks and the nightly backup, which is
 * one of them. The rows, the clock and the archives stay in the daemon: plugins
 * schedule through them too (`ctx.routines`, `ctx.backup`).
 */
import { dbApi, isTaskType } from '../db.js';
import { backupStatus, createRoutine, enableBackupRoutine, routineStrictRefusal, routineTaskExtras, startRoutines, updateRoutine } from '../routines.js';

export function open() {
  return {
    list: () => dbApi.listRoutines(),
    get: (id: string) => dbApi.getRoutine(id) ?? null,
    delete: (id: string): void => { dbApi.deleteRoutine(id); },
    setStrictAgent: (id: string, strict: boolean): void => { dbApi.updateRoutine(id, { strict_agent: strict }); },
    createRoutine, updateRoutine, isTaskType, routineStrictRefusal, routineTaskExtras,
    /** Runs the clock; what it returns stops it. */
    startRoutines,
    backupStatus, enableBackupRoutine,
  };
}
