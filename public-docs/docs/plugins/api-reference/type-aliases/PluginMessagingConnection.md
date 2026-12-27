
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: PluginMessagingConnection

> **PluginMessagingConnection** = [`PluginConnection`](PluginConnection.md) & `object`

Integration contracts and facades, available from apiVersion 3.

## Type Declaration

### agent

> `readonly` **agent**: `string`

### enabled

> `readonly` **enabled**: `boolean`

### idleMinutes?

> `readonly` `optional` **idleMinutes?**: `number`

API 41: minutes without a message after which the next one of a followed
conversation opens a new mission. 0 = never. Absent: 30.

### revision

> `readonly` **revision**: `number`
