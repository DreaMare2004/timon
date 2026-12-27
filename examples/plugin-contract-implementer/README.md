# Contract implementer template

A starting point for a plugin that implements a contract another plugin owns.
It answers `contract-owner-example:codec@1`, defined by
[`plugin-contract-owner`](../plugin-contract-owner/README.md), in base64. Copy
the folder, change the manifest `id`, then replace the body of the handler in
`lib/index.js`. Several plugins can implement the same contract side by side:
its owner chooses which one to call.

Three lines of the manifest do the work:

- `requires` names the owner and the oldest version that will do. Without it
  this plugin stays installed but does not start.
- `permissions` holds `contracts:implement` (sensitive: the plugin receives the
  owner's requests and acts for the account behind each one).
- `implements` lists the full name of the contract. A name absent from it
  cannot be implemented.

Needs API 39. Implementing a contract takes a signed plugin, or developer mode
for an unsigned one such as this template.

The handler receives a request that already passed the owner's schema, and its
reply is checked the same way. When it throws, the owner only learns that the
call failed; the message stays in Timon's log. Its `context.signal` aborts when
the call times out or when either plugin stops.
