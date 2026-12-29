
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: PluginLineageSeries

> **PluginLineageSeries** = `Readonly`\<\{ `id`: `string`; `pilot`: [`PluginLineageMission`](PluginLineageMission.md) \| `null`; `tasks`: [`PluginLineagePage`](PluginLineagePage.md)\<[`PluginLineageTask`](PluginLineageTask.md)\>; \}\>

A series as `ctx.series` shows it: `null` in a lineage when the caller may not open it.
