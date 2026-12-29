# Agents · Projects

Official Timon package: the Projects view of the Agents page, at
`/agents?view=projects`. A card per project, grouped by workspace, with its
agents, its state and what it needs from you.

It ships with Timon, and can be switched off or removed like any plugin. It has
a browser half only: projects, workspaces and agents are Timon's own, so they
outlive the package. Without it the Agents page opens on the canvas, and so
does the former address `/projects`.

- `src/client.tsx`: the view it registers, and the menu entry of a role that is
  granted this view alone.
- `src/agents-grid-client.tsx`: the view.
- `src/project-card.tsx`, `src/project-status.ts`: a project.
- `src/workspace-section.tsx`, `src/workspace-bar.tsx`,
  `src/workspace-filter.ts`, `src/project-sections.ts`: the workspaces.
- `src/todo-band.ts`, `src/todo-band-view.tsx`: what needs doing, the sort and
  the layout.
- `locales/`: its strings.

It is built on the system API (`@timon/system`), which only packages signed by
Timon receive: do not start a plugin of yours from it, see `examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks it.
