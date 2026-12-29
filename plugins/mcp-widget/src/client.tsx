/** The chat's MCP card, all there is to this package: the servers and what an agent is given stay with the agents. */
import { installPackageStyles, scopedToPackage, whileZoneVisible, type ClientContext } from '@timon/system';
import css from 'timon:styles';
import { McpCard } from './panel.js';
import { t } from './strings.js';

const PLUGIN = 'mcp-widget';
const PICTO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3.5v4M15 3.5v4"/><path d="M6.5 7.5h11v3a5.5 5.5 0 0 1-11 0z"/><path d="M12 16v4.5"/></svg>';

export function apply(ctx: ClientContext): void {
  ctx.effect(() => installPackageStyles(PLUGIN, css));
  ctx.effect(() => whileZoneVisible('chat.panel.mcp', () => ctx.slots.register({
    slot: 'chat.right.widget',
    key: 'mcp',
    widget: {
      title: t('widget.title'), description: t('widget.description'), icon: PICTO, height: 220, minHeight: 120,
      // The places a person gave the card while it was a module, then part of the agents.
      formerIds: ['plugin:@timon/mcp-widget:mcp', 'plugin:@timon/agents:mcp'],
    },
  }, scopedToPackage(PLUGIN, McpCard))));
}
