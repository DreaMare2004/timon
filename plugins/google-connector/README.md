# Google for agents

Official Timon package: the Google accounts agents reach Gmail, Calendar and
Drive with, through Google's own MCP servers, with the access chosen per
service.

It ships with Timon and can be removed like any plugin. The accounts stay
sealed in the vault, unused, until it comes back or they are disconnected.
Disconnect an account before removing the package to end its access at Google.

- `src/accounts.ts`, `src/flow.ts`, `src/id-token.ts`, `src/scopes.ts`: the
  consent, the tokens and their refresh, the levels of each service.
- `src/servers.ts`: the MCP server declared per account and service, and the
  bearer the daemon's relay adds to its requests.
- `src/plugin-api.ts`, `src/mcp-call.ts`, `src/elicitations.ts`,
  `src/tools.ts`: `ctx.google`, what third-party plugins are offered.
- `src/disconnect.ts`, `src/routes.ts`: the disconnect and the routes, under
  `/api/google`.
- `src/client.tsx`: the card of the Connectors space and the page
  `/connectors/google`.
- `locales/`: its strings, one file per language of the app.

The daemon keeps what must hold without the package: the OAuth client of the
build, the sealed rows, the plugins' grants, the erasure of what agents read
after 30 days, and the revocations still owed to Google.

It is built on the system API (`ctx.timon`, `@timon/system`), which only
packages signed by Timon receive: do not start a plugin of yours from it, see
`examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
both halves.
