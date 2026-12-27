# TODO outcomes

Official Timon package: tells the author of an idea of the TO DO notebook what
became of it. An idea gets an outcome (fixed, declined, duplicate, needs info,
in progress, planned) and a public note, announced through `todo_resolved` for
a trigger to forward where the idea came from.

It ships with Timon and can be removed like any plugin. The outcomes stay in
Timon's database: reinstalling the package, from the copy that ships with
Timon or from the marketplace, finds them again.

- `src/index.ts`, `src/routes.ts`: the daemon half and its two reads.
- `src/outcome.ts`: the outcome as an extension of the write of an idea.
- `src/vocabulary.ts`: the closed list of outcomes, shared by both halves.
- `src/client.tsx`, `src/outcome-block.tsx`: the block of the idea's detail.
- `locales/`: its strings, one file per language of the app.

It is built on the system API (`ctx.timon`, `@timon/system`), which only
packages signed by Timon receive: do not start a plugin of yours from it, see
`examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
both halves.
