# TIMs

Official Timon package: the view for someone who will never create a project,
at `/bots`. Their TIMs and the agents of their projects in a list, grouped by
team and by project, and the chat of the one they pick.

It ships with Timon, and can be switched off or removed like any plugin. It has
a browser half only: the teams belong to the agents and are served by Timon, so
they outlive the package. The welcome of the main agent, which this page hosts
right after the onboarding, is Timon's own: without the package it takes place
on `/setup/agent`.

- `src/client.tsx`: the page, its menu entry and the card it registers.
- `src/bots-page.tsx`: the page, around the chat of the picked TIM.
- `src/bots-rail.tsx`, `src/bots-rail-widget.tsx`: the list, and the same list
  as a card that can be dropped on any view.
- `src/bots-islands.ts`, `src/bots-pick.ts`: how the page is laid out, and
  where a pick leads.
- `src/use-bots.ts`: the lists, read once for every reader.
- `src/teams-api.ts`, `src/teams-menu.tsx`: teams, created and edited.
- `locales/`: its strings.

It is built on the system API (`@timon/system`), which only packages signed by
Timon receive: do not start a plugin of yours from it, see `examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks it.
