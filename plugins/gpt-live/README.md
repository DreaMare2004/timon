# GPT-Live voice

Official Timon package: the voice engine that runs on OpenAI GPT-Live.

It ships with Timon and can be removed like any plugin. It needs the `call`
package, which keeps the call, its button and its settings, follows the agent's
answers and hands them over through `ctx.voice`, page frozen or not. This one
only listens and speaks: it registers in the slot `voice.engine`, by the public
contract of any engine, and never opens the microphone itself.

- `src/client.tsx`, `src/client/engine.ts`: the engine, a WebRTC link from the
  microphone it is lent to OpenAI, and the events it tells the call.
- `src/client/settings.tsx`: on or off, and the speaking pace, shown with the
  settings of the calls.
- `src/routes.ts`: `/api/plugins/gpt-live/*`, what that half asks the daemon.
- `src/prompt.ts`: what the voice is told when a call opens.
- `src/codex/calls.ts`: the session, one `codex app-server` process held for its length, on
  the ChatGPT sign-in the caller's Codex missions use. Its private folder,
  under `voice-runs` in the Timon home, is removed with the call.

It is built on the system API (`ctx.timon`), which only packages signed by
Timon receive: do not start a plugin of yours from it, see `examples/`.

`npm run build` writes `lib/`, which is committed. `npm run typecheck` checks
the sources.
