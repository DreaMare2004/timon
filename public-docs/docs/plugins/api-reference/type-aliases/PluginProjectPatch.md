
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: PluginProjectPatch

> **PluginProjectPatch** = `Partial`\<`Omit`\<[`PluginProjectInput`](PluginProjectInput.md), `"slug"` \| `"cwd"`\>\> & `object`

Fields of `PluginProjectInput` to change; an empty string clears `workspace`, `speech`, `icon`, `kind`.

## Type Declaration

### cwd?

> `optional` **cwd?**: `string`

Accepted only while the project has no working directory yet.
