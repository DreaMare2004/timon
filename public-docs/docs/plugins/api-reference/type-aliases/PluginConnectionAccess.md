
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: PluginConnectionAccess

> **PluginConnectionAccess** = `object`

Listening transports, followed conversations, prompts and access, available from apiVersion 41.

## Properties

### owner

> `readonly` **owner**: \{ `id`: `string`; `name`: `string` \| `null`; \} \| `null`

The platform identity of the account that owns the connection; null until claimed.

***

### people

> `readonly` **people**: readonly [`PluginConnectionPerson`](PluginConnectionPerson.md)[]

***

### places

> `readonly` **places**: readonly [`PluginConnectionPlace`](PluginConnectionPlace.md)[]

***

### refused

> `readonly` **refused**: readonly [`PluginConnectionPerson`](PluginConnectionPerson.md)[]

Turned down: they ask no more until allowed or forgotten.

***

### requests

> `readonly` **requests**: readonly [`PluginConnectionPerson`](PluginConnectionPerson.md)[]
