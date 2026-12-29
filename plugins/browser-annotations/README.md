# Browser annotations

Official Timon package: point at an element of the built-in browser, say what
to change, and send it to an agent, which reads the batch and resolves it.

It ships with Timon and can be removed like any plugin. What was annotated
stays with the browser, sealed: reinstalling the package, from the copy that
ships with Timon or from the marketplace, finds it again.

- `src/index.ts`: the daemon half. The routes under `/api/native-browser/…`,
  the retention rule, and the card that follows an annotation in the thread of
  the mission it was sent to.
- `src/client.tsx`: the browser half. The button of the address bar, the
  drawer, and the layer that points and highlights on the page's picture.
- `locales/`: its strings, one file per language of the app.

It is built on the system API (`ctx.timon`, `@timon/system`), which only
packages signed by Timon receive: do not start a plugin of yours from it, see
`examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
both halves.
