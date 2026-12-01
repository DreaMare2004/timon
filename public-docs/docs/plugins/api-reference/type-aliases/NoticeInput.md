
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: NoticeInput

> **NoticeInput** = `object`

A bottom-left notice card (client API 17): not a toast, it stays until an
action or its × takes it away. `id`: 1-96 letters, digits, `.`, `_`, `:` or
`-`, scoped to the plugin; carry a version in it for a card that must come
back for each version. `title` up to 120 characters, `body` up to 400, both
plain text; two actions at most, labels up to 40. `tone` defaults to `info`,
`dismissible` to `true`: closing is remembered for the account, on every
client. `icon`: a brand logo instead of the tone's icon.

`afterDays` (client API 21): the card waits until that many days have passed
since the account first opened Timon (a whole number, 0 to 365), a date the
daemon keeps per account, so every client counts the same. Without it, the
card shows at once. A Timon older than API 21 ignores the field and shows
the card at once: declare `apiVersion` 21 when the wait matters.

## Properties

### actions?

> `optional` **actions?**: readonly [`NoticeAction`](NoticeAction.md)[]

***

### afterDays?

> `optional` **afterDays?**: `number`

***

### body?

> `optional` **body?**: `string`

***

### dismissible?

> `optional` **dismissible?**: `boolean`

***

### icon?

> `optional` **icon?**: [`NoticeIcon`](NoticeIcon.md)

***

### id

> **id**: `string`

***

### title

> **title**: `string`

***

### tone?

> `optional` **tone?**: [`NoticeTone`](NoticeTone.md)
