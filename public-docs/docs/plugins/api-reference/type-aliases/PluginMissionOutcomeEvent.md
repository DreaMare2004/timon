
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: PluginMissionOutcomeEvent

> **PluginMissionOutcomeEvent** = `Readonly`\<\{ `agent`: `string`; `at`: `number`; `kind`: `"mission_outcome"`; `missionId`: `string`; `origin`: `MissionTitleOrigin`; `outcome`: `"done"` \| `"blocked"` \| `"needs_decision"`; \}\>

API 40 — a delegated mission said how its job stands. `origin` is the mission
itself (`{ kind: 'agent', id: missionId }`). A `done` may still wait for work
the mission started: `ctx.missions.lineage` tells.
