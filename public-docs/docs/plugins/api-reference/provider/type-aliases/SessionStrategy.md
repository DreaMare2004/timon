
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: SessionStrategy

> **SessionStrategy** = `object`

## Properties

### compact?

> `readonly` `optional` **compact?**: [`NativeCompact`](NativeCompact.md)

***

### maxPromptBytes?

> `readonly` `optional` **maxPromptBytes?**: `number`

***

### resumable

> `readonly` **resumable**: `boolean`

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

#### Parameters

##### stderr

`string`

#### Returns

`boolean`

***

### setModel()?

> `optional` **setModel**(`io`, `model`): `Promise`\<`boolean`\>

#### Parameters

##### io

[`SessionStdio`](SessionStdio.md)

##### model

`string`

#### Returns

`Promise`\<`boolean`\>
