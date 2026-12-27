
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: VoiceStartOptions

> **VoiceStartOptions** = `object`

## Properties

### account

> `readonly` **account**: `string` \| `null`

The `VoiceAccount` to run on, and no other. `null`: the engine's usual one.
It comes from the page: the engine's own routes check that it is still the person's.

***

### brief

> `readonly` **brief**: `string`

Whose voice it is, by name, and how it must behave in Timon: pass work on, never claim to have done it.

***

### callId

> `readonly` **callId**: `string`

The call, as Timon's daemon knows it: what the engine's own routes are given.

***

### context

> `readonly` **context**: `null` \| \{ `facts`: \{ `agent`: `string`; `backend?`: `string`; `model?`: `string`; \}; `history`: readonly `object`[]; \}

`null` unless the manifest declares `context: "history"`.

***

### language

> `readonly` **language**: `string` \| `null`

***

### microphone

> `readonly` **microphone**: [`VoiceMicrophone`](VoiceMicrophone.md)

***

### output

> `readonly` **output**: [`VoiceOutput`](VoiceOutput.md)

***

### signal

> `readonly` **signal**: `AbortSignal`

## Methods

### onEvent()

> **onEvent**(`event`): `void`

#### Parameters

##### event

[`VoiceEngineEvent`](VoiceEngineEvent.md)

#### Returns

`void`
