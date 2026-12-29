# Workflows

Official Timon package: a graph of triggers, agents, conditions and actions to
draw, publish and run, with what each node did.

It ships with Timon and can be removed like any plugin. The workflows, their
versions and their runs are the app's: they stay when the package goes. While
it is away a run in progress waits, and it resumes when the package is back.

- `src/index.ts`, `src/routes.ts`: the daemon half. The routes under
  `/api/workflows`, the clock of the engine, and what the end of a mission or
  of a Kanban chain changes in a run. The engine itself is the app's
  (`orchestrator/src/workflows/`).
- `src/client.tsx`: the browser half. The gallery, the builder, a run and the
  trace of a mission are read when they are shown, and the canvas library with
  the builder only.
- `src/widget.tsx`, `src/chat-trace-widget.tsx`: the card of the latest runs,
  and the trace of the mission open in a chat.
- `locales/`: its strings, one file per language of the app.

It is built on the system API (`ctx.timon`, `@timon/system`), which only
packages signed by Timon receive: do not start a plugin of yours from it, see
`examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
both halves.
