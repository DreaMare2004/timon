/** Browser half: GPT-Live registered as a voice engine, with its settings. It holds no call and opens no microphone. */
import { installPackageStyles, scopedToPackage, type ClientContext } from '@timon/system';
import css from 'timon:styles';
import { createEngine } from './client/engine.js';
import { settingsOf } from './client/settings.js';

const PLUGIN = 'gpt-live';

export function apply(ctx: ClientContext): void {
  ctx.effect(() => installPackageStyles(PLUGIN, css));
  const engine = createEngine(ctx.api, ctx.realtime);
  ctx.slots.register({ slot: 'voice.engine', key: engine.id, voice: engine }, scopedToPackage(PLUGIN, settingsOf(ctx.api)));
}
