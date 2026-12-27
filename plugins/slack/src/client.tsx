import type { ClientContext } from '@timon/system';
import css from 'timon:styles';
import { registerMessagingSettings } from '../../../packages/messaging-kit/src/client/index.js';
import { screens } from './screens.js';

export function apply(ctx: ClientContext): void {
  registerMessagingSettings(ctx, css, screens);
}
