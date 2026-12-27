/**
 * Browser half of a project's repository: the Branches, Graph and Publish cards
 * of a chat, and the line a project shows of it on its card and in its panel.
 */
import { Suspense, createElement, lazy, type ComponentType } from 'react';
import { installPackageStyles, scopedToPackage, useChatProject, whileZoneVisible, type ClientContext } from '@timon/system';
import css from 'timon:styles';
import type { GitWidgetProps } from './git-panel.js';
import { t } from './strings.js';

const PLUGIN = 'git';
const PICTOS = {
  branches: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="6.5" cy="5.5" r="2"/><circle cx="6.5" cy="18.5" r="2"/><circle cx="17.5" cy="7.5" r="2"/><path d="M6.5 7.5v9"/><path d="M17.5 9.5c0 3.5-2 5-5.5 5H9.5a3 3 0 0 0-3 2"/></svg>',
  graph: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/><path d="M12 7v3M12 14v3"/><path d="M14 12h6"/><path d="M4 12h6"/></svg>',
  publish: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18.5a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 8.5a4 4 0 0 1-.5 10"/><path d="M12 19.5v-8M9 14l3-3 3 3"/></svg>',
};

/**
 * Ids the single Git card was stored under, newest first. Each of the three
 * cards split out of it claims them all: together they take over its place
 * as one stack (`widget-defaults.ts`), and a link to the card leads to
 * Branches, the first claimant.
 */
const FORMER_CARD = [
  'plugin:@timon/git:repository',
  'plugin:@timon/git:git-remote',
  'plugin:@timon/git:Git',
  'plugin:@timon/kanban-code:git-remote',
  'plugin:@timon/kanban-code:Git',
];

/** Read when a chat shows the card, and only once the conversation is on screen. */
function chatCard(load: () => Promise<{ default: ComponentType<GitWidgetProps> }>): ComponentType {
  const Panel = lazy(load);
  return scopedToPackage(PLUGIN, () => {
    const chat = useChatProject();
    return chat && <Suspense fallback={null}><Panel agentId={chat.agentId} slug={chat.slug} /></Suspense>;
  });
}

const Line = lazy(() => import('./git-line.js').then((m) => ({ default: m.GitSignalLine })));

export function apply(ctx: ClientContext): void {
  ctx.effect(() => installPackageStyles(PLUGIN, css));
  // Unscoped: it is made of `@timon/ui` pieces only, and a wrapper would keep the list open around a line with nothing to say.
  ctx.slots.register({ slot: 'project.signal', key: 'git', order: 10 }, () => <Suspense fallback={null}><Line /></Suspense>);

  const register = (key: keyof typeof PICTOS, Component: ComponentType) => ctx.slots.register({
    slot: 'chat.right.widget',
    key,
    widget: {
      title: t(`cards.${key}.title`), description: t(`cards.${key}.description`), icon: PICTOS[key], height: 320, minHeight: 180,
      // The place a person gave the card while Git was a module.
      formerIds: [`plugin:@timon/git:${key}`, ...FORMER_CARD],
    },
  }, Component);
  register('branches', chatCard(() => import('./git-panel.js').then((m) => ({ default: m.GitBranchesPanel }))));
  register('graph', chatCard(() => import('./git-panel.js').then((m) => ({ default: m.GitGraphPanel }))));
  // The `lite` preset hides this one and keeps the branches and the graph.
  const Publish = chatCard(() => import('./git-panel.js').then((m) => ({ default: m.GitPublishPanel })));
  ctx.effect(() => whileZoneVisible('chat.panel.git-remote', () => register('publish', Publish)));
}
