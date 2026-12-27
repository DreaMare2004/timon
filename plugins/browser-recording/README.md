# Browser recording

Official Timon package: record a flow in the built-in browser, review its
steps, and let an agent turn it into a skill it can replay.

It ships with Timon and can be removed like any plugin. The recordings stay
with the browser, sealed: reinstalling the package, from the copy that ships
with Timon or from the marketplace, finds them again. A skill already learned
is a skill like any other, and stays.

- `src/index.ts`, `src/routes.ts`: the daemon half. The routes under
  `/api/native-browser/…`, the retention rule, and the end of a conversion.
- `src/client.tsx`: the button of the address bar and its pill.
- `src/review.tsx`, `src/steps.ts`: the drawer where the steps are reviewed.
- `locales/`: its strings, one file per language of the app.

It is built on the system API (`ctx.timon`, `@timon/system`), which only
packages signed by Timon receive: do not start a plugin of yours from it, see
`examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
both halves.
