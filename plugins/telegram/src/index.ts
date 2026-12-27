import type { PluginContext } from '../../../packages/sdk/src/index.js';
import { installMessaging } from '../../../packages/messaging-kit/src/index.js';
import { importChannels } from './legacy.js';
import { telegram } from './platform.js';
import { useTimon, type Timon } from './timon.js';
import { startWorkers } from './workers.js';

export async function apply(ctx: PluginContext & { timon: Timon }): Promise<void> {
  useTimon(ctx.timon);
  const messaging = installMessaging(ctx, telegram(ctx.storage.kv));
  await importChannels(messaging);
  const stop = startWorkers();
  if (stop) ctx.effect(() => stop);
}
