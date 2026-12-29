
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: PluginContractHandler

> **PluginContractHandler** = (`context`, `request`) => [`PluginJsonValue`](PluginJsonValue.md) \| `Promise`\<[`PluginJsonValue`](PluginJsonValue.md)\>

Runs inside the account the call acts for. Stop when `context.signal` aborts: the reply is dropped by then.

## Parameters

### context

[`PluginContractCallContext`](PluginContractCallContext.md)

### request

[`PluginJsonValue`](PluginJsonValue.md)

## Returns

[`PluginJsonValue`](PluginJsonValue.md) \| `Promise`\<[`PluginJsonValue`](PluginJsonValue.md)\>
