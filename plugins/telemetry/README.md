# Usage statistics

Official Timon package: the anonymous usage statistics of the installed app,
sent to the Timon team under a random installation identifier.

It ships with Timon and can be removed like any plugin. Removed or turned off,
nothing is sent. On by default, sharing also stops from Settings, System,
Privacy, from `telemetry.enabled` in `timon.config.json`, and with
`TIMON_TELEMETRY=0`. The choice made in the app is kept by the daemon and
applies again when the package comes back.

- `src/events.ts`, `src/features.ts`: the closed list of events and of the
  values each may carry. Anything else is refused.
- `src/preference.ts`: who decides, and the reading of an unclear value as off.
- `src/collector.ts`: from what the daemon does to those events.
- `src/transport.ts`, `src/state.ts`: the queue, the destination, and
  `telemetry.json`, the identifier and what was already reported.
- `src/runtime.ts`, `src/routes.ts`: one run, and the routes under
  `/api/telemetry`.
- `src/client.tsx`, `src/settings.tsx`, `src/reporter.ts`: the row in Settings
  and the report of the opening and of the pages.
- `locales/`: its strings, one file per language of the app.

What is sent, and what never is: the privacy page of the user documentation.

It is built on the system API (`ctx.timon`, `@timon/system`), which only
packages signed by Timon receive: do not start a plugin of yours from it, see
`examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
both halves.
