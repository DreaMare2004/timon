# Projects

Official Timon package: the Projects card, and the figures of the projects.

It ships with Timon and can be removed like any plugin. It stores nothing: the
projects, their settings, roles and workspaces belong to Timon itself and stay
as they are without it. What leaves with it is the card, the live activity
shown on the projects and workspaces, and the tokens a project consumed (its
panel and `timon project usage`).

- `src/index.ts`: the daemon half.
- `src/activity.ts`, `src/activity-routes.ts`: `GET /api/projects/activity`.
- `src/usage-routes.ts`: `GET /api/projects/:slug/usage`.
- `src/client.tsx`, `src/overview.tsx`: the card of the cockpit.
- `locales/`: its strings, one file per language of the app.

It is built on the system API (`ctx.timon`, `@timon/system`), which only
packages signed by Timon receive: do not start a plugin of yours from it, see
`examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
both halves.
