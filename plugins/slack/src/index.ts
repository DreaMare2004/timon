import type { PluginContext } from '../../../packages/sdk/src/index.js';
import { installMessaging } from '../../../packages/messaging-kit/src/index.js';
import { slack } from './platform.js';

export function apply(ctx: PluginContext): void {
  installMessaging(ctx, slack());
}
