---
title: Contracts between plugins
sidebar_position: 14.57
---

Your plugin can work with several interchangeable plugins without naming any of them. It defines a **contract**: a few operations, and the shape of their requests and replies. Other plugins implement it, and yours lists them and calls the one it chose. Requires `apiVersion: 39`.

- The **owner** defines the contract. Only the owner can list its implementers and call them.
- An **implementer** names the contract in its manifest and answers the calls. Several can implement the same contract side by side.

The dependency goes one way: an implementer names the owner, never the reverse. A new implementer works with an owner that is already published, with no release of the owner.

Two templates make a working pair: [`examples/plugin-contract-owner`](https://github.com/ai-timon/timon/tree/main/examples/plugin-contract-owner) defines a text codec, and [`examples/plugin-contract-implementer`](https://github.com/ai-timon/timon/tree/main/examples/plugin-contract-implementer) answers it in base64 (cookbook: [owner](examples.md#contract-owner), [implementer](examples.md#contract-implementer)). The excerpts below come from them.

| Call | Side | Permission |
| --- | --- | --- |
| `ctx.contracts.define(definition)` | owner | `contracts:define` |
| `ctx.contracts.implementers(contract, options?)` | owner | `contracts:define` |
| `ctx.contracts.call(contract, implementer, operation, request, options?)` | owner | `contracts:define` |
| `ctx.contracts.onImplementersChange(contract, listener)` | owner | `contracts:define` |
| `ctx.contracts.implement(contract, handler)` | implementer | `contracts:implement` (sensitive), and the contract in the manifest's `implements` |

To name an account from a background job, the owner also needs `contracts:call:users` (sensitive).

`define`, `implement` and `onImplementersChange` return a function that undoes them. Unloading your plugin undoes them all.

## Own a contract

### Define it

```json
"timon": {
  "id": "contract-owner-example",
  "apiVersion": 39,
  "kind": "behavior",
  "permissions": ["contracts:define"]
}
```

```js
// The full name implementers list in their manifest: `contract-owner-example:codec@1`.
const contract = `${ctx.id}:codec@1`

ctx.contracts.define({
  name: 'codec',
  version: 1,
  operations: ['encode', 'decode'],
  requestSchema: textSchema,
  replySchema: textSchema,
  timeoutMs: 10_000,
})
```

| Field | Meaning |
| --- | --- |
| `name`, `version` | Timon adds your plugin's ID: the full name is `<plugin id>:<name>@<version>`. You cannot define a contract under another plugin's ID |
| `operations` | What an implementer can be asked to do: 1 to 64 distinct names |
| `requestSchema` | Checks every request, before the implementer sees it |
| `replySchema` | Checks every reply, before you see it |
| `timeoutMs` | The longest a call may last, from 1 to 300,000 ms (5 minutes). 30,000 by default |
| `concurrency` | How many calls one implementer may serve at the same time, from 1 to 16. 4 by default |

A schema is an object with a synchronous `parse(value)` method that returns the value or throws: a Zod schema fits, so does a small function of your own. The same two schemas serve every operation: when operations differ, accept a union of their shapes.

A published contract is a promise to its implementers. To change it in a way that breaks them, define `version: 2` next to version 1, and withdraw version 1 once they have moved. Each version has its own implementers.

### List its implementers

```js
const implementers = await ctx.contracts.implementers(contract)
// [{ pluginId: 'contract-implementer-example', label: 'Base64 codec (contract template)', ready: true }]
```

The list holds the plugins that implement the contract now and that [the account of the call](#which-account-a-call-acts-for) may use. An implementer the account may not use is left out, and nothing says it exists. `label` is the `label` of its manifest, or `null`. `ready` is `false` while it serves as many calls as the contract allows.

Let a person choose from this list, and store the `pluginId` they chose.

### Call the one you chose

```js
const reply = await ctx.contracts.call(contract, 'contract-implementer-example', 'encode', { text: 'Hello' })
// { text: 'SGVsbG8=' }
```

A call reaches the implementer named and no other. When that one is missing, busy or failing, the call fails with a [code](#errors): Timon never tries another implementer in its place. Whether to choose another one is up to you, or to the person.

The options:

- `timeoutMs` shortens the contract's own limit for this call. It cannot lengthen it.
- `signal` is an `AbortSignal` that cancels the call. The call then rejects with the signal's own reason, as `fetch` does, and the implementer's own signal aborts.
- `ownerUserId` names the account, [in a background job only](#which-account-a-call-acts-for).

```js
const controller = new AbortController()
response.on('close', () => controller.abort())
await ctx.contracts.call(contract, implementer, 'encode', { text }, { signal: controller.signal })
```

### Follow the implementers

```js
const stop = ctx.contracts.onImplementersChange(contract, () => { cache.clear() })
```

The listener runs after an implementer appears, goes or reloads. It is not called for the implementers already there when you subscribe, and it does not say what changed: read `implementers` again. It runs outside any request, so a listener that calls `implementers` itself must name an account, like a job. Without `contracts:call:users`, drop what you cached, or tell your browser half to reload with a [live update](realtime.md).

### Which account a call acts for

Every call acts for one account, which must be active and allowed to use **both** plugins. Timon checks it at each call.

- **In a request**, it is the account of the person who made it. A request can name no other account, and an anonymous request is refused.
- **In a background job**, nobody is signed in: name the account with `{ ownerUserId }`. This needs the sensitive `contracts:call:users` permission in addition to `contracts:define`.

```js
const options = { ownerUserId: job.ownerUserId }
const [first] = await ctx.contracts.implementers(contract, options)
if (first) await ctx.contracts.call(contract, first.pluginId, 'encode', { text }, options)
```

## Implement a contract

```json
"timon": {
  "id": "contract-implementer-example",
  "apiVersion": 39,
  "kind": "behavior",
  "requires": { "contract-owner-example": "0.1.0" },
  "permissions": ["contracts:implement"],
  "implements": ["contract-owner-example:codec@1"]
}
```

- `implements` lists the full name of each contract, at most 50. A name absent from it cannot be implemented.
- `requires` names the owner and the oldest version that defines the contract. Your plugin then starts after its owner, and waits in the state `skipped:dependency` while the owner is missing ([Dependencies](manifest.md#dependencies)). Leave it out if your plugin is also useful alone: `implement` works before the owner defines the contract.
- `contracts:implement` is **sensitive**: your plugin receives another plugin's requests and acts for the account behind each one. Only a [signed](publishing.md) plugin can use it. While you develop, an unsigned plugin needs `developer.unsignedPlugins` ([developer mode](testing.md#developer-admission)).

```js
ctx.contracts.implement('contract-owner-example:codec@1', (context, request) => {
  const { text } = request
  switch (context.operation) {
    case 'encode': return { text: Buffer.from(text, 'utf8').toString('base64') }
    case 'decode': return { text: Buffer.from(text, 'base64').toString('utf8') }
    default: throw new Error(`unknown operation ${context.operation}`)
  }
})
```

The handler may be `async`. Its `request` already passed the owner's `requestSchema`. Its `context` comes from Timon, never from the request:

| Field | Meaning |
| --- | --- |
| `contract` | Full name of the contract |
| `operation` | One of the contract's operations |
| `callerPluginId` | The plugin that calls: always the contract's owner |
| `identity.ownerUserId` | The account the call acts for. The handler runs inside that account, limited to its own data, even for an administrator |
| `signal` | Aborts when the call times out, when the owner cancels it, or when either plugin stops |

Pass `context.signal` on to anything slow. Cancellation is cooperative: Timon cannot interrupt your code, but a reply that comes after the abort is dropped.

## What Timon guarantees

Neither plugin has to trust the other:

- **Only the owner calls.** Any other plugin that lists the implementers of a contract, follows them or calls one is refused with `forbidden`.
- **Identity comes from Timon.** `callerPluginId` and the account are stamped by the host. A field of the request that looks like an identity grants nothing.
- **The account may use both plugins.** Timon checks it before the call, and again just before the handler runs.
- **Both directions are checked.** Requests and replies pass the owner's schemas and must be plain JSON within 256 KiB, 32 levels deep and 10,000 values. A request that does not pass never reaches the implementer; a reply that does not pass never reaches the owner.
- **Unloading ends the calls.** When either plugin stops, is updated or withdraws its side, the calls in progress fail with `unloaded`.
- **Errors stay private.** What a handler throws goes to Timon's log, under the implementer's ID, with known secrets masked. The owner only receives a code and a sentence written by Timon.
- **Nothing goes through business events.** No [business event](integrations.md#business-events), workflow, trigger or listener sees a call, its request or its reply.

Put no secret in a request or a reply: each plugin keeps [its own](secrets.md).

These guarantees cover the calls. They do not isolate the code: a host half is [trusted code](overview.md#the-public-contract).

## Errors

A refused or failed `implementers` or `call` throws an error with a `code` (`PluginContractErrorCode`):

| Code | Meaning |
| --- | --- |
| `invalid` | The contract name, the operation, an option or the request does not pass |
| `not_found` | The contract is not defined, or this plugin does not implement it now |
| `forbidden` | Your plugin does not own the contract, the account is missing, or it may not use both plugins |
| `timeout` | No reply in time |
| `unloaded` | One of the two plugins stopped during the call |
| `busy` | The implementer already serves as many calls as the contract allows. The call is refused at once, not queued |
| `failed` | The implementer threw, or its reply does not pass `replySchema` |

Your own `signal` is the exception: the call rejects with its reason, which carries no such code.

```js
try {
  response.json(await ctx.contracts.call(contract, implementer, operation, { text }))
} catch (error) {
  if (error.code === 'busy') response.status(429).json({ error: 'busy' })
  else throw error
}
```

After `timeout`, `unloaded` or `failed`, the implementer may already have done part of the work. Before you retry an operation that changes something, make it safe to repeat, for example with an identifier of your own in the request.

## Contract or business event

Use a contract to ask one chosen plugin for an answer. Use a [business event](integrations.md#business-events) to announce that something happened, to any number of workflows, triggers and plugins, without expecting a reply.
