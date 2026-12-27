
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: PluginMissionLineage

> **PluginMissionLineage** = `Readonly`\<\{ `children`: [`PluginLineagePage`](PluginLineagePage.md)\<[`PluginLineageMission`](PluginLineageMission.md)\>; `mission`: [`PluginLineageMission`](PluginLineageMission.md); `parent`: [`PluginLineageMission`](PluginLineageMission.md) \| `null`; `series`: [`PluginLineageSeries`](PluginLineageSeries.md) \| `null`; `tasks`: [`PluginLineagePage`](PluginLineagePage.md)\<[`PluginLineageTask`](PluginLineageTask.md)\>; \}\>

The lineage of a piece of work, API 40 (`ctx.missions.lineage`,
`ctx.kanban.lineage`, permissions `missions:read` and `kanban:read`): where a
mission or a task comes from, what it started, and where each part stands,
across projects and within what the caller may read. The events
`mission_outcome` and `mission_quiet` (`missions:read`) say when a delegated job
declares how it stands, or stops without a word; `job_settled` (`missions:read`
and `kanban:read`) says once that a whole job, its chain included, is over or stuck.
