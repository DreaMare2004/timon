
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: PluginTransportSink

> **PluginTransportSink** = `object`

What a listener reports to the host (API 41). Every method throws `closed` once the host stopped the listener.

## Methods

### answer()

> **answer**(`promptId`, `choice`, `senderId`): `Promise`\<[`PluginPromptOutcome`](PluginPromptOutcome.md)\>

Answers a prompt received by `onQuestion`.

#### Parameters

##### promptId

`string`

##### choice

[`PluginPromptChoice`](PluginPromptChoice.md)

##### senderId

`string`

#### Returns

`Promise`\<[`PluginPromptOutcome`](PluginPromptOutcome.md)\>

***

### cardAction()

> **cardAction**(`action`): `Promise`\<[`PluginCardResult`](PluginCardResult.md)\>

API 42. Hands over a tap on a card of this connection. Only the connection's
owner, or the person whose message the card answered while they are still
allowed there, gets through; the tap then goes on in the mission that showed
the card. It is never an answer to a question or a permission, and allows
nothing. Same errors as `message`.

#### Parameters

##### action

[`PluginCardAction`](PluginCardAction.md)

#### Returns

`Promise`\<[`PluginCardResult`](PluginCardResult.md)\>

***

### claimOwner()

> **claimOwner**(`sender`): `Promise`\<`boolean`\>

Makes this person the connection's owner without the code, when the
platform itself proves they opened the link shown in Timon. False unless
someone started a claim in Timon that is still open; it is spent by the call.

#### Parameters

##### sender

[`PluginMessageSender`](PluginMessageSender.md)

#### Returns

`Promise`\<`boolean`\>

***

### message()

> **message**(`message`): `Promise`\<[`PluginInboundResult`](PluginInboundResult.md)\>

Resolves once the message is durable: same deduplication, limits and checks as the HTTP route.

#### Parameters

##### message

[`PluginInboundMessage`](PluginInboundMessage.md)

#### Returns

`Promise`\<[`PluginInboundResult`](PluginInboundResult.md)\>

***

### status()

> **status**(`state`, `reason?`): `void`

`connecting` while the transport reconnects on its own. `error` ends this
listener: the host closes it and calls `listen` again after a growing delay.
`reason` is shown in Timon, masked: never a credential.

#### Parameters

##### state

[`PluginListenerState`](PluginListenerState.md)

##### reason?

`string`

#### Returns

`void`

***

### stop()

> **stop**(`conversationKey`, `senderId`): `Promise`\<`boolean`\>

Stops the turn under way in a conversation, for the person whose message
opened it or the connection's owner. False when there is nothing they may stop.

#### Parameters

##### conversationKey

`string`

##### senderId

`string`

#### Returns

`Promise`\<`boolean`\>
