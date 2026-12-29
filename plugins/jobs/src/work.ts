import type {
  PluginContext, PluginLineageMission as Mission, PluginLineageTask as Task,
  PluginLineageSeries, PluginMissionLineageOptions, PluginTaskLineageOptions,
} from '@timon-ai/sdk';

export type Ref = { kind: 'mission' | 'task'; id: string };
export const key = (part: Ref) => part.kind + ':' + part.id;
const started = (part: Mission | Task) => part.kind === 'mission' ? part.startedAt : part.createdAt;

function oldest(a: Mission | Task, b: Mission | Task) {
  return started(a) - started(b) || a.id.localeCompare(b.id);
}

/** Walk only edges returned by the two scoped lineage calls. In particular a
 * dependency can delay this request without belonging to it. */
export async function collect(ctx: PluginContext, seed: Ref) {
  // An external ticket mirrored on the board is never dispatched.
  if (seed.kind === 'task' && (await ctx.kanban.get(seed.id))?.mirror) return;
  const missions = new Map<string, Mission>();
  const tasks = new Map<string, Task>();
  const runners = new Set<string>();
  const series = new Set<string>();
  const children = new Set<string>();
  const handovers = new Map<string, string>();
  const pending = new Map([[key(seed), seed]]);
  const enqueue = (kind: Ref['kind'], id: string | null | undefined) => {
    if (id) pending.set(key({ kind, id }), { kind, id });
  };
  const addTasks = (rows: readonly Task[]) => {
    for (const task of rows) {
      tasks.set(task.id, task);
      if (task.missionId) runners.add(task.missionId);
      enqueue('mission', task.missionId);
    }
  };
  // Each runner sees the same series. Follow its cursors only once. The
  // original pilot gives the series its id, even after a new pilot takes over.
  const addSeries = (page: PluginLineageSeries | null, first: boolean) => {
    if (!page) return;
    if (first) {
      if (series.has(page.id)) return;
      series.add(page.id);
      enqueue('mission', page.id);
      enqueue('mission', page.pilot?.id);
      if (page.pilot && page.pilot.id !== page.id) handovers.set(page.id, page.pilot.id);
    }
    addTasks(page.tasks.items);
    return page.tasks.next ?? undefined;
  };

  // Map iteration includes additions. Setting an existing key never visits it twice.
  for (const { kind, id } of pending.values()) {
    if (kind === 'mission') {
      let after: PluginMissionLineageOptions['after'];
      do {
        // A runner usually has no children, but its first page repeats the
        // pilot's series. Probe with one row and follow any remaining pages.
        const limit = !after && runners.has(id) ? 1 : 100;
        const page = await ctx.missions.lineage(id, { limit, after });
        if (!page) break;
        if (!after) {
          missions.set(id, page.mission);
          if (page.parent) {
            children.add(id);
            enqueue('mission', page.parent.id);
          }
        }
        if (!after || after.children) {
          for (const child of page.children.items) enqueue('mission', child.id);
        }
        if (!after || after.tasks) addTasks(page.tasks.items);
        const nextSeries = !after || after.series ? addSeries(page.series, !after) : undefined;
        if (!after && page.mission.taskId && !tasks.has(page.mission.taskId)) {
          enqueue('task', page.mission.taskId);
        }
        after = {
          children: !after || after.children ? page.children.next ?? undefined : undefined,
          tasks: !after || after.tasks ? page.tasks.next ?? undefined : undefined,
          series: nextSeries,
        };
      } while (after.children || after.tasks || after.series);
    } else {
      let after: PluginTaskLineageOptions['after'];
      do {
        const page = await ctx.kanban.lineage(id, { limit: 100, after });
        if (!page) break;
        if (!after) {
          addTasks([page.task]);
          enqueue('mission', page.creator?.id);
          // Older reviews may name only the task they follow.
          if (!page.creator) enqueue('task', page.task.followsTaskId);
        }
        if (!after || after.chain) {
          addTasks(page.chain.items);
        }
        after = {
          chain: !after || after.chain ? page.chain.next ?? undefined : undefined,
          series: !after || after.series ? addSeries(page.series, !after) : undefined,
        };
      } while (after.chain || after.series);
    }
  }
  const parts = [...missions.values(), ...tasks.values()].sort(oldest);
  // A task without a visible pilot is still readable. Never borrow an id or
  // a title from an inaccessible ancestor to name the job.
  const roots = parts.filter(p => p.kind === 'mission' && !p.taskId && !children.has(p.id));
  const replacements = new Set(handovers.values());
  const root = roots.find(p => !replacements.has(p.id)) ?? roots[0]
    ?? parts.find(p => p.kind === 'task' && !p.followsTaskId) ?? parts[0];
  return root && { root, parts, series: [...series].sort(), handovers, children };
}

export type Work = NonNullable<Awaited<ReturnType<typeof collect>>>;
