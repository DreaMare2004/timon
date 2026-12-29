/** Browser half: the official connectors lead the featured sections of the Connectors space. */
import { installPackageStyles, scopedToPackage, type ClientContext } from '@timon/system';
import css from 'timon:styles';
import { ConnectorsSection } from './connectors-section.js';

const PLUGIN = 'mcp-apps';

export function apply(ctx: ClientContext): void {
  ctx.effect(() => installPackageStyles(PLUGIN, css));
  ctx.effect(() => ctx.slots.register({ slot: 'mcp.featured', order: 10 }, scopedToPackage(PLUGIN, ConnectorsSection)));
}
