# Voice

Official Timon package: reading answers aloud, on this machine.

It ships with Timon and can be removed like any plugin. It stores nothing. It
starts the local speech service when the installation has one; which service
the app calls (`TIMON_TTS_URL`, else the local one) is decided by the daemon.

- `src/index.ts`: what to start, if anything.
- `src/container.ts`: the container of the development stack.

It is built on the system API (`ctx.timon`), which only packages signed by
Timon receive: do not start a plugin of yours from it, see `examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
the sources.
