# Telegram

Official Timon package: talk to an agent from Telegram, with your own bot or the
Timon app. It ships with Timon **switched off** and can be removed like any
plugin. How to use it: <https://docs.timon-ai.com/usage/telegram>.

It is built on `packages/messaging-kit`, which holds the conversations, the
questions, who may talk, the relay and the settings.

- `src/platform.ts`: the Bot API. One long poll per bot, and a place in the
  queue kept across restarts. Another reader, or a webhook, is said and left
  alone: insisting would take messages away from whoever reads the bot now.
- `src/events.ts`: what an update means. A topic is a conversation, its group is
  the place people are allowed in.
- `src/cards.ts`: an agent's HTML card as a Telegram widget, with the bridge
  that gives it `timon.submit`, the limits, and what the agent is told about
  them. A tap comes back as a `widget_query`, answered at once.
- `src/legacy.ts`: the bots the app read before, one file per channel in
  `~/.timon/channels/`. Each becomes a connection, once; the files and the place
  in the queue stay as an older version expects them.
- `src/workers.ts`: the queue worker of the app (`app/src/workers/`), which still
  serves the webhook channels and forwarded notifications.
- `src/client.tsx`: the words of the settings.

`icon.svg` is a drawing of our own: Timon paints pictos in the colour of the
theme.

It uses the system API (`ctx.timon`), which only packages signed by Timon
receive: do not start a plugin of yours from it, see `examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
the code. Tests, against a local Bot API: `orchestrator/src/plugins/telegram.test.ts`.
