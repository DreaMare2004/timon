
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: PluginInboundResult

> **PluginInboundResult** = \{ `receiptId`: `string`; `status`: `"accepted"` \| `"duplicate"`; \} \| \{ `status`: `"claimed"`; \} \| \{ `notify`: `boolean`; `status`: `"refused"`; \}

What became of a message handed to `sink.message` (API 41).
- `accepted`: written on disk, the agent will get it. Acknowledge it to the platform.
- `duplicate`: this `externalId` was already accepted.
- `claimed`: it was the one-use code; its sender is now the connection's owner.
- `refused`: nobody allowed this sender here. The text went nowhere and the
  request waits in Timon. `notify` is true at most once a day per person:
  answer them then, and only then, that their request was passed on.
