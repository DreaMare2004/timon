# Triggers

Official Timon package: runs actions on a schedule, when a webhook is called or
when something happens in Timon, and keeps a journal of each call.

It ships with Timon and can be removed like any plugin. While it is away no
trigger fires and its webhook addresses answer nothing. The triggers, their
secrets and their journals stay in Timon's database: they are found again when
the package is back. The routines have their own package and keep running.

- `src/index.ts`, `src/routes.ts`: the daemon half. The routes under
  `/api/triggers`, the clock of the schedules and what listens to events. What
  a trigger is and how one runs is the app's (`orchestrator/src/triggers/`):
  plugins make triggers too (`ctx.triggers`).
- `src/client.tsx`, `src/surfaces.tsx`: the browser half, the Triggers page. The
  `routines` package compiles the same page into itself, to show the routines
  while the triggers are off: rebuild both after a change here.
- `locales/`: its strings, one file per language of the app.

It is built on the system API (`ctx.timon`, `@timon/system`), which only
packages signed by Timon receive: do not start a plugin of yours from it, see
`examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
both halves.
