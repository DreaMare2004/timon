
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: SessionStrategy

> **SessionStrategy** = `object`

How the provider keeps and finds its conversation again.

## Properties

### compact?

> `readonly` `optional` **compact?**: [`NativeCompact`](NativeCompact.md)

How the agent compacts its OWN session in place: either by receiving
`command` as the message of a turn (Claude Code's `/compact`), or by
running a provider-specific protocol hook (`run`, e.g. Codex App Server
`thread/compact/start`). The conversation goes on in the same mission and
session, with a shorter context. Absent = no native compaction; Timon then
summarizes the transcript and forks a new mission.
A `process-per-turn` launch sees a command turn with
`BuildSpawnOpts.agentCommand: true`, so a CLI that reads a leading `/` as
plain text by default (Grok's `--verbatim`) can let the command through.

***

### maxPromptBytes?

> `readonly` `optional` **maxPromptBytes?**: `number`

Ceiling, in UTF-8 bytes, of the kickoff message (argv-borne prompts).

***

### resumable

> `readonly` **resumable**: `boolean`

Does a new process find the thread again? Cf. `Backend.sessionResumable`.

***

### rewind?

> `readonly` `optional` **rewind?**: (`ctx`) => `Promise`\<\{ `resume`: `string` \| `null`; `resumeAt?`: `string`; \}\>

#### Parameters

##### ctx

###### events

readonly `object`[]

###### missionId

`string`

###### scratch

`string` \| `null`

###### sessionId

`string`

#### Returns

`Promise`\<\{ `resume`: `string` \| `null`; `resumeAt?`: `string`; \}\>

***

### store

> `readonly` **store**: [`SessionStore`](SessionStore.md)

## Methods

### notFound()?

> `optional` **notFound**(`stderr`): `boolean`

Does this stderr chunk say the session to resume no longer exists?

#### Parameters

##### stderr

`string`

#### Returns

`boolean`

***

### setModel()?

> `optional` **setModel**(`io`, `model`): `Promise`\<`boolean`\>

Switches the model of the live process, with no respawn. Only a process that
outlives a turn has anything to switch (`stdio-persistent`); resolves `true`
when the CLI confirmed. Absent = no live switch.

#### Parameters

##### io

[`SessionStdio`](SessionStdio.md)

##### model

`string`

#### Returns

`Promise`\<`boolean`\>
