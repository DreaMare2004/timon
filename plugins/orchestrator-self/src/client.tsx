/** Browser half of the daemon's own card, in the chat of the `timon` project. */
import { installPackageStyles, scopedToPackage, whileZoneVisible, type ClientContext } from '@timon/system';
import css from 'timon:styles';
import { OrchestratorSelfWidget } from './panel.js';
import { t } from './strings.js';

const PLUGIN = 'orchestrator-self';
const PICTO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="7" rx="1.5"/><rect x="4" y="13" width="16" height="7" rx="1.5"/><path d="M7.5 7.5h.01M7.5 16.5h.01" stroke-width="2.6"/><path d="M11 7.5h5.5M11 16.5h5.5"/></svg>';

export function apply(ctx: ClientContext): void {
  ctx.effect(() => installPackageStyles(PLUGIN, css));
  ctx.effect(() => whileZoneVisible('chat.panel.orchestrator-self', () => ctx.slots.register({
    slot: 'chat.right.widget',
    key: 'orchestrator',
    widget: {
      title: t('widget.title'), description: t('widget.description'), icon: PICTO, height: 240, minHeight: 130,
      // The place a person gave the card while this was a module.
      formerIds: ['plugin:@timon/orchestrator-self:orchestrator'],
    },
  }, scopedToPackage(PLUGIN, OrchestratorSelfWidget))));
}
