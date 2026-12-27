
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: PluginTransportReply

> **PluginTransportReply** = `object`

Integration contracts and facades, available from apiVersion 3.

## Properties

### attachments?

> `optional` **attachments?**: readonly `object`[]

API 41. After the text is complete, one separate send per file, with
empty text, its own key and a null checkpoint. The host reads the copy
shown by the agent. No path or source URL is supplied.

***

### card?

> `optional` **card?**: [`PluginReplyCard`](PluginReplyCard.md)

API 42, only for a transport that declares `cards`. After the text and the
files, one separate send per card, with empty text, its own key and a null
checkpoint. `done: false` or a throw: the card is not sent again, and the
person gets its title in a short note.

***

### checkpoint

> **checkpoint**: [`PluginJsonValue`](PluginJsonValue.md)

Persisted progress for transports that send multiple fragments.

***

### idempotencyKey

> **idempotencyKey**: `string`

***

### replyContext

> **replyContext**: [`PluginJsonValue`](PluginJsonValue.md)

***

### text

> **text**: `string`
