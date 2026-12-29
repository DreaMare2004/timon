/** The chat's Skills card, all there is to this package: the skills and what an agent has of them stay with the agents. */
import { installPackageStyles, scopedToPackage, whileZoneVisible, type ClientContext } from '@timon/system';
import css from 'timon:styles';
import { SkillsCard } from './panel.js';
import { t } from './strings.js';

const PLUGIN = 'skills-widget';
const PICTO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M11 3.5l2.2 5.3 5.3 2.2-5.3 2.2L11 18.5l-2.2-5.3L3.5 11l5.3-2.2z"/><path d="M18.5 15.5v5M16 18h5"/></svg>';

export function apply(ctx: ClientContext): void {
  ctx.effect(() => installPackageStyles(PLUGIN, css));
  ctx.effect(() => whileZoneVisible('chat.panel.skills', () => ctx.slots.register({
    slot: 'chat.right.widget',
    key: 'skills',
    widget: {
      title: t('widget.title'), description: t('widget.description'), icon: PICTO, height: 260, minHeight: 140,
      // The places a person gave the card while it was a module, then part of the agents.
      formerIds: ['plugin:@timon/skills-widget:skills', 'plugin:@timon/agents:skills'],
    },
  }, scopedToPackage(PLUGIN, SkillsCard))));
}
