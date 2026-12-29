# Memory

Official Timon package: what the agents remember from one conversation to the
next. It serves the memory of the agents and the projects, the rules and the
promotions waiting for a person, shows them on the Memory page (also a tab of
Activity), and runs the jobs that gather facts and turn them into rules.

It ships with Timon and can be removed like any plugin. The rules, the facts and
the files belong to Timon: a removal leaves them, and a new install finds them
again. Meanwhile the agents start without any memory.

- `src/index.ts`, `src/routes.ts`: the daemon half, `/api/memory/…`, the memory
  and learnings of an agent, the memory of a project, and the identity docs of
  an agent (`SOUL.md` and the like).
- `src/audit-runs.ts`: the curator's passes, summed up for the page.
- `src/client.tsx`: the browser half. The page (`src/page.tsx`) is loaded when it
  is shown.
- `locales/`: its strings, one file per language of the app.

It is built on the system API (`ctx.timon`, `@timon/system`), which only
packages signed by Timon receive: do not start a plugin of yours from it, see
`examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
both halves.
