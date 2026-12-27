# Git

Official Timon package: a project's repository beside the chat. Its branches,
its commit graph, its remotes, and the git line of a project's card.

It ships with Timon and can be removed like any plugin. It stores nothing: git
is read each time. The daemon keeps its own git: the worktrees, reviews and
merges of tasks work without this package. Without `git` on the machine, it
stays off and says so.

- `src/index.ts`, `src/routes.ts`: the daemon half, the routes under
  `/api/git`, `/api/git-remote` and `/api/agents/<name>/git`.
- `src/client.tsx`: the browser half. The Branches, Graph and Publish cards of
  a chat (`git-panel.tsx`), and the line of a project (`git-line.tsx`), each
  read when it is first shown.
- `src/git-graph.ts`, `src/git-publish-view.ts`, `src/git-readings.ts`: what
  the screens say, without a screen.
- `locales/`: its strings, one file per language of the app.

The state of each repository (`app/src/lib/git-store.ts`) stays with the app:
the branch above the message box reads the same one.

It is built on the system API (`ctx.timon`, `@timon/system`), which only
packages signed by Timon receive: do not start a plugin of yours from it, see
`examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
both halves.
