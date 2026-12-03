
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: ProviderMcpOptions

> **ProviderMcpOptions** = `object`

## Properties

### permissionPrompt?

> `readonly` `optional` **permissionPrompt?**: `boolean`

The CLI sends the tool uses it does not pre-allow to Timon's permission tool
(`--permission-prompt-tool`, the `mcp-bridge` model): the forms server then
lists `request`, and `permissionTool` is set. Default: forms only, which is
what a sandboxed or protocol-driven CLI needs.
