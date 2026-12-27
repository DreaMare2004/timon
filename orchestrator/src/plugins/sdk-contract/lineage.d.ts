// Generated from packages/sdk/src/contract/lineage.ts by packages/sdk/scripts/gen-daemon-contract.mjs: do not edit.
/**
 * The lineage of a piece of work, API 40 (`ctx.missions.lineage`,
 * `ctx.kanban.lineage`): who asked for it, what it started, and where each
 * part stands. Both need `missions:read` and `kanban:read`.
 *
 * Only what the caller may read is there. The lineage stops at the first
 * mission or task out of its reach: that one is absent, nothing says that it
 * exists, and what lies behind it is absent too.
 */
/** What a mission or a task waits for. */
export type PluginWorkWait = Readonly<{
    /**
     * - `task`: a task that is not finished, or whose chain is not;
     * - `mission`: a mission it started;
     * - `request`: the answer to a message it sent (`id` is the message);
     * - `return`: a result that arrived and that it has not read (`id` is the message);
     * - `person`: a person's step or approval;
     * - `schedule`: its start time, in `until`.
     */
    kind: 'task' | 'mission' | 'request' | 'return' | 'person' | 'schedule';
    id: string | null;
    /** Epoch milliseconds, for `schedule` only. */
    until: number | null;
}>;
export type PluginLineageMission = Readonly<{
    kind: 'mission';
    id: string;
    /** Slug, `null` when the mission works for no project. */
    project: string | null;
    agent: string;
    title: string | null;
    /** `queued`, `running`, `completed`, `failed`… A mission stays `running` between two turns: see `working`. */
    status: string;
    /** A turn is open now. */
    working: boolean;
    startedAt: number;
    endedAt: number | null;
    /**
     * How the job stands by the last report of a delegated mission, `null` for a
     * plain report or none. `no_conclusion`: the job went quiet without one. A
     * new instruction clears it. The outcome of a mission that runs a task is its
     * task's.
     */
    outcome: 'done' | 'blocked' | 'needs_decision' | 'no_conclusion' | null;
    /** Why it is `blocked` or `needs_decision`, in the agent's words. `null` without `missions:transcript`. */
    blockedReason: string | null;
    waitsFor: readonly PluginWorkWait[];
    /** The task it runs. */
    taskId: string | null;
}>;
export type PluginLineageTask = Readonly<{
    kind: 'task';
    id: string;
    project: string | null;
    agent: string;
    title: string;
    /** `code`, `review`, `merge`, `research`, `doc` or `chore`. */
    type: string;
    /** `PENDING`, `IN_PROGRESS`, `DONE` or `BLOCKED`. */
    status: string;
    createdAt: number;
    startedAt: number | null;
    /** Last change of status. */
    statusChangedAt: number | null;
    /** The status in the words of a mission's outcome; `null` while the task is open. */
    outcome: 'done' | 'blocked' | null;
    blockedReason: string | null;
    /** Always empty for a task that is not `PENDING`: once it runs, its mission waits. */
    waitsFor: readonly PluginWorkWait[];
    /** The task it follows in its chain. */
    followsTaskId: string | null;
    /** The mission that runs it, or ran it last. */
    missionId: string | null;
}>;
/** One page, oldest first. `next` is the cursor of the following page, `null` at the end. */
export type PluginLineagePage<T> = Readonly<{
    items: readonly T[];
    next: string | null;
}>;
/** A series as `ctx.series` shows it: `null` in a lineage when the caller may not open it. */
export type PluginLineageSeries = Readonly<{
    id: string;
    /** The mission that pilots it now. */
    pilot: PluginLineageMission | null;
    tasks: PluginLineagePage<PluginLineageTask>;
}>;
export type PluginMissionLineage = Readonly<{
    mission: PluginLineageMission;
    parent: PluginLineageMission | null;
    /** The missions it started. */
    children: PluginLineagePage<PluginLineageMission>;
    /** The tasks it created and what followed them (reviews, merges, corrections, docs). */
    tasks: PluginLineagePage<PluginLineageTask>;
    /** The series it pilots, else the one of the task it runs. */
    series: PluginLineageSeries | null;
}>;
export type PluginTaskLineage = Readonly<{
    task: PluginLineageTask;
    /** The mission that created it. */
    creator: PluginLineageMission | null;
    /** Its chain, itself included: the task the chain started from and everything that followed. */
    chain: PluginLineagePage<PluginLineageTask>;
    series: PluginLineageSeries | null;
}>;
/** `after`: the `next` cursor of a list, to read its following page. The other lists start again. */
export type PluginMissionLineageOptions = {
    /** Items in each list, 1 to 100 (default 50). */
    limit?: number;
    after?: {
        children?: string;
        tasks?: string;
        series?: string;
    };
};
export type PluginTaskLineageOptions = {
    /** Items in each list, 1 to 100 (default 50). */
    limit?: number;
    after?: {
        chain?: string;
        series?: string;
    };
};
