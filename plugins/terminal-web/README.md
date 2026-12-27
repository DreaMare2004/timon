# Built-in terminal

Official Timon package: the user's own shells, in the browser, from a computer
or a phone.

It ships with Timon and can be removed like any plugin. Removing it ends the
shells that are open: nobody could reach them any more. It stores nothing.

The daemon keeps the shells (`ctx.timon.terminal`): they need a native module
and a process of their own to survive a restart. Who may open one is the
daemon's rule too.

- `src/index.ts`, `src/routes.ts`: the daemon half, the sessions and their
  stream under `/api/terminal/web`.

It is built on the system API (`ctx.timon`), which only packages signed by
Timon receive: do not start a plugin of yours from it, see `examples/`.

- `src/client.tsx`: the browser half. It registers the `/terminal` page, a
  session as an island, and answers every "open the terminal" of the app
  (`onTerminalOpen`). The page and the shell view load when they open.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
the sources.
