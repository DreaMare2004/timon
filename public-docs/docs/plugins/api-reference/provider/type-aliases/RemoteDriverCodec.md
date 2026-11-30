
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: RemoteDriverCodec

> **RemoteDriverCodec** = `object`

## Properties

### kind

> `readonly` **kind**: `"driver"`

## Methods

### extractSessionId()?

> `optional` **extractSessionId**(`ev`): `string` \| `null`

#### Parameters

##### ev

[`NormalizedEvent`](NormalizedEvent.md)

#### Returns

`string` \| `null`

***

### openSession()

> **openSession**(`args`): [`SessionDriver`](../interfaces/SessionDriver.md)

#### Parameters

##### args

`Omit`\<[`RemoteSessionOpenArgs`](RemoteSessionOpenArgs.md), `"launch"` \| `"env"` \| `"profileId"`\> & `Partial`\<`Pick`\<[`RemoteSessionOpenArgs`](RemoteSessionOpenArgs.md), `"launch"` \| `"env"` \| `"profileId"`\>\>

#### Returns

[`SessionDriver`](../interfaces/SessionDriver.md)
