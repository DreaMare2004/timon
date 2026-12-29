# Host terminal

Official Timon package: opens the terminal of the machine Timon runs on in the
folder of a conversation, and shows a file of an agent in the file manager.

It ships with Timon and can be removed like any plugin: the chat then has no
"Open a terminal" button of its own (the built-in terminal is another plugin),
and the Files widget no "Show in system explorer". It stores nothing.

- `src/index.ts`, `src/routes.ts`: `GET /api/terminal`, `POST /api/terminal/open`
  and `POST /api/agents/:name/files/reveal`.
- `src/terminal.ts`: which folders may be opened, and with which command
  (settings `TIMON_TERMINAL_ENABLED` and `TIMON_TERMINAL_COMMAND`).

It is built on the system API (`ctx.timon`), which only packages signed by
Timon receive: do not start a plugin of yours from it, see `examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
the code.
