# Documents in the chat

Official Timon package: the HTML documents an agent, a user or a plugin shows in
a conversation.

It ships with Timon and can be removed like any plugin. Removing it keeps the
documents: they come back with it. Without it `ui_render` answers that the
module is off, and a conversation shows one line in place of a document.

The daemon keeps what others build on (`ctx.timon.documents`): the rows, who may
read them, the policy a page is served under, and how an answer reaches the
agent. The app keeps the sandboxed frame, which plugins use too.

- `src/index.ts`, `src/routes.ts`: the routes under `/api/ui-documents`, and the
  removal of the documents of finished missions.
- `src/client.tsx`, `src/card.tsx`: the card, which a plugin may replace
  (`chat.document`).

It is built on the system API (`ctx.timon`), which only packages signed by
Timon receive: do not start a plugin of yours from it, see `examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
the sources.
