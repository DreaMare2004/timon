# Company

Official Timon package: the org chart of the agents, at `/company` and as a view
of the Agents page. A card per agent with its job title, linked to the one it
reports to; click it to change either.

It ships with Timon switched off, and can be removed like any plugin. It has a
browser half only: who reports to whom is a setting of each agent, and the job
titles are kept in the layout of the account, so both outlive the package.

- `src/client.tsx`: the page and the view it registers.
- `src/company-view.tsx`: the chart, loaded when it opens.
- `src/model.ts`: the tree and its drawing, without a screen.
- `src/messages.json`: its strings.

It is built on the system API (`@timon/system`), which only packages signed by
Timon receive: do not start a plugin of yours from it, see `examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks it.
