
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: PermissionRequest

> **PermissionRequest** = `object`

A tool use the agent wants approved, in protocol-neutral terms: the driver
 maps the agent's option ids back and forth, the runner never sees them.

## Properties

### input

> `readonly` **input**: `unknown`

Raw arguments of the call, for the classifier and the card.

***

### scopes?

> `readonly` `optional` **scopes?**: readonly [`ApprovalScope`](ApprovalScope.md)[]

Wider answers than "this once" that the agent understands. The card offers
 exactly these next to Allow, and nothing else is accepted back. Absent =
 Allow / Deny only.

***

### title

> `readonly` **title**: `string` \| `null`

***

### tool

> `readonly` **tool**: `string`

Tool name or kind as the agent labels it.

***

### toolCallId

> `readonly` **toolCallId**: `string` \| `null`
