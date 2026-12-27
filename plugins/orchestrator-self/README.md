# Timon daemon

Official Timon package: the state of the daemon itself, with its restart and
its rebuild, in the chat of the `timon` project.

It ships with Timon and can be removed like any plugin. It stores nothing. The
service stays the daemon's own business (`ctx.timon.service`): this package is
the card and its three routes.

- `src/index.ts`, `src/routes.ts`: the daemon half, under `/api/orchestrator/self`.
- `src/client.tsx`, `src/panel.tsx`: the card of the chat.
- `locales/`: its strings, one file per language of the app.

It is built on the system API (`ctx.timon`, `@timon/system`), which only
packages signed by Timon receive: do not start a plugin of yours from it, see
`examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
both halves.
