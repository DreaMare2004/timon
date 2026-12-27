# Resource guard

Official Timon package: applies the memory and CPU ceilings the missions share,
by day and by night, and tells you, and the agent, when one of them killed a
process.

It ships with Timon and can be removed like any plugin. It needs systemd. Its
settings (Settings > Resources) belong to Timon and stay. Without it, each
mission still runs in a scope of its own, which the daemon ends when it stops
and cleans up when it starts; the shared ceilings are no longer applied nor
watched.

- `src/index.ts`: starts the watch, and says who hears its alerts.

The ceilings themselves are in the daemon (`orchestrator/src/resources.ts`),
which starts the missions with them.

It is built on the system API (`ctx.timon`), which only packages signed by
Timon receive: do not start a plugin of yours from it, see `examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
the code.
