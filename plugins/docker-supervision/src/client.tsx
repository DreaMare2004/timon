/**
 * Browser half of the Docker supervision: the containers card of a chat, and
 * the line a project shows of its stack on its card and in its panel.
 */
import { installPackageStyles, scopedToPackage, whileZoneVisible, type ClientContext } from '@timon/system';
import css from 'timon:styles';
import { DockerSignalLine } from './line.js';
import { DockerWidget } from './panel.js';
import { t } from './strings.js';

const PLUGIN = 'docker-supervision';
const PICTO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="10" width="5.4" height="5.4" rx=".8"/><rect x="9.3" y="10" width="5.4" height="5.4" rx=".8"/><rect x="9.3" y="3.7" width="5.4" height="5.4" rx=".8"/><rect x="15.6" y="10" width="5.4" height="5.4" rx=".8"/><path d="M3 19.5c3 1.3 6 1.3 9 0s6-1.3 9 0"/></svg>';

export function apply(ctx: ClientContext): void {
  ctx.effect(() => installPackageStyles(PLUGIN, css));
  // Unscoped: it is made of `@timon/ui` pieces only, and a wrapper would keep the list open around a line with nothing to say.
  ctx.slots.register({ slot: 'project.signal', key: 'containers', order: 20 }, DockerSignalLine);
  ctx.effect(() => whileZoneVisible('chat.panel.docker', () => ctx.slots.register({
    slot: 'chat.right.widget',
    key: 'docker',
    widget: {
      title: t('widget.title'), description: t('widget.description'), icon: PICTO, height: 260, minHeight: 140,
      // The place a person gave the card while Docker was a module.
      formerIds: ['plugin:@timon/docker-supervision:docker'],
    },
  }, scopedToPackage(PLUGIN, DockerWidget))));
}
