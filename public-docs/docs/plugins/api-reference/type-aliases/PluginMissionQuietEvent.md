
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: PluginMissionQuietEvent

> **PluginMissionQuietEvent** = `Readonly`\<\{ `agent`: `string`; `at`: `number`; `kind`: `"mission_quiet"`; `missionId`: `string`; `origin`: `MissionTitleOrigin`; \}\>

API 40 — a delegated job stopped without a conclusion: it waits for nothing
and declared nothing. `origin` is Timon (`{ kind: 'system', id: null }`),
which noticed the silence.
