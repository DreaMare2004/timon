# Discord

Official Timon package: talk to an agent from Discord, with your own bot or the
Timon app. It ships with Timon **switched off** and can be removed like any
plugin. How to use it: <https://docs.timon-ai.com/usage/discord>.

It is built on `packages/messaging-kit`, which holds the conversations, the
questions, who may talk, the relay and the settings.

- `src/gateway.ts`: the connection to the Discord Gateway: heartbeats, resume,
  and the refusals that nothing but the person can fix.
- `src/events.ts`: what a Gateway event means. A thread is a conversation, its
  parent channel is the place people are allowed in.
- `src/rest.ts`: messages, reactions, files, rate limits, the invitation.
- `src/client.tsx`: the words of the settings.

No privileged intent is requested. Discord then leaves the text of a message
empty unless it is a direct message or mentions the bot.

`icon.svg` is a drawing of our own: Timon paints pictos in the colour of the
theme, and Discord does not allow its logo to be recoloured.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
the code. Tests, against a local Gateway: `orchestrator/src/plugins/discord.test.ts`
and `app/src/lib/messaging-kit-client.test.ts`.
