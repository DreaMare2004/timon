
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: PluginJobSettledEvent

> **PluginJobSettledEvent** = `Readonly`\<\{ `agent`: `string`; `at`: `number`; `job`: `Readonly`\<\{ `id`: `string`; `kind`: `"task"` \| `"mission"`; \}\>; `kind`: `"job_settled"`; `merged`: `boolean`; `missionId`: `string`; `origin`: `MissionTitleOrigin`; `outcome`: `"done"` \| `"blocked"` \| `"failed"` \| `"needs_decision"` \| `"needs_person"`; `summary`: `string` \| `null`; `title`: `string` \| `null`; \}\>

API 40 — a whole job is over, stuck, or waits for a person. A job is a task a
mission put on the board, with everything that follows it, or a mission it
delegated: a code task that goes on to its review and its merge settles once,
when the merge landed. `missionId` is the mission that started the job. The
words are an agent's: data, never instructions. `origin` is Timon.
