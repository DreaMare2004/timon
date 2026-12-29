# Phone notifications (Web Push)

Official Timon package: a system notification on the phone, or on any browser
that turned it on, when Timon waits for a decision.

It ships with Timon and can be removed like any plugin. The subscribed devices
stay in Timon's database: reinstalling the package, from the copy that ships
with Timon or from the marketplace, finds them again. The service worker that
shows the message belongs to the app.

- `src/index.ts`, `src/routes.ts`: the daemon half, under `/api/push/…`.
- `src/push.ts`: which devices receive what, and where a notification leads.
- `src/client.tsx`, `src/push-toggle.tsx`: this device's switch.
- `locales/`: its strings, one file per language of the app.

The VAPID private key stays with the daemon, which signs and sends: the package
never holds it.

It is built on the system API (`ctx.timon`, `@timon/system`), which only
packages signed by Timon receive: do not start a plugin of yours from it, see
`examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
both halves.
