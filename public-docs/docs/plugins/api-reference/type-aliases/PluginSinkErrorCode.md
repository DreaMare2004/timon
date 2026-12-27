
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: PluginSinkErrorCode

> **PluginSinkErrorCode** = `"invalid"` \| `"rate_limited"` \| `"unavailable"` \| `"closed"`

`code` of an error thrown by a sink (API 41). `rate_limited`, `unavailable`:
nothing was written, so do not acknowledge and offer the message again later.
`invalid`: it will never be accepted. `closed`: this listener was stopped.
