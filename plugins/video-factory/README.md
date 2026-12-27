# Video factory

Official Timon package: the progress of each production of the neighbouring
`video-factory` project, in the chat of that project.

It ships with Timon and can be removed like any plugin. It stores nothing: it
opens the project's own database (setting `VF_DB_PATH`), read-only.

- `src/index.ts`, `src/routes.ts`: the daemon half, `GET /api/video-factory/progress`.
- `src/progress.ts`: reading the database, and what counts as a stalled production.
- `src/client.tsx`, `src/panel.tsx`: the card of the chat.
- `locales/`: its strings, one file per language of the app.

It is built on the system API (`ctx.timon`, `@timon/system`), which only
packages signed by Timon receive: do not start a plugin of yours from it, see
`examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
both halves.
