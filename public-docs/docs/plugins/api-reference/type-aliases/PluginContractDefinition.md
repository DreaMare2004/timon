
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: PluginContractDefinition

> **PluginContractDefinition** = [`PluginIntegrationDefinition`](PluginIntegrationDefinition.md) & `object`

API 39. A contract one plugin owns and others implement, e.g. an `exporter`
contract with one plugin per file format. The host names it
`<owner>:<name>@<version>`: an implementer names the owner, and the owner
never has to name an implementer.

## Type Declaration

### concurrency?

> `optional` **concurrency?**: `number`

Calls one implementer may serve at the same time, 1 to 16. Default 4. One more is refused with `busy`.

### operations

> **operations**: readonly `string`[]

What an implementer can be asked to do: 1 to 64 distinct names, e.g. `['describe', 'export']`.

### replySchema

> **replySchema**: [`PluginIntegrationSchema`](PluginIntegrationSchema.md)

Validates every reply, before the owner sees it.

### requestSchema

> **requestSchema**: [`PluginIntegrationSchema`](PluginIntegrationSchema.md)

Validates every request, before the implementer sees it.

### timeoutMs?

> `optional` **timeoutMs?**: `number`

Ceiling of each call, 1 to 300000 ms. Default 30000.
