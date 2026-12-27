
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: VoiceHostApi

> **VoiceHostApi** = `object`

## Methods

### onAnswer()

> **onAnswer**(`engineId`, `say`): () => `void`

An engine whose link lives in the daemon says answers itself, page frozen
or not. `true`: said, the page is not asked. Called once per `requestId`.

#### Parameters

##### engineId

`string`

##### say

(`callId`, `utterance`) => `Promise`\<`boolean`\>

#### Returns

() => `void`

***

### onCallEnded()

> **onCallEnded**(`listener`): () => `void`

The call is over, whatever ended it: free what the engine keeps for it.

#### Parameters

##### listener

(`callId`) => `void`

#### Returns

() => `void`

***

### ownsCall()

> **ownsCall**(`request`, `callId`): `boolean`

Whether the signed-in person behind this request owns this live call. Every engine route asks it.

#### Parameters

##### request

`unknown`

##### callId

`string`

#### Returns

`boolean`
