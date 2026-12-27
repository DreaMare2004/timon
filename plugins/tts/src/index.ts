/**
 * In-app voice (piper): starts the local speech service when this installation
 * has one. It supervises no process: piper is either remote, or in a container
 * with its own `restart: unless-stopped`.
 */
import { startContainer } from './container.js';
import { useTimon, type Timon } from './timon.js';

export function apply(ctx: { timon: Timon; effect(fn: () => () => void): void }): void {
  useTimon(ctx.timon);
  const service = ctx.timon.speech.service();
  if (service.source === 'external') {
    console.log(`[tts] external service (TIMON_TTS_URL) — nothing to start: ${service.url}`);
    return;
  }
  if (service.source === 'none') {
    // Informative, never an error: nothing failed. The packaged case is the
    // common one, and telling a user to build an image they do not have is
    // worse than saying nothing.
    console.log(service.containers
      ? `[tts] disabled: no ${service.composeFile} in this installation — set TIMON_TTS_URL to enable voice`
      : service.suppressed
        ? `[tts] disabled: ${service.suppressed}`
        : '[tts] disabled: neither TIMON_TTS_URL nor `containers` capability');
    return;
  }
  ctx.effect(() => startContainer(service));
}
