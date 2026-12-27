/**
 * The lineage of a mission or a task (API 40), behind `ctx.missions.lineage`
 * and `ctx.kanban.lineage`.
 *
 * Every row goes through the scoped reads of its table, in SQL, at every step
 * of a walk: what the caller may not read is absent and ends the walk there.
 * A page is cut after that filter, so neither a short page nor a cursor tells
 * that something was left out. A wait that names a hidden mission or task is
 * dropped too.
 *
 * A page costs a fixed number of queries, whatever its length. Only a mission
 * whose turn may be open, or that started missions or sent messages, is looked
 * at by itself (`missionsWaitingFor`).
 */
import {
  db, dbApi, followedByDepSql, missionProjectsOfRows, missionScopeSql, taskScopeSql,
  type DbViewer, type MissionRow, type TaskRow,
} from '../db.js';
import { listAgents } from '../agent.js';
import { missionInTurn, missionsWaitingFor, type MissionWaitReason } from '../mission-wait.js';
import { seriesVisibleTo } from '../series-service.js';

import type {
  PluginLineageMission, PluginLineagePage, PluginLineageSeries, PluginLineageTask, PluginMissionLineage, PluginTaskLineage,
  PluginWorkWait,
} from './sdk-contract/lineage.js';

export type LineageReader = {
  viewer: DbViewer;
  /** Projects a job reads on the board beyond its own tasks. */
  projects: readonly string[];
  /** The manifest declares `missions:transcript`: an outcome comes with the agent's words. */
  transcript: boolean;
};

export class LineageInputError extends Error {}

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 100;
/** A chain is a handful of tasks: this only bounds hand-made links. */
const MAX_CLIMB = 200;

type Cursor = { at: number; id: string };
type Sql = { sql: string; params: unknown[] };

function cursorOf(raw: unknown, name: string): Cursor | null {
  if (raw === undefined) return null;
  const parts = typeof raw === 'string' ? /^(\d{1,16}):([A-Za-z0-9_-]{1,255})$/.exec(raw) : null;
  if (!parts) throw new LineageInputError(`\`after.${name}\` is not a cursor`);
  return { at: Number(parts[1]), id: parts[2]! };
}

function limitOf(raw: unknown): number {
  if (raw === undefined) return DEFAULT_LIMIT;
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 1) throw new LineageInputError('`limit` must be a positive number');
  return Math.min(Math.floor(raw), MAX_LIMIT);
}

type MissionPart = Pick<MissionRow, 'id' | 'agent_name' | 'title' | 'status' | 'started_at' | 'ended_at' | 'task_id' | 'cwd_override'
  | 'last_outcome' | 'last_outcome_summary'> & { task_project: string | null };
// Never the brief: it is long and it is what somebody said.
const MISSION_PART = `m.id, m.agent_name, m.title, m.status, m.started_at, m.ended_at, m.task_id, m.cwd_override,
  m.last_outcome, m.last_outcome_summary, (SELECT project FROM tasks WHERE id = m.task_id) AS task_project`;

type TaskPart = Pick<TaskRow, 'id' | 'agent_name' | 'title' | 'type' | 'status' | 'project' | 'created_at' | 'started_at' | 'status_changed_at'
  | 'scheduled_at' | 'blocked_reason' | 'mission_id' | 'creator_mission_id' | 'series_id' | 'deps'> & { follows: string | null };
const followsSql = (alias = ''): string => {
  const { dep, applies } = followedByDepSql(alias);
  return `COALESCE(${alias}parent_task_id, ${alias}verification_root_id, CASE WHEN ${applies} THEN ${dep} END)`;
};
const TASK_PART = `id, agent_name, title, type, status, project, created_at, started_at, status_changed_at, scheduled_at,
  blocked_reason, mission_id, creator_mission_id, series_id, deps, ${followsSql()} AS follows`;

const personSteps = db.prepare(`SELECT task_id FROM chain_human_steps WHERE status = 'pending' AND task_id IN (SELECT value FROM json_each(@ids))
  UNION SELECT task_id FROM chain_approvals WHERE status = 'pending' AND task_id IN (SELECT value FROM json_each(@ids))`).pluck();
// What a queued message reports, as `missionWaitingFor` names it.
const unreadReports = db.prepare(`SELECT id, kind, from_mission,
    CASE WHEN json_valid(payload) THEN json_extract(payload, '$.task_id') END AS task,
    CASE WHEN json_valid(payload) THEN json_extract(payload, '$.mission_id') END AS mission
  FROM agent_messages WHERE id IN (SELECT value FROM json_each(?))`);
type UnreadReport = { id: string; kind: string; from_mission: string; task: unknown; mission: unknown };

const strings = (values: readonly unknown[]): string[] => [...new Set(values.filter((v): v is string => typeof v === 'string' && v !== ''))];

function depsOf(task: TaskPart): string[] {
  try {
    const deps: unknown = JSON.parse(task.deps);
    return Array.isArray(deps) ? strings(deps) : [];
  } catch {
    return [];
  }
}

/** One call's reads. The agents are listed once, on the first row that needs its agent's project. */
function readerOf(reader: LineageReader, limit: number) {
  const { viewer } = reader;
  let agentProjects: Map<string, string | null> | undefined;
  const agentProject = (agent: string): string | null => {
    agentProjects ??= new Map(listAgents().map((a) => [a.name, a.project ?? null]));
    return agentProjects.get(agent) ?? null;
  };

  const missionScope = (): Sql => missionScopeSql(viewer, 'm.');
  /** `ctx.kanban`'s own view: the account's board, plus a job's granted projects. */
  const taskScope = (alias = ''): Sql => {
    const own = taskScopeSql(viewer, alias);
    if (reader.projects.length === 0) return own;
    const agents = listAgents().filter((a) => a.project && reader.projects.includes(a.project)).map((a) => a.name);
    return {
      sql: `(${own.sql} OR ${alias}project IN (SELECT value FROM json_each(?))
        OR (COALESCE(${alias}project, '') = '' AND ${alias}agent_name IN (SELECT value FROM json_each(?))))`,
      params: [...own.params, JSON.stringify(reader.projects), JSON.stringify(agents)],
    };
  };

  const missionsById = (ids: readonly unknown[]): Map<string, MissionPart> => {
    const scope = missionScope();
    const rows = db.prepare(`SELECT ${MISSION_PART} FROM missions m WHERE m.id IN (SELECT value FROM json_each(?)) AND ${scope.sql}`)
      .all(JSON.stringify(strings(ids)), ...scope.params) as MissionPart[];
    return new Map(rows.map((row) => [row.id, row]));
  };
  const tasksById = (ids: readonly unknown[]): Map<string, TaskPart> => {
    const scope = taskScope();
    const rows = db.prepare(`SELECT ${TASK_PART} FROM tasks WHERE id IN (SELECT value FROM json_each(?)) AND ${scope.sql}`)
      .all(JSON.stringify(strings(ids)), ...scope.params) as TaskPart[];
    return new Map(rows.map((row) => [row.id, row]));
  };

  /** Everything that followed the tasks of `seed`, each with the seed it comes from. */
  const followUps = (seed: Sql): Sql => {
    const scope = taskScope('t.');
    const step = (link: string) => `SELECT w.root, t.id FROM work w JOIN tasks t ON ${link} WHERE ${scope.sql}`;
    const loose = followedByDepSql('t.');
    return {
      sql: `WITH RECURSIVE work(root, id) AS (${seed.sql}
        UNION ${step('t.parent_task_id = w.id')}
        UNION ${step('t.parent_task_id IS NULL AND t.verification_root_id = w.id')}
        UNION ${step(`${loose.dep} = w.id AND ${loose.applies}`)})`,
      params: [...seed.params, ...scope.params, ...scope.params, ...scope.params],
    };
  };

  /** The mission each task was created for. An old follow-up names none: it takes the one of the
   *  task it follows, unless a task out of reach stands between them. */
  const creatorsOf = (tasks: readonly TaskPart[]): Map<string, string> => {
    const creators = new Map(tasks.flatMap((task) => (task.creator_mission_id ? [[task.id, task.creator_mission_id] as const] : [])));
    const unnamed = tasks.filter((task) => !task.creator_mission_id).map((task) => task.id);
    if (unnamed.length === 0) return creators;
    const scope = taskScope('t.');
    const rows = db.prepare(`WITH RECURSIVE up(task, id, creator) AS (
        SELECT value, value, NULL FROM json_each(?)
        UNION SELECT up.task, t.id, t.creator_mission_id FROM up JOIN tasks c ON c.id = up.id JOIN tasks t ON t.id = ${followsSql('c.')}
          WHERE up.creator IS NULL AND ${scope.sql})
      SELECT task, creator FROM up WHERE creator IS NOT NULL`)
      .all(JSON.stringify(unnamed), ...scope.params) as { task: string; creator: string }[];
    for (const { task, creator } of rows) creators.set(task, creator);
    return creators;
  };

  const page = <R extends { id: string }, T>(
    from: Sql, columns: string, at: string, id: string, after: Cursor | null, view: (rows: R[]) => T[], dateOf: (row: R) => number,
  ): PluginLineagePage<T> => {
    const rest = after ? { sql: ` AND (${at}, ${id}) > (?, ?)`, params: [after.at, after.id] } : { sql: '', params: [] };
    const [head, tail] = from.sql.split('@columns') as [string, string];
    const rows = db.prepare(`${head}${columns}${tail}${rest.sql} ORDER BY ${at}, ${id} LIMIT ?`)
      .all(...from.params, ...rest.params, limit + 1) as R[];
    const items = rows.slice(0, limit);
    const last = items.at(-1);
    return { items: view(items), next: rows.length > limit && last ? `${dateOf(last)}:${last.id}` : null };
  };

  const missionViews = (rows: readonly MissionPart[]): PluginLineageMission[] => {
    if (rows.length === 0) return [];
    const projects = missionProjectsOfRows(rows);
    const waits = missionsWaitingFor(rows.map((row) => row.id));
    const all = [...waits.values()].flat();
    const idsOf = (kind: MissionWaitReason['kind']) => all.filter((wait) => wait.kind === kind).map((wait) => wait.id);
    const reports = unreadReports.all(JSON.stringify(idsOf('return'))) as UnreadReport[];
    const tasks = tasksById([...rows.map((row) => row.task_id), ...idsOf('task'), ...reports.map((report) => report.task)]);
    const missions = missionsById([...idsOf('mission'), ...reports.flatMap((report) => [report.mission, report.from_mission])]);
    // An answer is about the mission's own question. A report is about work, which must be in reach.
    const readable = new Set(reports.filter((report) => report.kind === 'response'
      || (typeof report.task === 'string' ? tasks.has(report.task)
        : missions.has(typeof report.mission === 'string' ? report.mission : report.from_mission))).map((report) => report.id));
    const creators = creatorsOf(idsOf('task').flatMap((id) => tasks.get(id) ?? []));
    const inReach = (wait: MissionWaitReason, missionId: string): boolean => {
      if (wait.kind === 'task') return creators.get(wait.id) === missionId;
      if (wait.kind === 'mission') return missions.has(wait.id);
      return wait.kind === 'request' || readable.has(wait.id);
    };
    return rows.map((row) => ({
      kind: 'mission',
      id: row.id,
      project: projects.get(row.id) ?? agentProject(row.agent_name),
      agent: row.agent_name,
      title: row.title,
      status: row.status,
      working: missionInTurn(row),
      startedAt: row.started_at,
      endedAt: row.ended_at,
      outcome: row.last_outcome,
      blockedReason: reader.transcript && (row.last_outcome === 'blocked' || row.last_outcome === 'needs_decision') ? row.last_outcome_summary : null,
      waitsFor: (waits.get(row.id) ?? []).filter((wait) => inReach(wait, row.id)).map(({ kind, id }) => ({ kind, id, until: null })),
      taskId: row.task_id && tasks.has(row.task_id) ? row.task_id : null,
    }));
  };

  /** What holds each PENDING task: its unfinished dependencies, a person, its start time. */
  const taskWaits = (rows: readonly TaskPart[]): Map<string, PluginWorkWait[]> => {
    const pending = rows.filter((row) => row.status === 'PENDING');
    if (pending.length === 0) return new Map();
    const deps = tasksById(pending.flatMap(depsOf));
    const work = followUps({ sql: 'SELECT value, value FROM json_each(?)', params: [JSON.stringify([...deps.keys()])] });
    const chains = new Map<string, { id: string; open: number }[]>();
    // A dependency that is done still holds its dependents while its chain goes on (review, merge). A doc holds nothing.
    for (const { root, id, open } of db.prepare(`${work.sql} SELECT w.root, w.id, t.status <> 'DONE' AND t.type <> 'doc' AS open
      FROM work w JOIN tasks t ON t.id = w.id`).all(...work.params) as { root: string; id: string; open: number }[]) {
      chains.set(root, [...(chains.get(root) ?? []), { id, open }]);
    }
    const holds = (dep: TaskPart, task: TaskPart): boolean => {
      if (dep.status !== 'DONE') return true;
      const chain = chains.get(dep.id) ?? [];
      // A step of that chain follows its dependency alone.
      return !chain.some(({ id }) => id === task.id) && chain.some(({ open }) => open === 1);
    };
    const persons = new Set(personSteps.all({ ids: JSON.stringify(pending.map((row) => row.id)) }) as string[]);
    const now = Date.now();
    return new Map(pending.map((row) => {
      const waits: PluginWorkWait[] = depsOf(row).flatMap((id) => {
        const dep = deps.get(id);
        return dep && holds(dep, row) ? [{ kind: 'task', id, until: null }] : [];
      });
      if (persons.has(row.id)) waits.push({ kind: 'person', id: null, until: null });
      if (row.scheduled_at !== null && row.scheduled_at > now) waits.push({ kind: 'schedule', id: null, until: row.scheduled_at });
      return [row.id, waits];
    }));
  };

  const taskViews = (rows: readonly TaskPart[]): PluginLineageTask[] => {
    if (rows.length === 0) return [];
    const waits = taskWaits(rows);
    const followed = tasksById(rows.map((row) => row.follows));
    const missions = missionsById(rows.map((row) => row.mission_id));
    return rows.map((row) => ({
      kind: 'task',
      id: row.id,
      project: row.project || agentProject(row.agent_name),
      agent: row.agent_name,
      title: row.title,
      type: row.type,
      status: row.status,
      createdAt: row.created_at,
      startedAt: row.started_at,
      statusChangedAt: row.status_changed_at,
      outcome: row.status === 'DONE' ? 'done' : row.status === 'BLOCKED' ? 'blocked' : null,
      blockedReason: row.status === 'BLOCKED' ? row.blocked_reason : null,
      waitsFor: waits.get(row.id) ?? [],
      followsTaskId: row.follows && followed.has(row.follows) ? row.follows : null,
      missionId: row.mission_id && missions.has(row.mission_id) ? row.mission_id : null,
    }));
  };

  const taskPage = (from: Sql, after: Cursor | null) =>
    page<TaskPart, PluginLineageTask>(from, TASK_PART, 'created_at', 'id', after, taskViews, (row) => row.created_at);

  return {
    mission: (id: string | null): MissionPart | undefined => (id ? missionsById([id]).get(id) : undefined),
    task: (id: string | null): TaskPart | undefined => (id ? tasksById([id]).get(id) : undefined),
    missionView: (row: MissionPart | undefined): PluginLineageMission | null => (row ? missionViews([row])[0]! : null),
    taskView: (row: TaskPart): PluginLineageTask => taskViews([row])[0]!,

    children(missionId: string, after: Cursor | null): PluginLineagePage<PluginLineageMission> {
      const scope = missionScope();
      return page<MissionPart, PluginLineageMission>(
        { sql: `SELECT @columns FROM missions m WHERE m.parent_mission_id = ? AND ${scope.sql}`, params: [missionId, ...scope.params] },
        MISSION_PART, 'm.started_at', 'm.id', after, missionViews, (row) => row.started_at,
      );
    },

    /** The tasks of `seed` and everything that followed them. */
    work(seed: { creator: string } | { root: string }, after: Cursor | null): PluginLineagePage<PluginLineageTask> {
      const scope = taskScope();
      const work = followUps('root' in seed
        ? { sql: 'SELECT ?, ?', params: [seed.root, seed.root] }
        : { sql: `SELECT NULL, id FROM tasks WHERE creator_mission_id = ? AND ${scope.sql}`, params: [seed.creator, ...scope.params] });
      return taskPage({ sql: `${work.sql} SELECT @columns FROM tasks WHERE id IN (SELECT id FROM work)`, params: work.params }, after);
    },

    /** The highest task of the chain that is in reach without crossing one that is not. */
    chainRoot(task: TaskPart): TaskPart {
      const climbed = new Set([task.id]);
      let root = task;
      while (climbed.size < MAX_CLIMB) {
        const up = this.task(root.follows);
        if (!up || climbed.has(up.id)) break;
        climbed.add(up.id);
        root = up;
      }
      return root;
    },

    /** The rule of `ctx.series`: a task shared through its project does not open the plan of its pilot. */
    series(seriesId: string | null | undefined, after: Cursor | null): PluginLineageSeries | null {
      if (!seriesId || !seriesVisibleTo(viewer, seriesId)) return null;
      const scope = taskScope();
      return {
        id: seriesId,
        pilot: this.missionView(this.mission(dbApi.seriesPilotMission(seriesId))),
        tasks: taskPage({ sql: `SELECT @columns FROM tasks WHERE series_id = ? AND ${scope.sql}`, params: [seriesId, ...scope.params] }, after),
      };
    },
  };
}

type After<K extends string> = { limit?: unknown; after?: Partial<Record<K, unknown>> };

export function missionLineage(reader: LineageReader, missionId: string, opts: After<'children' | 'tasks' | 'series'> = {}): PluginMissionLineage | undefined {
  const after = {
    children: cursorOf(opts.after?.children, 'children'), tasks: cursorOf(opts.after?.tasks, 'tasks'), series: cursorOf(opts.after?.series, 'series'),
  };
  const read = readerOf(reader, limitOf(opts.limit));
  const mission = read.mission(missionId);
  if (!mission) return undefined;
  const parentId = (parentOf.get(mission.id) as string | null | undefined) ?? null;
  return {
    mission: read.missionView(mission)!,
    parent: read.missionView(read.mission(parentId)),
    children: read.children(mission.id, after.children),
    tasks: read.work({ creator: mission.id }, after.tasks),
    series: read.series(dbApi.seriesIdForMission(mission.id) ?? read.task(mission.task_id)?.series_id, after.series),
  };
}
const parentOf = db.prepare('SELECT parent_mission_id FROM missions WHERE id = ?').pluck();

export function taskLineage(reader: LineageReader, taskId: string, opts: After<'chain' | 'series'> = {}): PluginTaskLineage | undefined {
  const after = { chain: cursorOf(opts.after?.chain, 'chain'), series: cursorOf(opts.after?.series, 'series') };
  const read = readerOf(reader, limitOf(opts.limit));
  const task = read.task(taskId);
  if (!task) return undefined;
  return {
    task: read.taskView(task),
    creator: read.missionView(read.mission(task.creator_mission_id)),
    chain: read.work({ root: read.chainRoot(task).id }, after.chain),
    series: read.series(task.series_id, after.series),
  };
}
