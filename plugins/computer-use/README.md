# Computer use

Official Timon package: lets an agent a person allowed drive a machine's mouse
and keyboard, through the desktop app of this machine or of a paired one.

It ships with Timon and can be removed like any plugin. Removing it keeps what
each agent was allowed to do and the journal: both come back with it. Without it
no agent reaches a screen.

The daemon keeps the rules (`ctx.timon.computer`): which agent may act, on which
applications, what a person allowed for one conversation, and the computers that
share their screen. The desktop app holds the stop switch.

- `src/index.ts`, `src/routes.ts`: the commands, the journal and the captures.
- `src/hosts-routes.ts`: the channel of a paired machine that shares its screen.
- `src/action-rules.ts`: which actions wait for a person's confirmation.

It is built on the system API (`ctx.timon`), which only packages signed by
Timon receive: do not start a plugin of yours from it, see `examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
the sources.
