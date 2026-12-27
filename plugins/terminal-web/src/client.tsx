/**
 * Browser half of the built-in terminal: the `/terminal` page and its menu
 * entry, a session as a content of the island workspace, and the answer to
 * "open the terminal" from anywhere in the app (a button of the composer, a
 * command card), which shows a session of the view's scope as an island.
 */
import { SquareTerminal } from 'lucide-react';
import { Suspense, createElement, lazy, type ComponentType } from 'react';
import {
  ISLAND_ICON_TERMINAL, TERMINAL_SHOWN_EVENT, fetchTerminalStatus, installPackageStyles, onTerminalOpen, registerProductPage, scopedToPackage,
  settingsPath, toast, type ClientContext,
} from '@timon/system';
import { openInIsland } from '@timon/ui';
import css from 'timon:styles';
import { queueTerminalInsert } from './insert.js';
import { TERMINAL_ISLAND_KEY, TERMINAL_ISLAND_TYPE, killTerminalOfTab, newTerminalTab, parseTerminalIslandParams } from './island-params.js';
import { openTerminalSession } from './open.js';
import { createTerminalSession } from './sessions.js';
import { t } from './strings.js';

const PLUGIN = 'terminal-web';

/** Read when the screen opens: the shell view weighs more than the rest of the package. */
function onDemand(load: () => Promise<{ default: ComponentType }>): ComponentType {
  const Screen = lazy(load);
  return scopedToPackage(PLUGIN, () => <Suspense fallback={null}><Screen /></Suspense>);
}

export function apply(ctx: ClientContext): void {
  ctx.effect(() => installPackageStyles(PLUGIN, css));
  registerProductPage(ctx, {
    route: '/terminal',
    Component: onDemand(() => import('./page.js')),
    nav: { label: () => t('nav.terminal'), icon: SquareTerminal, order: 230, zone: 'nav.terminal' },
  });
  ctx.slots.register({
    slot: 'island.content',
    key: TERMINAL_ISLAND_KEY,
    island: {
      typeId: TERMINAL_ISLAND_TYPE,
      title: t('terminal.title'),
      icon: ISLAND_ICON_TERMINAL,
      parseParams: parseTerminalIslandParams,
      params: {
        sessionId: { type: 'string', maxLength: 128, description: 'Id of a live terminal session of the user, such as one already open in their workspace (islands_get). Omit it with `fresh`.' },
        scope: { type: 'string', nullable: true, maxLength: 210, description: 'Scope key the session is filed under: `project:<slug>` or `agent:<name>`.' },
        fresh: { type: 'boolean', description: 'Start a new shell when the user applies the layout, instead of showing an open session (then omit `sessionId`).' },
      },
      volatileParams: ['sessionId', 'fresh'],
      // One view per session: a pty has one size, two views would fight over it.
      singletonBy: 'sessionId',
      minWidth: 320,
      // The scope's shells share one island: a new one lands beside the others.
      groupBy: 'scope',
      newTab: newTerminalTab,
      onClose: killTerminalOfTab,
    },
  }, onDemand(() => import('./island.js')));
  // Only a user's gesture asks: a command an agent suggests never opens one by itself.
  ctx.effect(() => onTerminalOpen((scope, request) => openTerminalSession(scope, request, {
    status: () => fetchTerminalStatus(),
    create: (input) => createTerminalSession(input),
    show: (content) => openInIsland(content, { edge: 'float' }),
    insert: queueTerminalInsert,
  }).then((outcome) => {
    if (outcome.kind === 'opened') window.dispatchEvent(new Event(TERMINAL_SHOWN_EVENT));
    else if (outcome.kind === 'unavailable') toast.error(t(`terminal.unavailable.${outcome.reason}`, { settingsPath: settingsPath('interface', 'terminal') }));
  }).catch((err: Error) => {
    toast.error(t('terminal.errors.create', { error: err.message }));
  })));
}
