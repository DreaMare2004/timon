# Contract owner template

A starting point for a plugin that works with several interchangeable plugins
without naming any of them. It defines the contract
`contract-owner-example:codec@1`: two operations, `encode` and `decode`, whose
request and reply are both `{ "text": "…" }`. Read `lib/index.js`, copy the
folder, change the manifest `id`, then define your own operations and schemas.

[`plugin-contract-implementer`](../plugin-contract-implementer/README.md) is
the other half: install this one first, then that one.

```sh
timon plugin add ./examples/plugin-contract-owner
timon plugin add ./examples/plugin-contract-implementer
```

Both are unsigned: turn on developer mode first.

## Routes

Under `/api/plugins/contract-owner-example`, for a signed-in account:

- `GET /implementers` lists the plugins that implement the contract and that
  the account may use: `pluginId`, `label` and `ready`.
- `POST /call` with
  `{ "implementer": "contract-implementer-example", "operation": "encode", "text": "Hello" }`
  answers `{ "text": "SGVsbG8=" }`.

A call reaches the implementer named and no other. When that one is gone, the
answer is a 404 `not_found`; when it stops during the call, a 503 `unloaded`.
Nothing falls back to another implementer.

## Permissions

Needs API 39 and `contracts:define`. The routes act for the account of the
request. To call an implementer from a background job, add the sensitive
`contracts:call:users` and pass `{ ownerUserId }` to `implementers` and `call`.
