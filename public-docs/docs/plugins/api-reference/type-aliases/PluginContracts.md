
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: PluginContracts

> **PluginContracts** = `object`

API 39. Calls from the plugin that owns a contract to one implementer it
chose. Requests and replies are JSON within 256 KiB and 32 levels, and never
reach business events, workflows or triggers. Put no secret in them: each
plugin keeps its own.

## Methods

### call()

> **call**(`contract`, `implementer`, `operation`, `request`, `options?`): `Promise`\<[`PluginJsonValue`](PluginJsonValue.md)\>

Owner side. Calls exactly the `implementer` named, never another one in its
place. The account must be active and allowed to use both plugins. A job
names it in `ownerUserId` (`contracts:call:users`); a request can only name
its own. A failure throws an error with a `PluginContractErrorCode` in
`code`; aborting `signal` rejects with the signal's own reason.
`timeoutMs` can only shorten the contract's.

#### Parameters

##### contract

`string`

##### implementer

`string`

##### operation

`string`

##### request

[`PluginJsonValue`](PluginJsonValue.md)

##### options?

###### ownerUserId?

`string`

###### signal?

`AbortSignal`

###### timeoutMs?

`number`

#### Returns

`Promise`\<[`PluginJsonValue`](PluginJsonValue.md)\>

***

### define()

> **define**(`definition`): () => `void`

Owner side, `contracts:define`. Returns the function that withdraws the contract, which stops its calls.

#### Parameters

##### definition

[`PluginContractDefinition`](PluginContractDefinition.md)

#### Returns

() => `void`

***

### implement()

> **implement**(`contract`, `handler`): () => `void`

Implementer side, `contracts:implement`: signed plugins, or unsigned ones in
developer mode. The manifest lists the contract in `implements`. Works
before the owner defines it. Returns the function that stops implementing it.

#### Parameters

##### contract

`string`

##### handler

[`PluginContractHandler`](PluginContractHandler.md)

#### Returns

() => `void`

***

### implementers()

> **implementers**(`contract`, `options?`): `Promise`\<[`PluginContractImplementer`](PluginContractImplementer.md)[]\>

Owner side. The implementers the account may use: the account of the
request, or `ownerUserId` in a job (`contracts:call:users`).

#### Parameters

##### contract

`string`

##### options?

###### ownerUserId?

`string`

#### Returns

`Promise`\<[`PluginContractImplementer`](PluginContractImplementer.md)[]\>

***

### onImplementersChange()

> **onImplementersChange**(`contract`, `listener`): () => `void`

Owner side. Called after an implementer of the contract appears, goes or
reloads, outside any request: call `implementers` again. Returns the
function that stops listening.

#### Parameters

##### contract

`string`

##### listener

() => `void`

#### Returns

() => `void`
