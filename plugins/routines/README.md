# Routines

Official Timon package: hands a task to an agent at the times a cron expression
gives, and runs the nightly backup the same way.

It ships with Timon and can be removed like any plugin. While it is away nothing
starts on a schedule, the nightly backup included. The routines stay in Timon's
database: reinstalling the package, from the copy that ships with Timon or from
the marketplace, finds them again.

- `src/index.ts`, `src/routes.ts`: the clock, the routines and the backup's two
  routes.
- `src/client.tsx`: the Triggers page, compiled from `plugins/triggers/src/`. It
  shows only while the `triggers` package is off or removed.

The clock itself, the rows and the archives belong to the daemon: plugins
schedule through them too (`ctx.routines`, `ctx.backup`). The routines are
listed and edited on the Triggers page.

It is built on the system API (`ctx.timon`), which only packages signed by
Timon receive: do not start a plugin of yours from it, see `examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
both halves.
