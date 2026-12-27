# Notifications

Official Timon package: the notification centre. The bell and its list, the
archive page, the sounds, and the routes behind them.

It ships with Timon and can be removed like any plugin. The cards and the
imported sounds stay in Timon's data: reinstalling the package, from the copy
that ships with Timon or from the marketplace, finds them again. While it is
away, Timon raises no card: nobody could read it. The Web Push package needs
this one.

- `src/index.ts`, `src/routes.ts`, `src/sound-routes.ts`: the daemon half,
  under `/api/notifications`.
- `src/client.tsx`: the browser half. The bell (`notification-bell.tsx`,
  `bell-widget.tsx`), its list (`notification-feed.tsx`), the archive page
  (`notifications-page.tsx`).
- `src/sounds.ts`, `src/sound-behavior.ts`: one sound per event, in one tab.
- `src/use-notification-prefs.ts`, `src/use-notification-sound-prefs.ts`: the
  settings of the account, one store for the document each.
- `locales/`: its strings, one file per language of the app.

Raising and closing a card belongs to the daemon
(`orchestrator/src/notifications.ts`), which its permissions and its jobs call.
The column of the Agents page belongs to the app, and hides without this
package.

It is built on the system API (`ctx.timon`, `@timon/system`), which only
packages signed by Timon receive: do not start a plugin of yours from it, see
`examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
both halves.
