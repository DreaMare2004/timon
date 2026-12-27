/** Browser half: the calls of the chat, the bubble that shows them and their settings. It names no engine. */
import { installPackageStyles, registerCallControl, registerDefaultOccupant, scopedToPackage, type ClientContext } from '@timon/system';
import css from 'timon:styles';
import { CallBubble } from './client/bubble.js';
import { createCallControl } from './client/control.js';
import { followCallsElsewhere } from './client/elsewhere.js';
import { settingsOf } from './client/settings.js';

const PLUGIN = 'call';

export function apply(ctx: ClientContext): void {
  ctx.effect(() => installPackageStyles(PLUGIN, css));
  registerDefaultOccupant(ctx, 'call.bubble', scopedToPackage(PLUGIN, CallBubble), { bubble: { frame: 'none' } });
  ctx.effect(() => followCallsElsewhere(ctx.realtime));
  ctx.effect(() => {
    const { control, choiceChanged, dispose } = createCallControl(ctx.realtime);
    const leave = registerCallControl(control);
    ctx.slots.register({ slot: 'settings.voice', key: PLUGIN }, scopedToPackage(PLUGIN, settingsOf(choiceChanged)));
    return () => { leave(); dispose(); };
  });
}
