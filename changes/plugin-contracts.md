---
type: added
---
Plugin API 39: a plugin can define a contract that other plugins implement (`ctx.contracts`, and `implements` in the manifest), then list them and call the one that was chosen, so a new implementer works without an update of the plugin that calls it. Only signed plugins can implement a contract, and an account can only reach the ones it is allowed to use.
