
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: PluginTransportPrompt

> **PluginTransportPrompt** = [`PluginReplyTarget`](PluginReplyTarget.md) & `object`

Something the agent asks (API 41). A `permission` reaches the transport only
when the connection's owner wrote the message being answered, and only the
owner may answer it. A `question` takes the answer of the person who wrote
the message, or of the owner. Anything else stays in Timon.

## Type Declaration

### choices

> `readonly` **choices**: readonly `object`[]

Ids of at most 8 characters, so that `id` and a choice fit in a button. Empty: only free text.

### expiresAt

> `readonly` **expiresAt**: `number` \| `null`

### freeText

> `readonly` **freeText**: `boolean`

### id

> `readonly` **id**: `string`

Opaque, 16 characters, good for one answer.

### kind

> `readonly` **kind**: `"question"` \| `"permission"`

### multiple

> `readonly` **multiple**: `boolean`

### text

> `readonly` **text**: `string`

Masked.
