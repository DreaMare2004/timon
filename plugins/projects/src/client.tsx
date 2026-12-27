/** Browser half of the Projects card: the projects by name, each opening its canvas on the Agents page. */
import { installPackageStyles, registerCockpitCard, scopedToPackage, type ClientContext } from '@timon/system';
import css from 'timon:styles';
import { ProjectsOverview } from './overview.js';
import { t } from './strings.js';

const PLUGIN = 'projects';
const PICTO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 9a2 2 0 0 1 2-2H9l2 2h7.5a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><path d="M6.5 7V5.5a1.5 1.5 0 0 1 1.5-1.5h3l1.5 1.5H18a1.5 1.5 0 0 1 1.5 1.5V9"/></svg>';

export function apply(ctx: ClientContext): void {
  ctx.effect(() => installPackageStyles(PLUGIN, css));
  registerCockpitCard(ctx, {
    key: 'overview',
    widget: {
      title: t('widget.title'), description: t('widget.description'), icon: PICTO, zone: 'gauche', height: 300, minHeight: 150,
      // The place a person gave the card while this was a module.
      formerIds: ['plugin:@timon/projects:overview'],
    },
    Component: scopedToPackage(PLUGIN, ProjectsOverview),
  });
}
