/**
 * Browser half of the built-in browser: the browser as a content of the island workspace, and the
 * navigation pilot in the settings. "Open the browser" (`native-browser-opener.tsx` of the app)
 * opens it as a popup over the page; it has no window of its own.
 */
import { Suspense, createElement, lazy, type ComponentType } from 'react';
import { ISLAND_ICON_BROWSER, installPackageStyles, scopedToPackage, type ClientContext } from '@timon/system';
import css from 'timon:styles';
import { BROWSER_ISLAND_KEY, BROWSER_ISLAND_TYPE, parseBrowserIslandParams } from './island-params.js';
import { t } from './strings.js';

const PLUGIN = 'browser-embedded';

/** Read when a tab first shows: the view (remote surface, passwords, prompts) weighs more than the rest of the package. */
function onDemand(load: () => Promise<{ default: ComponentType }>): ComponentType {
  const Screen = lazy(load);
  return scopedToPackage(PLUGIN, () => <Suspense fallback={null}><Screen /></Suspense>);
}

export function apply(ctx: ClientContext): void {
  ctx.effect(() => installPackageStyles(PLUGIN, css));
  ctx.slots.register({
    slot: 'island.content',
    key: BROWSER_ISLAND_KEY,
    island: {
      typeId: BROWSER_ISLAND_TYPE,
      title: t('aria.embeddedBrowser'),
      icon: ISLAND_ICON_BROWSER,
      parseParams: parseBrowserIslandParams,
      // Published to the daemon, which checks an agent's proposal against
      // it: undeclared, a proposal without `agent` passed there and was
      // refused only on the user's card.
      params: {
        agent: { type: 'string', required: true, maxLength: 128, description: 'Name of the agent whose built-in browser opens (letters, digits, `.`, `_`, `-`). Its profile follows from the agent; no param chooses one.' },
        // Still declared so a proposal that carries it is not refused; the view drops it.
        mission: { type: 'string', nullable: true, maxLength: 64, description: 'Ignored: the browser follows the conversation the chat shows for this agent, or the agent\'s own profile.' },
        display: { type: 'string', enum: ['auto', 'mobile', 'desktop'], description: 'Viewport the page renders at; `auto` follows the island\'s width.' },
      },
      volatileParams: ['mission'],
      // One native view and one control lease per agent's browser.
      singletonBy: 'agent',
      minWidth: 320,
    },
  }, onDemand(async () => ({ default: (await import('./island.js')).BrowserIsland })));
  // Under the rows of the browser's own settings (pointer speed, lanes).
  ctx.slots.register({ slot: 'settings.browser', key: 'navigation-pilot' }, onDemand(async () => ({ default: (await import('./pilot-settings.js')).BrowserPilotSettings as ComponentType })));
}
