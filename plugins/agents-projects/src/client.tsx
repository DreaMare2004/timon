/** The browser half of the Projects package: the Projects view of the Agents page (`/agents?view=projects`), a project per card. */
import { createElement, lazy, Suspense } from 'react';
import { FolderKanban } from 'lucide-react';
import { installPackageStyles, registerAgentsView, scopedToPackage, type ClientContext } from '@timon/system';
import css from 'timon:styles';
import { PLUGIN } from './scope.js';
import { t } from './strings.js';

const PICTO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/><path d="M8 10v4"/><path d="M12 10v2"/><path d="M16 10v6"/></svg>';

const Grid = lazy(() => import('./agents-grid-client.js').then((m) => ({ default: m.AgentsGridClient })));
const ProjectsView = () => <Suspense fallback={null}><Grid /></Suspense>;

export function apply(ctx: ClientContext): void {
  ctx.effect(() => installPackageStyles(PLUGIN, css));
  registerAgentsView(ctx, {
    key: 'projects',
    // Read when the selector paints, so that the name follows a language switch.
    view: { get label() { return t('agentsViews.projects'); }, icon: PICTO, order: 20 },
    // The page it was: its grant still opens the view, from the menu entry it had.
    former: { route: '/projects', label: () => t('nav.projects'), icon: FolderKanban, order: 30 },
    Component: scopedToPackage(PLUGIN, ProjectsView),
  });
}
