# Docker supervision

Official Timon package: whether the containers of a project run, where they
answer, and starting, stopping, restarting or rebuilding them.

It ships with Timon and can be removed like any plugin. It stores nothing: the
state is read from the container engine each time. Without an engine on the
machine, it stays off and says so.

- `src/index.ts`, `src/routes.ts`: the daemon half, the routes under
  `/api/docker`.
- `src/docker.ts`: reading the engine, matching containers to projects, acting.
- `src/client.tsx`: the browser half. The card of a chat, and the line of a
  project's card and panel.
- `locales/`: its strings, one file per language of the app.

It is built on the system API (`ctx.timon`, `@timon/system`), which only
packages signed by Timon receive: do not start a plugin of yours from it, see
`examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
both halves.
