
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: SpeechEngine

> **SpeechEngine** = `object`

`speech.engine`, permission `speech:engine`: text in, sound out.

## Properties

### id

> `readonly` **id**: `string`

***

### label

> `readonly` **label**: `string`

***

### languages

> `readonly` **languages**: [`VoiceLanguages`](VoiceLanguages.md)

## Methods

### availability()

> **availability**(): `Promise`\<[`VoiceAvailability`](VoiceAvailability.md)\>

#### Returns

`Promise`\<[`VoiceAvailability`](VoiceAvailability.md)\>

***

### start()

> **start**(`options`): `Promise`\<[`SpeechSession`](SpeechSession.md)\>

#### Parameters

##### options

[`SpeechStartOptions`](SpeechStartOptions.md)

#### Returns

`Promise`\<[`SpeechSession`](SpeechSession.md)\>

***

### voices()

> **voices**(): `Promise`\<readonly [`SpeechVoice`](SpeechVoice.md)[]\>

#### Returns

`Promise`\<readonly [`SpeechVoice`](SpeechVoice.md)[]\>
