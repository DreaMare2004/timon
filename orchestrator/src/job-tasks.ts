/**
 * The tasks of a Kanban job, found from its integration branch. A module of its
 * own so that `pr-open.ts` and `integration-land.ts`, which imports it, share
 * the lookup without an import cycle.
 */
import { dbApi, type IntegrationRow, type TaskRow } from './db.js';

export const UNDER_WAY:ReadonlySet<TaskRow['status']> = new Set(['PENDING', 'IN_PROGRESS']);

export type JobRef = Pick<IntegrationRow, 'branch' | 'project' | 'series_id'>;

/**
 * The tasks of the job: on its branch, or in its series and not given a base
 * yet. Once the series' plan gave its pipelines branches of their own, a task
 * with no base belongs to the job its pipeline was planned on, and to none
 * when its pipeline works on the target.
 */
export function jobTasks(row: JobRef): TaskRow[] {
  const found = new Map<string, TaskRow>();
  for (const t of dbApi.listTasksByBaseBranch(row.branch)) {
    if (!row.project || !t.project || t.project === row.project) found.set(t.id, t);
  }
  if (row.series_id) {
    const planned = dbApi.listSeriesPlanLandings(row.series_id).length > 0;
    const seriesId = row.series_id;
    const ours = (t: TaskRow): boolean =>
      !planned || dbApi.seriesPlanLandingForPipeline(seriesId, t.pipeline)?.branch === row.branch;
    for (const t of dbApi.listTasksBySeries(row.series_id)) {
      const sameProject = !row.project || !t.project || t.project === row.project;
      if (sameProject && (t.base_branch === row.branch || (!t.base_branch && ours(t)))) found.set(t.id, t);
    }
  }
  return [...found.values()];
}

/** The tasks of the job still waiting or running. */
export function jobTasksUnderWay(row: JobRef): TaskRow[] {
  return jobTasks(row).filter((t) => UNDER_WAY.has(t.status));
}
