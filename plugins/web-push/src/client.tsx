/**
 * Browser half: this device's opt-in, in Settings › Interface › Notifications
 * and at the head of the notification archive, which paints the `push` entry.
 */
import { installPackageStyles, scopedToPackage, whileZoneVisible, type ClientContext } from '@timon/system';
import css from 'timon:styles';
import { PushToggle } from './push-toggle.js';

const PLUGIN = 'web-push';

export function apply(ctx: ClientContext): void {
  ctx.effect(() => installPackageStyles(PLUGIN, css));
  // Ahead of the sounds and of any other entry: it decides whether the rest is heard away from the screen.
  ctx.effect(() => whileZoneVisible('settings.push', () => ctx.slots.register(
    { slot: 'settings.notifications', key: 'push', order: -10 }, scopedToPackage(PLUGIN, PushToggle),
  )));
}
