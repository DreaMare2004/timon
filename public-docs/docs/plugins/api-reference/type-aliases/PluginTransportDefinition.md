
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: PluginTransportDefinition

> **PluginTransportDefinition** = [`PluginIntegrationDefinition`](PluginIntegrationDefinition.md) & `object`

Integration contracts and facades, available from apiVersion 3.

## Type Declaration

### access?

> `optional` **access?**: `"host"` \| `"transport"`

API 41. Who decides which people reach the agent. `host`: Timon, with the
connection's owner, its places and its requests; everyone else is refused.
`transport`: this code already did. Default: `host` with `listen`,
`transport` without.

### cards?

> `optional` **cards?**: [`PluginTransportCards`](PluginTransportCards.md)

API 42. Accept card steps in `send`: the HTML cards an agent shows while it
answers a message of this transport. Absent: cards stay in Timon, as
before. Taps come back through `sink.cardAction`, so they need `listen`.

### configSchema

> **configSchema**: [`PluginIntegrationSchema`](PluginIntegrationSchema.md)

### sendsAttachments?

> `optional` **sendsAttachments?**: `boolean`

API 41. Accept file steps in send. Return done only after delivery.
A refusal, interrupted attempt or incomplete step gets a text notice
instead of a retry. With `listen`, a file waits until the listener is
online. A file step has two minutes, or `timeoutMs` when it is longer.
Without this flag the notice accompanies the text.

### timeoutMs?

> `optional` **timeoutMs?**: `number`

### listen()?

> `optional` **listen**(`context`, `sink`): [`PluginIntegrationDisposer`](PluginIntegrationDisposer.md) \| `Promise`\<[`PluginIntegrationDisposer`](PluginIntegrationDisposer.md)\>

API 41. Opens the outgoing connection that receives this connection's
messages, and returns what closes it. `timeoutMs` bounds the opening only;
`context.signal` aborts when the host stops the listener. The host never
runs two of them for one connection, provided the disposer waits for the
end of what it closes.

#### Parameters

##### context

[`PluginTransportContext`](PluginTransportContext.md)

##### sink

[`PluginTransportSink`](PluginTransportSink.md)

#### Returns

[`PluginIntegrationDisposer`](PluginIntegrationDisposer.md) \| `Promise`\<[`PluginIntegrationDisposer`](PluginIntegrationDisposer.md)\>

### onAccepted()?

> `optional` **onAccepted**(`context`, `target`): `void` \| `Promise`\<`void`\>

API 41. The message is durable and waits for the agent. The four hooks are best effort: a failure is logged, never retried.

#### Parameters

##### context

[`PluginTransportContext`](PluginTransportContext.md)

##### target

[`PluginReplyTarget`](PluginReplyTarget.md)

#### Returns

`void` \| `Promise`\<`void`\>

### onFinished()?

> `optional` **onFinished**(`context`, `result`): `void` \| `Promise`\<`void`\>

API 41. The reply was sent, or given up (`failed`).

#### Parameters

##### context

[`PluginTransportContext`](PluginTransportContext.md)

##### result

[`PluginReplyTarget`](PluginReplyTarget.md) & `object`

#### Returns

`void` \| `Promise`\<`void`\>

### onProgress()?

> `optional` **onProgress**(`context`, `progress`): `void` \| `Promise`\<`void`\>

API 41. Every few seconds while the agent works.

#### Parameters

##### context

[`PluginTransportContext`](PluginTransportContext.md)

##### progress

[`PluginReplyProgress`](PluginReplyProgress.md)

#### Returns

`void` \| `Promise`\<`void`\>

### onQuestion()?

> `optional` **onQuestion**(`context`, `prompt`): `void` \| `Promise`\<`void`\>

API 41. Needs `questions:answer`.

#### Parameters

##### context

[`PluginTransportContext`](PluginTransportContext.md)

##### prompt

[`PluginTransportPrompt`](PluginTransportPrompt.md)

#### Returns

`void` \| `Promise`\<`void`\>

### places()?

> `optional` **places**(`context`, `options`): [`PluginTransportPlaces`](PluginTransportPlaces.md) \| `Promise`\<[`PluginTransportPlaces`](PluginTransportPlaces.md)\>

API 41. The places the bot can write to, for the owner to choose from in Timon.

#### Parameters

##### context

[`PluginTransportContext`](PluginTransportContext.md)

##### options

###### cursor?

`string`

#### Returns

[`PluginTransportPlaces`](PluginTransportPlaces.md) \| `Promise`\<[`PluginTransportPlaces`](PluginTransportPlaces.md)\>

### post()?

> `optional` **post**(`context`, `post`): \{ `messageId?`: `string`; \} \| `Promise`\<\{ `messageId?`: `string`; \}\>

API 41. Writes in a place the owner opened to agents.

#### Parameters

##### context

[`PluginTransportContext`](PluginTransportContext.md)

##### post

[`PluginTransportPost`](PluginTransportPost.md)

#### Returns

\{ `messageId?`: `string`; \} \| `Promise`\<\{ `messageId?`: `string`; \}\>

### receive()?

> `optional` **receive**(`context`, `request`): [`PluginInboundMessage`](PluginInboundMessage.md) \| `Promise`\<[`PluginInboundMessage`](PluginInboundMessage.md) \| `null`\> \| `null`

Throw on failed authentication; null acknowledges an authenticated ignored
event. Optional from API 41 when `listen` exists: the connection then has no
inbound HTTP route.

#### Parameters

##### context

[`PluginTransportContext`](PluginTransportContext.md)

##### request

[`PluginTransportRequest`](PluginTransportRequest.md)

#### Returns

[`PluginInboundMessage`](PluginInboundMessage.md) \| `Promise`\<[`PluginInboundMessage`](PluginInboundMessage.md) \| `null`\> \| `null`

### send()

> **send**(`context`, `reply`): [`PluginTransportDelivery`](PluginTransportDelivery.md) \| `Promise`\<[`PluginTransportDelivery`](PluginTransportDelivery.md)\>

One bounded send step. The host persists its checkpoint before continuing.

#### Parameters

##### context

[`PluginTransportContext`](PluginTransportContext.md)

##### reply

[`PluginTransportReply`](PluginTransportReply.md)

#### Returns

[`PluginTransportDelivery`](PluginTransportDelivery.md) \| `Promise`\<[`PluginTransportDelivery`](PluginTransportDelivery.md)\>
