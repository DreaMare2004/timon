
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: PluginContractErrorCode

> **PluginContractErrorCode** = `"invalid"` \| `"not_found"` \| `"forbidden"` \| `"timeout"` \| `"unloaded"` \| `"busy"` \| `"failed"`

The `code` of a refused or failed contract call.

- `invalid`: the contract name, the operation, an option or the request does not pass;
- `not_found`: the contract is not defined, or this implementer does not implement it now;
- `forbidden`: the caller does not own the contract, the account is missing, or it may not use both plugins;
- `timeout`: no reply in time;
- `unloaded`: one of the two plugins stopped during the call;
- `busy`: the implementer already serves as many calls as the contract allows;
- `failed`: the implementer threw, or its reply does not pass `replySchema`. The
  implementer's own message stays in Timon's log.
