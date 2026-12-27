
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: PluginCardResult

> **PluginCardResult** = \{ `receiptId`: `string`; `status`: `"accepted"` \| `"duplicate"`; \} \| \{ `status`: `"forbidden"` \| `"gone"`; \}

`accepted`: written on disk, the agent will get it. `duplicate`: this
`externalId` was already taken. `forbidden`: this person may not act on this
card. `gone`: no such card in this conversation, or no longer.
