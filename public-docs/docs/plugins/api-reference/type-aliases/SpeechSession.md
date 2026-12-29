
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: SpeechSession

> **SpeechSession** = `object`

## Methods

### interrupt()

> **interrupt**(): `void`

#### Returns

`void`

***

### speak()

> **speak**(`text`): `Promise`\<`"done"` \| `"interrupted"`\>

One sentence or more, spoken in order. Resolves when heard.

#### Parameters

##### text

`string`

#### Returns

`Promise`\<`"done"` \| `"interrupted"`\>

***

### stop()

> **stop**(): `void`

#### Returns

`void`
