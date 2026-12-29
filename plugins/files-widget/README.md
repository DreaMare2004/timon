# Files card

Official Timon package: the card of the chat that shows the files of the
agent's working folder, to open, create, rename, move and delete.

It ships with Timon and can be removed like any plugin. It has a browser half
only and stores nothing: the folder belongs to the agent and stays as it is.
Files open in the viewer of the app, which is there while this package runs.

- `src/client.tsx`: the card. The file tree and the viewer are the app's.
- `locales/`: its strings, one file per language of the app.

It is built on the system API (`@timon/system`), which only packages signed by
Timon receive: do not start a plugin of yours from it, see `examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks it.
