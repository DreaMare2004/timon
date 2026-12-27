
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: CallView

> **CallView** = `object`

## Properties

### activity

> `readonly` **activity**: [`CallActivity`](CallActivity.md)

Meaningful while `live`. `working`: a request is with the agent.

***

### engine

> `readonly` **engine**: `object`

`account`: the name of the one it runs on, `null` when there is no choice of account.

#### account

> `readonly` **account**: `string` \| `null`

#### id

> `readonly` **id**: `string`

#### label

> `readonly` **label**: `string`

***

### interlocutor

> `readonly` **interlocutor**: `object`

#### agent

> `readonly` **agent**: `string`

#### label

> `readonly` **label**: `string`

#### missionId

> `readonly` **missionId**: `string` \| `null`

***

### muted

> `readonly` **muted**: `boolean`

***

### pendingRequests

> `readonly` **pendingRequests**: `number`

***

### phase

> `readonly` **phase**: [`CallPhase`](CallPhase.md)

***

### problem

> `readonly` **problem**: \{ `code`: [`VoiceErrorCode`](VoiceErrorCode.md); `message`: `string`; \} \| `null`

Already translated.

***

### startedAt

> `readonly` **startedAt**: `number` \| `null`

***

### turns

> `readonly` **turns**: readonly `object`[]

The last turns, oldest first, at most 20. Plain text.
