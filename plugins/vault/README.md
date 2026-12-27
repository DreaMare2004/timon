# Vault

Official Timon package: the notes of your vaults (Obsidian or plain Markdown
folders) as a disc on the Brain page and as a 3D graph on the cockpit.

It ships with Timon and can be removed like any plugin. It stores nothing: the
list of vaults belongs to Timon, whose agents read them too, and a removal
leaves it as it is, notes included.

- `src/index.ts`, `src/routes.ts`: the daemon half, `/api/vault/…`.
- `src/vault-graph.ts`, `src/vault-disc.ts`: reading the notes and their links,
  with a watcher per vault that leaves with the package.
- `src/client.tsx`: the browser half. The page and the card load what draws
  them when they are shown (`src/brain-disc.tsx`,
  `src/cockpit-vault-graph-tile.tsx`, `src/vault-graph-scene.ts`).
- `src/vendor/vault-graph/`: the disc, from
  [luke321/vault-graph](https://github.com/luke321/vault-graph), with its two
  libraries. `NOTICE` holds the licences of what `lib/` carries.
- `locales/`: its strings, one file per language of the app.

It is built on the system API (`ctx.timon`, `@timon/system`), which only
packages signed by Timon receive: do not start a plugin of yours from it, see
`examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
both halves.
