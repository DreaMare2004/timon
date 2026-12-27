---
title: Business events, workflow nodes and messaging
sidebar_position: 14.55
---

Your plugin can feed Timon's workflows with events from another system, add nodes to the workflow editor, and connect a messaging service so that an outside message starts a mission and the agent's answer goes back. Requires `apiVersion: 3`. The complete template is `examples/plugin-webhook-bridge` ([cookbook](examples.md#webhook-bridge)). To ask another plugin for an answer rather than announce an event, see [Contracts between plugins](contracts.md).

| Call | Permission |
| --- | --- |
| `ctx.businessEvents.register(definition)` | `events:register` |
| `ctx.businessEvents.publish(type, input, options?)` | `events:publish` (and the sensitive `events:publish:users`, API 22, to name an account from a job) |
| `ctx.businessEvents.on(type, handler)` | `events:listen` (sensitive, API 22) and the event in the manifest's `listens` |
| `ctx.workflows.registerTrigger(definition)` | `workflows:triggers:register` |
| `ctx.workflows.registerExecutor(definition)` | `workflows:executors:register` |
| `ctx.transports.register(definition)` | `transports:register` (sensitive) |
| `ctx.connections.create(input)`, `update(id, patch)` | `connections:write` |
| `ctx.connections.get(id)`, `list()`, `inboundPath(id)`, `receipts(id, options?)` | `connections:read` |

Each `register` takes a local `name` and a `version` and returns a function that removes the registration; unloading your plugin removes them all and cancels the calls in progress. Elsewhere (a workflow, a publication, a connection) a registration is named in full: `<plugin id>:<name>@<version>`, for example `acme-tickets:issue.created@1`. Two versions of the same name can coexist. A name contains no `:`, `@` or path.

Schemas (`payloadSchema`, `configSchema`) are objects with a `parse(value)` method that returns the value or throws: a Zod schema fits, so does a small function of your own. Values are JSON, bounded (256 KiB, 32 levels deep). A callback has 30 seconds by default (`timeoutMs`, from 1 ms to 5 minutes); Timon may shorten it, never lengthen it. Cancellation is cooperative: honour `signal`.

## Business events

A business event is something that happened in your system and that a workflow can start from.

```js
const issueSchema = { parse: (v) => { if (typeof v?.title !== 'string') throw new Error('title'); return { title: v.title, priority: Number(v.priority ?? 0) } } }

ctx.businessEvents.register({ name: 'issue.created', version: 1, payloadSchema: issueSchema })

// Later, in a request or a webhook handler:
const runs = await ctx.businessEvents.publish(`${ctx.id}:issue.created@1`, { id: 'ISSUE-42', payload: { title: 'Login fails', priority: 3 } })
```

- Only the enabled workflows **of the same account** receive the event: in a request, the signed-in user; in a background job, your plugin by default. With both `events:publish` and the sensitive `events:publish:users` permission, a job can pass `{ ownerUserId }` for an active account allowed to use the plugin and publish events. A request can only name its own account. The account is never read from the payload: an `identity` or `ownerUserId` field in it grants nothing.
- `id` is the event's stable id in your system. Publish again with the same `id` after an error: the workflows already started are not started twice, and `publish` returns the runs it created (an empty list on a deduplicated retry).
- Timon keeps no queue of events to deliver: if `publish` fails, retry it yourself.

### Who receives an event

An event reaches, for the account it was published for:

- the account's enabled **workflows** that start from it;
- the account's **event triggers** that name it (see [Triggers](../usage/triggers.md#events)), even when the Workflows plugin is switched off or uninstalled;
- the **plugins** that listen to it, described below.

All three get the same event, with the same `id`, and none of them can change what the others receive.

### Listening to another plugin's events

A plugin listens to an event another plugin registered with `ctx.businessEvents.on`. It needs the sensitive `events:listen` permission, because receiving the payload is reading the publisher's data, and it must list each full event name in the manifest:

```json
"timon": {
  "id": "acme-triage",
  "apiVersion": 22,
  "permissions": ["events:listen"],
  "listens": ["timon-mail:mail.received@1"]
}
```

```js
const stop = ctx.businessEvents.on('timon-mail:mail.received@1', async (event) => {
  // event.id, event.type, event.payload, event.occurredAt, event.identity.ownerUserId
  ctx.log.info(`mail received: ${event.payload.subject}`)
})
// stop() stops listening; unloading your plugin stops every listener.
```

Listening needs `apiVersion: 22` or later, and so does `events:publish:users`. A Timon older than API 22 refuses such a manifest with an unknown-permission error; declaring 22 makes the refusal say which version is missing.

- A name that is not in `listens` throws when you call `on`. Subscribing before the publisher has registered the event works: delivery starts when it does.
- The handler runs in the identity of the account the event was published for. That account must be allowed to use **both** plugins at delivery time; a plugin never receives another account's events, an administrator's included. Events a plugin published from a job under its own identity (no named account) reach no listener.
- `event.payload` is the value the publisher's `payloadSchema` accepted, deep-frozen and bounded like any business event value. The publisher's connection id is not passed on.
- Handlers run one at a time per listening plugin, in order, each within the default 30 seconds. A handler that throws is logged under your plugin id and affects neither the publisher's `publish` result nor the workflows and triggers started by the same event. A listener more than 1000 events behind drops new events.

## Workflow nodes

A **trigger** node watches a source and emits events while its workflow is published and enabled. A trigger does not run once: `start` arms it and returns the function that disarms it.

```js
ctx.workflows.registerTrigger({
  name: 'signal', version: 1, configSchema: topicSchema,
  start(context) {
    // context.config, context.workflowId, context.nodeId, context.signal
    const stop = watch(context.config.topic, (item) => context.emit({ id: item.id, payload: item }))
    return stop
  },
})
```

Republishing, disabling or deleting the workflow, or unloading your plugin, disarms the trigger and makes the old `emit` refuse. `timeoutMs` bounds `start`, not the life of the armed trigger.

An **executor** node does one step of a run:

```js
ctx.workflows.registerExecutor({
  name: 'uppercase', version: 1, configSchema: emptySchema, outputPorts: ['out'],
  execute: ({ input, idempotencyKey }) => ({ output: { text: String(input.text).toUpperCase() }, port: 'out' }),
})
```

It returns its output and one of its declared ports; the run continues from that port. `idempotencyKey` stays the same across the retries of this node in this run: pass it to the service you call. `config.retries` (0 to 10) is read by Timon itself; accept the field in your schema if you use it. A failure follows the `failed` port when the workflow draws one.

Callbacks run as the workflow's owner, who must be an active account allowed to use your plugin, and read only that account's data, for an administrator too.

## Messaging transports

A transport connects a messaging service: an incoming message starts a mission of the connection's agent, and the agent's first answer is sent back. The service either calls Timon at a public address (`receive`, below), or Timon opens the connection itself and needs no address: see [Listening to a messaging service](#listening-to-a-messaging-service-api-41).

```js
ctx.transports.register({
  name: 'chat', version: 1, configSchema: roomSchema,
  async receive(context, request) {
    // Authenticate request.body (exact bytes) and request.headers BEFORE decoding.
    const signing = await context.secret('signing')
    if (!verify(request, signing)) throw new Error('Invalid signature')
    const message = JSON.parse(new TextDecoder().decode(request.body))
    if (message.type === 'ping') return null                       // authenticated, ignored
    return { externalId: message.id, text: message.text, replyContext: { room: message.room } }
  },
  async send(context, reply) {
    // reply.text, reply.replyContext, reply.idempotencyKey, reply.checkpoint
    await post(reply.replyContext.room, reply.text, { idempotencyKey: reply.idempotencyKey })
    return { done: true, checkpoint: null }
  },
})
```

A **connection** binds a transport to an agent for one account:

```js
const connection = await ctx.connections.create({
  transport: `${ctx.id}:chat@1`, agent: 'acme.support',
  config: { room: 'support' }, secretRefs: { signing: 'ACME_CHAT_SIGNING' },
})
const path = await ctx.connections.inboundPath(connection.id)   // give the service this address
```

- **The account** is the one making the request (or your plugin, in a job); it cannot be chosen in the input. Id, plugin, account and transport never change afterwards; `update` takes `agent`, `config`, `secretRefs`, `enabled` and `idleMinutes` (`apiVersion: 41`).
- **Secrets** are vault names in `secretRefs`, never values in `config`. `context.secret(name)` resolves only a name the connection declares, granted to your plugin, with `secrets:read`.
- **The incoming address** is public: knowing it is not authentication. `receive` must check the signature, its freshness and the allowed senders. Throwing answers `401` without your error's text; `null` acknowledges an event you ignore. `inboundPath` is a path of the daemon: resolve it against the address your service can reach, not against your plugin's routes.
- **Reception is durable**: a valid message is stored before the service gets its `202`, and the same `externalId` never starts two missions, even after a restart. Bodies are limited to 256 KiB and texts to 64 000 characters; a connection accepts 30 new messages a minute.
- **Text delivery is at least once.** Each `send` does one bounded step and returns `{ done, checkpoint }`. Timon stores the checkpoint before calling it again, so a long answer can go in fragments. If the daemon stops after your service accepted a fragment but before the checkpoint, that fragment is sent again. Pass `idempotencyKey` to the service, or deduplicate.
- **What it needs**: starting the mission needs `missions:spawn` and the operator's approval in `pluginPolicy.spawn`; reading the answer needs `missions:read` ([Permissions](permissions.md)).
- Without a `conversationKey`, each message starts a mission of its own, and only its first answer is sent.

### Listening to a messaging service (API 41)

With `apiVersion: 41`, a transport can open the connection itself, over a WebSocket or by long polling. The computer needs no public address. `receive` becomes optional: a transport with `listen` and no `receive` has no incoming address.

```js
ctx.transports.register({
  name: 'chat', version: 1, configSchema: roomSchema,
  async listen(context, sink) {
    const token = await context.secret('token')
    const client = openChat(token, { signal: context.signal })
    client.on('open', () => sink.status('online'))
    client.on('lost', (error) => sink.status('error', error.message))   // Timon calls listen again
    client.on('message', async (message) => {
      const result = await sink.message({
        externalId: message.id, text: message.text, replyContext: { room: message.room },
        conversationKey: message.thread ?? message.room,
        sender: { id: message.author.id, name: message.author.name },
        place: { id: message.room, name: message.roomName, kind: message.isDirect ? 'direct' : 'group' },
      })
      message.acknowledge()                                              // only now: Timon holds it
      if (result.status === 'refused' && result.notify) await client.say(message.room, 'Your request was passed on.')
    })
    return () => client.close()                                          // wait for the real end
  },
  async send(context, reply) { /* as above */ },
})
```

A complete plugin, with the local chat server it listens to, is in [`examples/plugin-messaging-listener`](https://github.com/ai-timon/timon/tree/main/examples/plugin-messaging-listener).

#### One listener per connection

- Timon calls `listen` for each enabled connection, and stops it when the connection or the plugin is turned off, changed or removed: `context.signal` aborts, then the function you returned is called. Return only once nothing reads the service any more, otherwise a second reader could take its messages.
- `timeoutMs` bounds the opening, not the life of the listener.
- `sink.status('connecting')` while you reconnect on your own. `sink.status('error', reason)`, or an exception from `listen`, ends the listener; Timon opens it again after 1 second, then longer and longer, up to 5 minutes. The reason is shown in **Settings → Secrets → Connections**, with the vault's values masked: never put a credential in it.

#### Handing over a message

`sink.message` follows the same path as the incoming address: deduplication by `externalId`, limits, then a receipt on disk. Once it answers, the message survives a restart, so acknowledge it to the service at that moment and not before.

| Answer | What it means |
|---|---|
| `accepted`, `duplicate` | Timon holds the message, now or already. `receiptId` names it |
| `claimed` | The text was the connection's one-use code: its sender is now the owner. Offered again, the same message is a `duplicate` |
| `refused` | Nobody allowed this person here. The text is dropped and a request waits in Timon. Answer the person only when `notify` is true, once a day at most |

It throws an error whose `code` is `rate_limited` or `unavailable` (nothing was written: do not acknowledge, offer it again later), `invalid` (it will never be accepted: skip it) or `closed` (this listener was stopped).

- **`conversationKey`** (256 characters at most) names a thread, a topic or a direct chat. Messages of one connection with the same key go on in the same mission, in order. `/new` opens a fresh one, and so does a silence longer than the connection's `idleMinutes`: 30 by default, 0 for never, 43 200 at most. A key never leads to the mission of another connection or account.
- **`sender`** and **`place`** are shown to the agent as information from a third party, never as instructions. Give the ids the service authenticated. `direct` is a chat between one person and the bot; anything several people read is a `group`.
- **`attachments`** are files you have already downloaded: `{ name, mime?, data }`, 10 files and 18 MiB per message at most. Timon writes them in the mission's folder under names of its own; the received name is only shown. With a file, `text` may be empty.

#### Sending files with an answer

Set `sendsAttachments: true` on your transport to receive files. Timon finishes
the text first. Each file then gets a separate `send` with the same
`replyContext`, a distinct `idempotencyKey`, an empty `text`, a null
`checkpoint` and one entry in `attachments`.

```js
async send(context, reply) {
  const file = reply.attachments?.[0]
  if (file) {
    await upload(reply.replyContext, file.name, file.mime, file.data, context.signal)
    return { done: true, checkpoint: null }
  }
  return sendText(context, reply)
}
```

The host supplies a safe name, MIME type, byte count (`size`) and bytes
(`data`, a `Uint8Array`). It reads only copies the agent explicitly showed
with `chat_show_media` during this turn. A path in the answer, a file in
another conversation or an image shown by a person stays private. The limit
is 10 files and 18 MiB in total per reply.

Resolve with `done: true` only once the upload succeeds. Timon records each
attempt before calling the transport. If a file exceeds the limits, disappears,
is refused or has an uncertain outcome after a restart, Timon continues with
the other files and sends one short notice. It never repeats that upload.
With `listen`, a file waits for your listener to be `online`, so a restart costs
no file. An upload has two minutes, or your `timeoutMs` when it is longer. When
the agent shows a file and writes nothing, the file comes alone.
Without `sendsAttachments`, the notice accompanies the original text.

A transport with `listen` sends a file only while its connection is `online`:
call `sink.status('online')` once the service is reached. A listener that never
says so keeps the files waiting for about a day, then gives them up.

#### Sending HTML cards (API 42)

An agent can show an interface of its own in a mission with `ui_render`: a
table, a chart, a few buttons. A transport that can draw a web page inside its
chat receives that card with the answer. It declares what a card may weigh:

```js
ctx.transports.register({
  name: 'chat', version: 1, configSchema: roomSchema,
  cards: { maxHtmlBytes: 32768, maxCompressedBytes: 4096 },   // the second is zlib level 9, optional
  async listen(context, sink) { /* … */ },
  async send(context, reply) {
    if (reply.card) {
      const { id, title, html, expectsReply, height } = reply.card
      await drawCard(reply.replyContext, id, title, html, context.signal)
      return { done: true, checkpoint: null }
    }
    return sendText(context, reply)
  },
})
```

Without `cards`, nothing changes: the card stays in Timon, where it is always
shown. With it, each card of a turn that came from your service is one `send`
after the text and the files, with an empty `text`, a null `checkpoint` and
`reply.card`. Five cards per answer at most. When the agent shows a card and
writes nothing, the card comes alone.

- **What `html` is.** The page as the agent wrote it, with the vault's values
  masked and without the script Timon adds in its own app. A page that answers
  calls `timon.submit(object)`: if your service can carry an answer back,
  define it in the page you draw. Count what you add in the limits you declare.
- **One attempt.** Resolve with `done: true` once the service has the card. A
  card over your limits, a `send` that throws or answers anything else, and an
  uncertain outcome after a restart all leave one short note that names the
  card by its title. A card is never sent twice. The agent is told at once when
  its card is too large for the conversation it is answering.
- **With `listen`**, a card waits for the connection to be `online`, like a file.
- **Telling the agent.** `cards.guide`, 2000 characters at most, is given to the
  agent with each turn that comes through your transport, as your plugin's words.
  Say what your platform draws (no network, no form, a height), how a page hands
  over an answer and how much it may carry, so that the card it writes works
  there.

**What comes back.** When somebody acts on a card, hand it to Timon with the id
of the person your service authenticated:

```js
const { status } = await sink.cardAction({
  externalId: event.id,            // the same event is taken once
  cardId: card.id,
  data: event.data,                // a string the page sent, 4096 bytes at most
  sender: { id: event.user.id, name: event.user.name },
  place: { id: event.room, kind: 'direct' },
})
// 'accepted' | 'duplicate' | 'forbidden' | 'gone'
```

- Timon accepts it only for a card this connection sent, from the place it was
  sent to, while the same agent answers there. Otherwise it is `gone`.
- Only the **owner**, or the person whose message the card answered while they
  may still write there, can act on it. Anyone else is `forbidden`.
- The agent gets the data in the mission that showed the card, marked as data
  from an untrusted third party. It is never a command, a claim code or the
  answer to a question, and **it approves nothing**: a tap grants no
  permission, and a turn it opens asks for none in the chat.
- Never decide anything from the page yourself: the data is whatever the page,
  or whoever drives it, chose to send.

#### Who may talk to the agent

With `listen`, Timon decides, and refuses everyone it does not know:

- the **owner**: the account that owns the connection asks Timon for a one-use code, valid for 15 minutes, and sends it to the bot. If the service itself proves who opened the link shown in Timon, call `sink.claimOwner(sender)` instead;
- the **people** the owner allowed, place by place, from their requests;
- the **places** the owner opened, to the people listed there or to everyone who can write there.

A person does all this in Timon; plugin code only reads it, with `ctx.connections.access(id)`. A transport that already checks its senders declares `access: 'transport'`, the default of a transport without `listen`: no owner is then known, so permissions stay in Timon.

#### Around the reply

All optional. The first four are best effort: a failure is logged, and never holds the reply.

| Hook | When | Use it to |
|---|---|---|
| `onAccepted(context, target)` | The message is stored | React to it |
| `onProgress(context, { state, text })` | Every few seconds while the agent works | Show that it is typing, or edit a draft. `waiting`: it waits for an answer given in Timon |
| `onQuestion(context, prompt)` | The agent asks something | Show buttons |
| `onFinished(context, { status })` | `done`, `failed` or `stopped` | Clear the reaction |
| `places(context, { cursor })` | The owner chooses places in Timon | List those the bot can write to, a page at a time |
| `post(context, { placeId, text, idempotencyKey })` | An agent writes on its own | Send, and return `{ messageId }` |

`target` holds the message's `replyContext` and `conversationKey`. `sink.stop(conversationKey, senderId)` interrupts the work under way, for the person who asked for it or the owner.

#### Questions and permissions

`onQuestion` needs `questions:answer`. A prompt has an `id` of 16 characters and choices whose ids have 8 at most, so `id:choice` fits in a button. Send the answer back with the id of the person who pressed it:

```js
const outcome = await sink.answer(promptId, choiceId, senderId)   // or [ids] when multiple, or { text } when freeText
// 'accepted' | 'forbidden' | 'gone' | 'invalid'
```

- A **question** takes the answer of the person who wrote the message, or of the owner. A plain message from them in the conversation answers it too; when the question has expired or was answered in Timon meanwhile, that message goes to the agent like any other.
- A **permission** is sent to the service only when the owner wrote the message being answered. Only the owner can answer it, once, for this mission.
- The text of a permission shows everything it allows: show it whole. What a chat cannot show in full stays in Timon, and so do a command that leaves the sandbox and the decisions Timon keeps for its own screen. The agent never gets more rights than it has in Timon.
- `gone` covers a prompt already answered in Timon or expired: tell the person, and remove the buttons.

#### Messages an agent sends on its own

With `places` and `post`, an agent can write to a place its owner opened to agents in Timon. It uses the `connection_places` and `connection_post` tools, or `timon connection places` and `timon connection post`, and sees only the connections of the account its mission belongs to. The text is Markdown, 16 000 characters at most, with the vault's values masked; a connection sends 20 a minute at most.

#### State and settings

```js
const { state, reason, retryAt } = await ctx.connections.status(connection.id)   // off | connecting | online | error
const { owner, places, people, requests, refused } = await ctx.connections.access(connection.id)
await ctx.connections.remove(connection.id)   // also forgets its people, places, conversations and messages
```

`status` and `access` need `connections:read`, `remove` needs `connections:write`. On your settings page, [`useMessagingConnections`](ui-kit.md) gives the same state to the signed-in person, with what only a person may do:

```jsx
const { connections, startClaim, decide, availablePlaces, setPlace } = useMessagingConnections('acme-chat')
const { code, expiresAt } = await startClaim(connections[0].id)       // shown once: they send it to the bot
await decide(connections[0].id, { place, sender }, 'allow')           // or 'refuse', 'forget'
```

### Following a connection's messages

`ctx.connections.receipts(id, options?)` (`apiVersion: 14`) tells your plugin what is still on its way for one of its connections, so it can show a "3 messages failed" badge of its own:

```js
const { counts, receipts } = await ctx.connections.receipts(connection.id, { status: 'failed', limit: 20 })
// counts: { queued, retrying, failed }
// receipts: [{ id, externalId, stage, status, attempts, lastError, missionId, preview, createdAt, nextAt, failedAt }]
```

- **Read-only.** Replaying or discarding a message stays in **Settings → Secrets → Connections**, done by a signed-in person: a replay starts a mission under the account's identity, which plugin code may not decide.
- **Only your connection, of the current account**: in a request, the signed-in user's; in a background job, your plugin's own. Another account's connection, even for an administrator, answers `Connection not found`, like one that does not exist. Per-user connections ([Per-user connections](connections.md)) have no messages and are not concerned.
- **Bounded.** `receipts` lists only messages retrying or failed, failed first, newest first. `status` is `'failed'` or `'retrying'`; `limit` goes from 1 to 200, 50 by default. Any other option is refused. `counts` counts every message not delivered yet, whatever the limit.
- **What you get of a message** is a 200-character preview of its text and the reason of its last failure, both with the vault's values masked, including a value added since the failure. Never the full message, the reply, the reply context nor the delivery checkpoint.

For a service each user connects with their own address and key, without messages, see [Per-user connections](connections.md).
