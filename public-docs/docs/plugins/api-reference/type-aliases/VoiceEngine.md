
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: VoiceEngine

> **VoiceEngine** = `object`

`voice.engine`, permission `voice:engine`: listens, handles turns, speaks.

## Properties

### accountProvider?

> `readonly` `optional` **accountProvider?**: `string`

The service whose accounts the person picks for calls, up to 80 characters.

***

### capabilities

> `readonly` **capabilities**: `object`

#### bargeIn

> `readonly` **bargeIn**: `boolean`

The person can cut the voice by speaking.

#### verbatim

> `readonly` **verbatim**: `boolean`

`answer` is read word for word; otherwise the service rephrases it.

***

### id

> `readonly` **id**: `string`

***

### label

> `readonly` **label**: `string`

***

### languages

> `readonly` **languages**: [`VoiceLanguages`](VoiceLanguages.md)

## Methods

### accounts()?

> `optional` **accounts**(`options?`): `Promise`\<readonly [`VoiceAccount`](VoiceAccount.md)[]\>

Only for an engine that runs on accounts: those the signed-in person may
use, their usual one first, 50 at most. With two or more, the person picks
one or leaves it to Timon, which starts the engine again on the next one when
an account is refused, at the start or during the call. Each is tried once a call.
Include account details only when the picker asks for them with `forSettings`.

#### Parameters

##### options?

###### forSettings

`boolean`

#### Returns

`Promise`\<readonly [`VoiceAccount`](VoiceAccount.md)[]\>

***

### availability()

> **availability**(): `Promise`\<[`VoiceAvailability`](VoiceAvailability.md)\>

#### Returns

`Promise`\<[`VoiceAvailability`](VoiceAvailability.md)\>

***

### start()

> **start**(`options`): `Promise`\<[`VoiceEngineSession`](VoiceEngineSession.md)\>

#### Parameters

##### options

[`VoiceStartOptions`](VoiceStartOptions.md)

#### Returns

`Promise`\<[`VoiceEngineSession`](VoiceEngineSession.md)\>
