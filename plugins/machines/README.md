# Machines

Official Timon package: pairs the other computers that run Timon with this one,
and switches the interface from one to another in the same window.

It ships with Timon, switched off, and can be removed like any plugin. While it
is away the paired machines are kept, their access still sealed in the secrets
vault: they are found again when the package is back. Letting another computer
drive this one does not need it.

- `src/index.ts`, `src/routes.ts`: the daemon half, the routes under
  `/api/machines`. The registry, the vault that holds the access to each machine,
  the network guard and the two relays (notifications, shared screen) are the
  app's (`orchestrator/src/machines/`); they run while the package does.
- `src/client.tsx`: the browser half, Settings → Machines and the switcher at
  the foot of the menu. It always talks to the daemon of this computer: while
  another machine is driven, the app mounts this computer's copy.
- `locales/`: its strings, one file per language of the app.

It is built on the system API (`ctx.timon`, `@timon/system`), which only
packages signed by Timon receive: do not start a plugin of yours from it, see
`examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
both halves.
