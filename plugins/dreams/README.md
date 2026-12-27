# Dreams

Official Timon package: overnight, Timon looks at the projects and proposes
what to improve. The Dreams page and the cockpit card are where a person sorts
those ideas.

It ships with Timon and can be removed like any plugin. The proposals, the
instructions and the settings belong to Timon: a removal leaves them, and they
are there again after a new install. It needs the memory, which both passes read.

- `src/index.ts`, `src/routes.ts`: the daemon half, `/api/dreams/…` and the
  score of the projects. The option `ui` turns on the two nightly passes and the
  screens together; without it the package only answers its routes.
- `src/client.tsx`: the browser half. The page (`src/page.tsx`) and the card
  (`src/cockpit-dreams-tile.tsx`) are loaded when they are shown.
- `locales/`: its strings, one file per language of the app.

It is built on the system API (`ctx.timon`, `@timon/system`), which only
packages signed by Timon receive: do not start a plugin of yours from it, see
`examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
both halves.
