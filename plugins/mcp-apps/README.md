# Official connectors

Official Timon package: the catalogue of remote MCP servers hosted by their own
publisher, connected in one click from the Connectors space of Plugins.

It ships with Timon and can be removed like any plugin. A connector already
connected is an ordinary MCP server of the daemon: it stays, and works, without
the package.

- `src/catalog/`: the reviewed entries, one JSON file per publisher. After
  adding or removing one, `node scripts/gen-mcp-apps-index.mjs` rewrites
  `src/catalog-index.ts` (never edit it) and the build puts them inside
  `lib/index.js`. `node scripts/mcp-apps-catalog.mjs check` compares them with
  the public registry.
- `src/schema.ts`, `src/catalog.ts`: what an entry must say, checked when the
  package starts.
- `src/routes.ts`: the daemon half, under `/api/mcp-apps`.
- `src/client.tsx`, `src/connectors-section.tsx`, `src/order.ts`: the section of
  the Connectors space. The cards and their gestures belong to the space.
- `locales/`: its strings, one file per language of the app.

It is built on the system API (`ctx.timon`, `@timon/system`), which only
packages signed by Timon receive: do not start a plugin of yours from it, see
`examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
both halves.
