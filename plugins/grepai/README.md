# grepai

Official Timon package: the local semantic index of each project,
the watcher that keeps it fresh, and starting, stopping, indexing or rebuilding it.

It ships with Timon and can be removed like any plugin. The index stays in the
project's `.grepai` folder, and a watcher stopped on purpose stays stopped when
the package comes back. Without the `grepai` program on the machine, it stays
off and says so.

- `src/index.ts`, `src/routes.ts`: the daemon half, the routes under
  `/api/grepai`.
- `src/watchers.ts`: finding, starting and stopping the watchers, and the rule
  that restarts one that died.
- `src/client.tsx`: the browser half, the line of a project's card and panel.
- `locales/`: its strings, one file per language of the app.

What an agent gets of it (the MCP server, the preamble) stays in the daemon and
asks whether this package runs.

It is built on the system API (`ctx.timon`, `@timon/system`), which only
packages signed by Timon receive: do not start a plugin of yours from it, see
`examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
both halves.
