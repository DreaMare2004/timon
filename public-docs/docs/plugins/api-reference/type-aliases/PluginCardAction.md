
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: PluginCardAction

> **PluginCardAction** = `object`

A tap on a card Timon sent through this connection (API 42). `externalId` is
the platform's id of the tap, used to take it once. `data` is what the page
handed over, 1 to 4096 UTF-8 bytes: the agent reads it as data from an
untrusted third party. `sender` and `place` are those the platform
authenticated, never read from the page.

## Properties

### cardId

> **cardId**: `string`

***

### data

> **data**: `string`

***

### externalId

> **externalId**: `string`

***

### place?

> `optional` **place?**: [`PluginMessagePlace`](PluginMessagePlace.md)

***

### sender

> **sender**: [`PluginMessageSender`](PluginMessageSender.md)
