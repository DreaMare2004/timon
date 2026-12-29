# Slack

Official Timon package: talk to an agent from Slack, in a direct message, by
mentioning it in a channel, and in the thread that follows. It ships with Timon
**switched off** and can be removed like any plugin.

Two ways to connect, over the same code (`packages/messaging-kit`):

- **own**: the person's own Slack app, over Socket Mode. No public address, and
  nothing goes through a Timon server.
- **official**: the Timon app, through the relay. Offered only when the relay
  says Slack is available.

| File | What it holds |
| --- | --- |
| `src/manifest.ts` | the Slack app a person creates: permissions, events, Socket Mode |
| `src/api.ts` | Web API calls, rate limits, files, what a refusal means |
| `src/socket.ts` | the WebSocket: `hello`, acknowledgement, replacement |
| `src/events.ts` | what is meant for the bot, and in which conversation |
| `src/platform.ts` | the driver of the kit |
| `src/screens.ts` | what the settings add to those of the kit |

What is easy to break:

- An envelope is acknowledged once Timon has kept the message, and after 1.9
  seconds at the latest: Slack waits 3. When the acknowledgement left first, the
  delivery is tried again here, since Slack will not.
- When Slack asks for a new connection, the old socket listens until the new one
  has said `hello`. A message may arrive on both: its id is the channel and its
  time.
- In a channel, a message without a mention counts only in a thread where the
  bot took part. For a thread older than this start of Timon, Slack is asked once.
- Socket and upload addresses are credentials: they never reach an error or a log.

Every permission is justified in `public-docs/docs/usage/slack.md`; a new one in
`src/manifest.ts` needs its line there. The icon is a drawing of our own: Slack's
brand rules do not let its logo stand for another product.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks the
code. The tests play Slack on a local port: `orchestrator/src/plugins/slack.test.ts`
and `app/src/lib/slack-settings.test.ts`.
