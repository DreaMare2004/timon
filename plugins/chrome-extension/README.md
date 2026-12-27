# Chrome extension

Official Timon package: the side panel of Chrome talks to the agents, lends them
a tab, and gives them a window of their own in the Chrome profiles the person
connected. The browser extension itself is in `extensions/chrome/`, with the
contract it follows (`API.md`).

It ships with Timon and can be removed like any plugin. Without it the panel can
no longer reach Timon, Settings has no Chrome pane, the home has no "Connect
Chrome" card, the page watches stop, and the agents have no Chrome tools. The
paired profiles, the kept pages, the watches and the settings of the agents'
window stay: reinstalling the package, from the copy that ships with Timon or
from the marketplace, finds them again.

- `src/index.ts`: the daemon half. `start.ts` mounts the routes under
  `/api/chrome-extension/…`: `routes.ts` (the panel), `group-routes.ts` (one
  message to several agents), `watch-routes.ts`, `skills-routes.ts` (a journey
  taught to an agent), `autonomous-routes.ts` (the agents' window),
  `pairing-routes.ts`.
- `src/client.tsx`: the pane in Settings (`settings.tsx`, `connect-chrome.tsx`)
  and the home's card.
- `locales/`: its strings, one file per language of the app.

The daemon keeps the tokens and the gate that checks them, the lent tabs, the
agents' window and their MCP server, and lends them to the package (the `chrome`
area). A task sent from the panel needs the Kanban plugin, and the routine of a
taught journey the Triggers plugin: without them the panel is told so.

It is built on the system API (`ctx.timon`, `@timon/system`), which only
packages signed by Timon receive: do not start a plugin of yours from it, see
`examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
both halves.
