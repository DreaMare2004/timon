
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: PluginReplyCard

> **PluginReplyCard** = `object`

An HTML card the agent showed with `ui_render` in this turn (API 42). `html`
is the page the agent wrote, with the vault's values masked and without the
`timon.*` bridge of the app: what the platform needs in its place is the
transport's to add. `title` is one line, to show beside the card.

## Properties

### expectsReply

> `readonly` **expectsReply**: `boolean`

The page calls `timon.submit(object)` and waits for that answer.

***

### height

> `readonly` **height**: `number` \| `null`

Initial height in pixels the agent asked for, or null.

***

### html

> `readonly` **html**: `string`

***

### id

> `readonly` **id**: `string`

16 characters. Give it back to `sink.cardAction` when the person acts on this card.

***

### title

> `readonly` **title**: `string`
