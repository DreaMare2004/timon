# Embedded browser

Official Timon package: a browser of its own for each project, inside Timon,
which the person watches and drives beside the chat and the agents use through
the `timon-browser` tools.

It ships with Timon and can be removed like any plugin. Without it the island,
the buttons that open it, the choice of a browser profile and the agents'
browser tools are gone, and their instructions no longer mention it. The
profiles, the sign-ins and the saved passwords stay: reinstalling the package,
from the copy that ships with Timon or from the marketplace, finds them again.
Browser recording and Browser annotations are built on it.

- `src/index.ts`: the daemon half. `native-routes.ts` holds the routes under
  `/api/native-browser/…`, `control.ts` who drives, `lanes.ts` the tabs of each
  mission, `credential-routes.ts` the passwords, `navigation-pilot.ts` and
  `pilot-model.ts` the small model that picks the next click.
- `src/client.tsx`: the browser as a content of the island workspace
  (`island.tsx`, `view.tsx`), and the navigation pilot in the settings.
- `locales/`: its strings, one file per language of the app.

The browser itself runs in the desktop app or the browser host; the daemon
keeps the bridge to it, the profiles, the vault and the MCP server of the
agents, and lends them to the package.

It is built on the system API (`ctx.timon`, `@timon/system`), which only
packages signed by Timon receive: do not start a plugin of yours from it, see
`examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
both halves.
