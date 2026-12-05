
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: RegisteredProfile

> **RegisteredProfile** = `Omit`\<[`BackendProfile`](BackendProfile.md), `"envFrom"` \| `"requiredEnv"` \| `"env"`\> & `object`

What a plugin may describe. Neither `envFrom` nor `requiredEnv`, which would
read the daemon's environment; nor a vault reference, which would take an
entry out without going through the plugin's `secrets:read` permission.

`env` is either fixed NON-secret values, or a FUNCTION called at every
mission launch: that is where a plugin reads `ctx.secrets` or refreshes a
short-lived token. A value computed at registration would be frozen for the
plugin's whole life.

## Type Declaration

### env?

> `optional` **env?**: `Record`\<`string`, `string`\> \| [`EnvResolver`](EnvResolver.md)
