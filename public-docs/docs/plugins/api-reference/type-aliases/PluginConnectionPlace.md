
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: PluginConnectionPlace

> **PluginConnectionPlace** = [`PluginMessagePlace`](PluginMessagePlace.md) & `object`

A place the owner opened in Timon (API 41).

## Type Declaration

### members

> `readonly` **members**: `"listed"` \| `"everyone"`

`listed`: only the people allowed there. `everyone`: anyone who can write there.

### post

> `readonly` **post**: `boolean`

Agents may write there on their own (`connection_post`).
