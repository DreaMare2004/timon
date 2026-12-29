# messaging-kit

What every messaging plugin of Timon shares. A plugin describes its platform and
writes one driver; the kit does the rest: conversations, progress, questions and
permissions, files, spontaneous posts, the Timon app through the relay, routes
and settings screens, in every language of the app.

It is private and never installed: `scripts/build-package.mjs` compiles it into
each plugin. `example/` is a whole plugin, and `testing/fake-chat.ts` the
shortest complete platform.

## A plugin, file by file

```
plugins/<name>/
  package.json      manifest
  src/index.ts      installMessaging(ctx, platform)
  src/platform.ts   the platform and its driver
  src/client.tsx    registerMessagingSettings(ctx, css, screens)
  tsconfig.json, tsconfig.client.json
```

Import the kit by its path, `'../../../packages/messaging-kit/src/index.js'` and
`'../../../packages/messaging-kit/src/client/index.js'`: the build finds its
styles from there. Then `node scripts/build-package.mjs plugins/<name>`, and
commit `lib/`.

The manifest needs what `example/package.json` has: its permissions, the slot
`settings.section`, `system: ["kit"]` for `@timon/system`, the hosts of the
platform under `http.hosts`, and the setting `relayUrl`, left empty for the Timon
relay.

## The platform

```ts
export const platform: MessagingPlatform = {
  own: {
    secrets: ['token'],
    identify: async ({ secrets, fetch, signal }) => { /* ask the platform whose token it is */ },
    open: (session) => openDriver(session),
  },
  official: {
    platform: 'telegram',
    ownerOf: (route) => (isDirect(route) ? { id: route.external, name: route.label } : null),
  },
};
```

Leave out `own` or `official` when the platform does not have it. `identify` runs
before anything is saved: throw a `DriverError`, `not_allowed` for a credential
that is refused. `ownerOf` answers only when the route proves who the person is.
A platform whose user ids are unique inside one workspace says
`senderIds: 'route'`: its senders are then named `<route.external>/<user id>`, and
the `id` that `ownerOf` returns must be written the same way, or the owner is
taken for a stranger.

A platform with rules of its own adds them to `official`: `accept` drops an event,
`beforeCall` refuses a call right before it leaves and says why, `validateLink`
holds back a link that leads elsewhere, `forget` clears what they kept.
`plugins/whatsapp/src/index.ts` uses the four for its 24-hour window.

## Writing a driver

`src/driver.ts` describes every field. What it does not show:

- **Listen in the background.** `open` returns the driver without waiting for the
  first message. Call `online()` when messages arrive, `connecting(reason)` while
  you reconnect on your own, `failed(error)` when only a new driver can help.
- **Acknowledge after `receive`.** It resolves once Timon has kept the message.
  When it rejects, do not acknowledge: the platform must offer the event again.
  `externalId` is the same both times, and the event is handled once.
- **Hand events over as they come**, without waiting for the one before: the kit
  keeps the messages of a conversation in order, and lets a `/stop` or a button
  pass ahead of a file that still downloads.
- **Give everything a person writes to `receive`**, with `addressed` telling
  whether it is meant for the bot. Decide nothing about who may talk: Timon does,
  and the text of a stranger never reaches an agent.
- **`place` is where, `conversation` is which thread.** Two threads of a channel
  are one place and two conversations.
- **`reply` is saved.** Put in it what `send` needs to answer there, never a
  credential.
- **Send what you are given.** `text` is already in the platform's markup, split
  under `limit`, without mass mentions. Also switch mentions off in the request
  when the platform has a field for it.
- **`sendFile` gets what the agent showed** with `chat_show_media`, one file at a
  time, after its words. Resolve once the platform has it. Timon never offers a
  file twice: only `rate_limited` is waited for and tried again, any other error
  leaves the file in Timon and the person is told. Stop on `signal`.
- **`sendCard` draws a page the agent showed** with `ui_render`, inside the
  chat. Say what a card may weigh in `cards` on the platform, and implement
  `sendCard(reply, card, signal)`; without both, cards stay in Timon. The page
  comes without Timon's script: define `window.timon.submit` yourself if the
  platform can carry an answer back. One attempt, like a file.
- **A tap on a card is a `card` event** (`card: { id, data }`), with its sender
  and place. `receive` resolves with what Timon says of it (`accepted`,
  `duplicate`, `forbidden`, `gone`): show it to the person who tapped.
- **Leave out what the platform cannot do.** Without `edit`, a question that is
  settled is announced in a new message; without buttons (`maxButtons: 0`), people
  answer with a number.
- **Throw `DriverError`** with the right code. `rate_limited` with
  `retryAfterMs` is waited for and tried again. The message may be shown in Timon:
  no credential, no text of a person.
- **`close` resolves when nothing listens any more.** Pass `session.signal` to
  every `fetch`.
- Use `session.fetch`, never the global one: it is limited to the declared hosts.

A new markup is a `Dialect` (`src/dialects.ts`).

## The settings

```tsx
export function apply(ctx: ClientContext): void {
  registerMessagingSettings(ctx, css, () => ({
    pluginId: 'telegram', name: 'Telegram',
    own: { fields: [{ name: 'token', label: t('token') }], help: { label: t('create'), url: 'https://…' } },
  }));
}
```

Optional: `official.notice`, what a person must know before they connect;
`official.scan`, a component that draws the link for a phone; `official.silent`,
what to think when the platform does not answer; `directOnly`, for a platform
without channels nor groups; `help.template`, a text to copy, for a platform
whose bots are made from one; `credentialError`, which puts a refusal of
`identify` in the person's words; `botLink`, what the button beside the owner's
code does when the `url` of `identify` does not open a chat with the bot.

The plugin translates only its own words. The names are those of `own.secrets`.

## Tests

- **The driver**: against a local server that plays the platform. No real account,
  no real token.
- **The plugin in a daemon**: `startMessagingDaemon` of
  `orchestrator/tests/helpers/messaging-daemon.ts` gives the real queue, access
  rules, vault and routes. `orchestrator/src/plugins/messaging-kit.test.ts` shows it.
- **The Timon app**: `testing/fake-relay.ts` is a relay on a local port. `link` a
  chat, `say` something, `press` a button, `refuse` the next call, `cut` the line.
- **The screens**: `testing/fake-settings.ts` answers them in memory.
  `app/src/lib/messaging-kit-client.test.ts` shows it.

```bash
cd orchestrator && npm test -- ../packages/messaging-kit/src/live.test.ts
cd app && npm test -- src/lib/messaging-kit-client.test.ts
```
