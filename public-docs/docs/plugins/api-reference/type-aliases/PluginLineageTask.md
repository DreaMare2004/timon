
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: PluginLineageTask

> **PluginLineageTask** = `Readonly`\<\{ `agent`: `string`; `blockedReason`: `string` \| `null`; `createdAt`: `number`; `followsTaskId`: `string` \| `null`; `id`: `string`; `kind`: `"task"`; `missionId`: `string` \| `null`; `outcome`: `"done"` \| `"blocked"` \| `null`; `project`: `string` \| `null`; `startedAt`: `number` \| `null`; `status`: `string`; `statusChangedAt`: `number` \| `null`; `title`: `string`; `type`: `string`; `waitsFor`: readonly [`PluginWorkWait`](PluginWorkWait.md)[]; \}\>

The lineage of a piece of work, API 40 (`ctx.missions.lineage`,
`ctx.kanban.lineage`, permissions `missions:read` and `kanban:read`): where a
mission or a task comes from, what it started, and where each part stands,
across projects and within what the caller may read. The events
`mission_outcome` and `mission_quiet` (`missions:read`) say when a delegated job
declares how it stands, or stops without a word; `job_settled` (`missions:read`
and `kanban:read`) says once that a whole job, its chain included, is over or stuck.
