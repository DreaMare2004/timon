# Agent chat

Official Timon package: the cards of the cockpit that hold the conversation of
an agent, with a row of avatars to switch to others.

It ships with Timon and can be removed like any plugin. It has a browser half
only: the agents and their conversations belong to Timon and stay as they are.
The list of the cards is kept in the layout of each account, so they come back
where they were when the package is installed again.

- `src/client.tsx`: the cards it registers, one per configured agent, and the
  card that creates another.
- `src/instances.ts`: the list of the cards, and what each one shows.
- `src/agent-chat-card.tsx`, `src/instance-config.tsx`: a card, and its form.
- `locales/`: its strings, one file per language of the app.

The conversation itself, the agent editor and the dialogs that rename or
duplicate an agent are the app's.

It is built on the system API (`@timon/system`), which only packages signed by
Timon receive: do not start a plugin of yours from it, see `examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks it.
