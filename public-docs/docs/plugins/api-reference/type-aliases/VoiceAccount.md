
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: VoiceAccount

> **VoiceAccount** = `object`

One of the person's own accounts an engine can run on.

## Properties

### detail?

> `readonly` `optional` **detail?**: `string`

Settings only. A plan or identity already visible to this person, up to 254 characters. Never stored with the choice.

***

### id

> `readonly` **id**: `string`

Opaque to Timon, which keeps it and hands it back to `start()`. 200 characters at most.

***

### label

> `readonly` **label**: `string`

The name the person knows it by, 80 characters at most. Never a secret.

***

### reopensAt?

> `readonly` `optional` **reopensAt?**: `number`

When it can answer again, in epoch milliseconds. Left out unless the service said it.

***

### usable

> `readonly` **usable**: `boolean`

`false`: it cannot answer now, its limit is reached for instance. It is then tried last.
