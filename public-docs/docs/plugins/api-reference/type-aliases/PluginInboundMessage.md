
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: PluginInboundMessage

> **PluginInboundMessage** = `object`

Integration contracts and facades, available from apiVersion 3.

## Properties

### attachments?

> `optional` **attachments?**: readonly [`PluginInboundAttachment`](PluginInboundAttachment.md)[]

API 41. At most 10 files and 18 MB in all, already downloaded. The host
writes them in the mission's folder under names of its own. With one, `text`
may be empty.

***

### conversationKey?

> `optional` **conversationKey?**: `string`

API 41. Same connection and same key: the message goes on in the same
mission, after the earlier ones. A thread, a topic, a direct chat; at most
256 characters. Absent: one mission per message, as before.

***

### externalId

> **externalId**: `string`

Stable authenticated provider id, used for durable deduplication.

***

### place?

> `optional` **place?**: [`PluginMessagePlace`](PluginMessagePlace.md)

API 41. Where it was written.

***

### replyContext

> **replyContext**: [`PluginJsonValue`](PluginJsonValue.md)

JSON persisted for the response; must not contain credentials.

***

### sender?

> `optional` **sender?**: [`PluginMessageSender`](PluginMessageSender.md)

API 41. Who wrote it, by an id the platform authenticated.

***

### text

> **text**: `string`
