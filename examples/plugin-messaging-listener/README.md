# Listening messaging transport: an SDK 41 example

An agent in a chat service, on a computer nobody can reach from outside: the
plugin opens the connection, Timon keeps it alive. The service here is a small
server in memory (`server.mjs`), so the example needs no account.

It shows, in `lib/index.js`:

- `listen` and its `sink`: one reader per connection, the state shown in
  Settings, a clean stop;
- a message with its sender, its place, its conversation and its files;
- the reply, the files the agent shows with it (`sendsAttachments`), the
  reactions around it (`onAccepted`, `onFinished`) and `/stop`;
- the agent's questions as buttons (`onQuestion`, `sink.answer`);
- the places an agent may write to on its own (`places`, `post`).

## Try it

1. Start the service, and keep its terminal open:

   ```sh
   node examples/plugin-messaging-listener/server.mjs a-token-of-your-choice
   ```

2. Install the plugin. It is not signed: turn on the developer mode for
   unsigned plugins in the settings first.

   ```sh
   timon plugin add ./examples/plugin-messaging-listener
   ```

3. In `timon.config.json`, let it reach this computer and start missions:

   ```json
   {
     "plugins": { "messaging-listener": { "allowLocalHttp": true } },
     "pluginPolicy": {
       "http": { "allow": ["127.0.0.1"] },
       "spawn": { "approved": ["messaging-listener"] }
     }
   }
   ```

4. Put the token in the vault as `LOCAL_CHAT` and grant it to
   `plugin:messaging-listener`.
5. Signed in to Timon, call `POST /api/plugins/messaging-listener/connections`
   <!-- timon-check: the address of this example's own service, sent with the call -->
   with `{ "agent": "assistant", "url": "http://127.0.0.1:8790", "secret": "LOCAL_CHAT" }`.
6. Claim the connection: `POST /api/integrations/connections/<id>/claim` answers
   a code. Type it in the terminal of the service. You are its owner, and the
   next line you type reaches the agent.

A plugin of yours does step 6 on its settings page, with
`useMessagingConnections()` of `@timon/ui`.

## What to keep when you copy it

- The manifest names `chat.example.com`: put the host of your service there, and
  say why the plugin reaches it.
- Move the cursor of the service only once `sink.message` has answered: Timon
  holds the message from then on, through a restart too. A message sent twice is
  taken once, by its `externalId`.
- Return from the disposer of `listen` once nothing reads the service any more.
- Never decide who may talk to the agent yourself: hand over `sender` and
  `place` as the service authenticated them, and Timon answers `refused`.

The full guide: [Business events, workflow nodes and messaging](../../public-docs/docs/plugins/integrations.md).
