
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: PluginConnectionStatus

> **PluginConnectionStatus** = `object`

Whether a connection receives (API 41). `off`: disabled, or its transport is not loaded or does not listen.

## Properties

### reason

> `readonly` **reason**: `string` \| `null`

Masked.

***

### retryAt

> `readonly` **retryAt**: `number` \| `null`

When the host tries again; null unless `state` is `error`.

***

### since

> `readonly` **since**: `number`

***

### state

> `readonly` **state**: `"off"` \| [`PluginListenerState`](PluginListenerState.md)
