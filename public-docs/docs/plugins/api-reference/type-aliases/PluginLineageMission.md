
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: PluginLineageMission

> **PluginLineageMission** = `Readonly`\<\{ `agent`: `string`; `blockedReason`: `string` \| `null`; `endedAt`: `number` \| `null`; `id`: `string`; `kind`: `"mission"`; `outcome`: `"done"` \| `"blocked"` \| `"needs_decision"` \| `"no_conclusion"` \| `null`; `project`: `string` \| `null`; `startedAt`: `number`; `status`: `string`; `taskId`: `string` \| `null`; `title`: `string` \| `null`; `waitsFor`: readonly [`PluginWorkWait`](PluginWorkWait.md)[]; `working`: `boolean`; \}\>

The lineage of a piece of work, API 40 (`ctx.missions.lineage`,
`ctx.kanban.lineage`, permissions `missions:read` and `kanban:read`): where a
mission or a task comes from, what it started, and where each part stands,
across projects and within what the caller may read. The events
`mission_outcome` and `mission_quiet` (`missions:read`) say when a delegated job
declares how it stands, or stops without a word; `job_settled` (`missions:read`
and `kanban:read`) says once that a whole job, its chain included, is over or stuck.
