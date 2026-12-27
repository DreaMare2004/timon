# MCP card

Official Timon package: the card of the chat that shows the agent's MCP servers
and switches them on and off.

It ships with Timon and can be removed like any plugin. It has a browser half
only and stores nothing: the servers, and what each agent is given, belong to
Timon's agents and stay as they are without the card.

- `src/client.tsx`, `src/panel.tsx`: the card.
- `locales/`: its strings, one file per language of the app.

It is built on the system API (`@timon/system`), which only packages signed by
Timon receive: do not start a plugin of yours from it, see `examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks it.
