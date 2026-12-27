import { installPackageStyles, type ClientContext } from '@timon/system';
import css from 'timon:styles';
import { registerTriggersSurfaces } from '../../triggers/src/surfaces.js';

/** The page of the `triggers` package, compiled into this one: it shows the routines alone when the triggers are off. */
export function standIn(ctx: ClientContext): void {
  ctx.effect(() => installPackageStyles('routines', css));
  registerTriggersSurfaces(ctx, 'routines', 'nav.routines');
}
