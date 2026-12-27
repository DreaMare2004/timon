/**
 * The rail of bots as a widget (`plugin:bots:rail`).
 *
 * On `/bots` it sits in an island of its own, beside the route's island that
 * holds the chat: a pick writes `?agent=` and the chat follows. Dropped on any
 * other view, a pick brings the bot's chat to that view (`pickBot`), the
 * next picks re-targeting that same chat: never a page change.
 */
import { createElement, useCallback, useMemo, type ReactElement } from 'react';
import { cn } from '@timon/ui';
import { useActiveAgents, useInIsland, useIslandBus, usePathname, useRouter, useSearchParams, type ActiveState, type WidgetProps } from '@timon/system';
import { BOTS_ROUTE } from './bots-islands.js';
import { pickBot } from './bots-pick.js';
import { BotsRail } from './bots-rail.js';
import { useBots } from './use-bots.js';

export function useBotStates(): Map<string, ActiveState> {
  const active = useActiveAgents();
  return useMemo(() => {
    const map = new Map<string, ActiveState>();
    for (const agent of active) map.set(agent.name, agent.state);
    return map;
  }, [active]);
}

/** Picks a bot from wherever the rail is painted; `after` runs once the pick is routed (closing a drawer). */
export function useBotPick(after?: () => void): (name: string) => void {
  const router = useRouter();
  const pathname = usePathname();
  const bus = useIslandBus();
  const inIsland = useInIsland();
  return useCallback((name: string) => {
    const href = pickBot({ agent: name, pathname, bus, inIsland });
    // `push`, not `replace`: on `/bots` picking a bot is a navigation the back
    // button undoes. A soft one: the view and its islands stay mounted. Also
    // the way out when the workspace refused to open the chat (island limit).
    if (href) router.push(href);
    after?.();
  }, [router, pathname, bus, inIsland, after]);
}

export function BotsRailWidget({ handle, className }: WidgetProps): ReactElement {
  const pathname = usePathname();
  const params = useSearchParams();
  const { bots, teams, projects, refresh } = useBots();
  const states = useBotStates();
  const pick = useBotPick();
  // Only `/bots` names a selected bot: elsewhere the chats it opened are tabs.
  const selected = pathname === BOTS_ROUTE ? params.get('agent') : null;
  return (
    <div className={cn('flex h-full min-h-0 flex-col', className)}>
      <BotsRail
        bots={bots}
        teams={teams}
        projects={projects}
        selected={selected}
        states={states}
        onSelect={pick}
        onChanged={refresh}
        headerActions={handle}
      />
    </div>
  );
}
