
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: PluginContractCallContext

> **PluginContractCallContext** = [`PluginIntegrationCallContext`](PluginIntegrationCallContext.md) & `object`

What the host tells an implementer about a call. `identity` is the account the call acts for.

## Type Declaration

### callerPluginId

> `readonly` **callerPluginId**: `string`

Always the contract's owner: stamped by the host, never read from the request.

### contract

> `readonly` **contract**: `string`

Full contract name, `<owner>:<name>@<version>`.

### operation

> `readonly` **operation**: `string`

One of the contract's `operations`.
