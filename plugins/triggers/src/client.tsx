/** Browser half of the triggers: their page, its menu entry, and the address the routines had. */
import { installPackageStyles, type ClientContext } from '@timon/system';
import css from 'timon:styles';
import { registerTriggersSurfaces } from './surfaces.js';

const PLUGIN = 'triggers';

export function apply(ctx: ClientContext): void {
  ctx.effect(() => installPackageStyles(PLUGIN, css));
  registerTriggersSurfaces(ctx, PLUGIN, 'nav.triggers');
}
