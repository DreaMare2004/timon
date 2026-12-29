
<!-- Generated file. Do not edit by hand. Run npm run gen:sdk. -->

# Type Alias: VoiceErrorCode

> **VoiceErrorCode** = `"unavailable"` \| `"needs-setup"` \| `"busy"` \| `"denied"` \| `"quota"` \| `"account"` \| `"network"` \| `"crashed"` \| `"unsupported"`

`quota`: the limit of the account is reached. `account`: the account asked
for can no longer be used. Sent as a fatal `error`, by a `start()` that then
rejects or during the call, both let the call go on with another account.
