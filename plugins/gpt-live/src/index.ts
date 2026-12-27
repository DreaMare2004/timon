/**
 * The `gpt-live` package: OpenAI GPT-Live as a voice engine.
 *
 * GPT-Live only carries the spoken conversation. It runs in CLIENT delegation
 * mode: every time it needs an answer it hands the turn back to the browser,
 * where the call package posts the user's words to the mission as an ordinary
 * message. The mission's own agent (its backend, tools, cwd, history) stays the
 * brain; the voice model never replaces it.
 *
 * The session is opened by the Codex CLI on one of the caller's ChatGPT accounts
 * (`codex/`): the daemon holds one `codex app-server` process for the length of
 * the call and trades the browser's WebRTC offer for its answer. Audio then
 * flows browser ↔ OpenAI directly.
 *
 * The answers of the agent come from the call package, through `ctx.voice` as
 * for any engine, and reach the voice even with the page frozen.
 *
 * Experimental and off by default (`TIMON_GPT_LIVE_ENABLED`).
 */
import type { PluginContext } from '../../../orchestrator/src/plugins/context.js';
import { codexAccounts } from './codex/accounts.js';
import { createCodexVoice, hostCodexLauncher } from './codex/calls.js';
import { registerRoutes } from './routes.js';
import { useTimon, type Timon } from './timon.js';

const ENGINE_ID = 'gpt-live';

type Context = Pick<PluginContext, 'realtime' | 'router' | 'voice'> & { timon: Timon; effect(run: () => () => void): unknown };

export function apply(ctx: Context): void {
  useTimon(ctx.timon);
  const voice = createCodexVoice({
    launcher: hostCodexLauncher(),
    accounts: codexAccounts,
    homeRoot: ctx.timon.host.homeFolder('voice-runs'),
    changed: (ownerUserId, callId) => {
      // Refused, or the package is going: the page asks again by itself a few seconds later.
      try { ctx.realtime.publish('changed', { callId }, { ownerUserId }); } catch { console.warn('[gpt-live] the page could not be told'); }
    },
  });
  registerRoutes(ctx.router(), voice, ctx.voice.ownsCall);
  ctx.voice.onAnswer(ENGINE_ID, voice.say);
  ctx.voice.onCallEnded(voice.release);
  // Package turned off or removed, daemon stopping: no call keeps its process.
  ctx.effect(() => () => voice.dispose());
}
