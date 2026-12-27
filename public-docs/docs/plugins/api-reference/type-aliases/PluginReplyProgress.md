
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: PluginReplyProgress

> **PluginReplyProgress** = [`PluginReplyTarget`](PluginReplyTarget.md) & `object`

`waiting`: the agent waits for an answer only Timon can take.

## Type Declaration

### state

> `readonly` **state**: `"working"` \| `"waiting"`

### text

> `readonly` **text**: `string` \| `null`

What the agent wrote so far in this turn, masked, 4 000 characters at most; null before its first words.
