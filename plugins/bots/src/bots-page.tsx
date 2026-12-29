/**
 * `/bots` — the route's island: the chat of the bot picked in the rail.
 *
 * The rail is a widget (`bots-rail-widget.tsx`) shown in an island of its own,
 * beside this one: when the view holds no arrangement yet, the page lays out
 * both (`botsSeedTree`). The selected bot lives in `?agent=`, not in a state
 * of this component: a deep link opens the right conversation, the back
 * button walks back through the bots that were visited, and the rail's island
 * talks to this one through the URL alone. A link naming an agent this view
 * does not list (unknown, a workspace hub, or one the account cannot see)
 * opens the view with nothing selected, never a chat with a stranger.
 *
 * Right after the onboarding the page is also where the main TIM welcomes its
 * person (the app's own `MainAgentWelcome`): while the daemon says the welcome has not ended
 * (`capabilities.mainAgentOnboarding`), the main TIM's chat is that
 * conversation, and it stays on screen for the rest of the visit. A later
 * visit reopens it as it ended, as long as it is the main TIM's latest
 * conversation (`useEndedWelcome`).
 */
import { createElement, useCallback, useEffect, useMemo, useState, type ReactElement } from 'react';
import { Bot as BotIcon, PanelLeft, Plus } from 'lucide-react';
import { openInIsland } from '@timon/ui';
import {
  AgentConversation, agentLabel, EndedMainAgentWelcome, Link, mainAgentChatMode, MainAgentWelcome, openAgentEditor, Sheet, SheetContent, SheetTitle,
  useCapabilities, useEndedWelcome, useIslandBus, useRouter, useSearchParams, useSeededIslands,
} from '@timon/system';
import { BOTS_ROUTE, botsRailContent, botsSeedTree, isBotsRailTab } from './bots-islands.js';
import { BotsRail } from './bots-rail.js';
import { useBotPick, useBotStates } from './bots-rail-widget.js';
import { CloisonnementStrip } from './cloisonnement.js';
import { Scope } from './scope.js';
import { t } from './strings.js';
import { mainBotOf } from './types.js';
import { linkedBot, useBots } from './use-bots.js';

const ISLANDS = { id: 'bots', name: () => t('nav.bots'), tree: botsSeedTree };

export function BotsPage(): ReactElement {
  const params = useSearchParams();
  const router = useRouter();
  const asked = params.get('agent');
  const { bots, teams, projects, loading, refresh } = useBots();
  const [drawer, setDrawer] = useState(false);
  const states = useBotStates();
  const bus = useIslandBus();
  useSeededIslands(ISLANDS);

  // The landing page after onboarding: with no bot named, the main one is
  // open, ready to talk to. `replace`: there is nothing to go back to.
  const main = mainBotOf(bots);
  useEffect(() => {
    if (!asked && !loading && main) router.replace(`${BOTS_ROUTE}?agent=${encodeURIComponent(main)}`);
  }, [asked, loading, main, router]);

  // Only an agent of the list is selected: the chat waits for the list, so a
  // link to an agent it does not hold never opens that agent's conversation.
  const selectedBot = useMemo(() => linkedBot(bots, asked), [bots, asked]);
  const selected = selectedBot?.name ?? null;

  // The welcome, or the plain chat (`mainAgentChatMode`).
  const caps = useCapabilities();
  const [welcomeMission, setWelcomeMission] = useState<{ agent: string; missionId: string } | null>(null);
  const onWelcomeMission = useCallback((agent: string, missionId: string) => setWelcomeMission({ agent, missionId }), []);
  const onWelcomeClosed = useCallback(() => setWelcomeMission(null), []);
  const welcomeAgent = welcomeMission?.agent ?? null;
  // Looked up only where it can matter: the main TIM, the welcome over and not on screen in this visit.
  const welcomeOver = caps !== null && caps.firstRun === false && caps.mainAgentOnboarding !== true;
  const ended = useEndedWelcome(selected && selected === main && welcomeOver && welcomeAgent !== selected ? selected : null);
  const chatMode = mainAgentChatMode({ selected, main, caps, welcomeAgent, ended });

  // The rail's own island is the usual way to pick. Without it — a phone,
  // where islands become tabs, or the island closed — a drawer stands in.
  const railShown = !bus.narrow && bus.tabs.some((tab) => isBotsRailTab(tab.content));
  const closeDrawer = useCallback(() => setDrawer(false), []);
  const pick = useBotPick(closeDrawer);
  const showRail = () => {
    if (!bus.narrow && openInIsland(botsRailContent(), { edge: 'left' })) return;
    setDrawer(true);
  };

  // Fills the page's island rather than the viewport: split, the island is a
  // fraction of the screen and `--timon-topbar-h` reads 0 inside it, so a
  // viewport height pushed the chat's composer out of the island's clip.
  return (
    <main className="flex min-h-0 flex-1">
      {/* This view's audience is the non-technical user, who reads it on a
          phone as often as not. */}
      <Sheet open={drawer} onOpenChange={setDrawer}>
        <SheetContent side="left" className="p-0" style={{ width: 280, maxWidth: 280 }}>
          <SheetTitle className="sr-only">{t('nav.bots')}</SheetTitle>
          <Scope><BotsRail bots={bots} teams={teams} projects={projects} selected={selected} states={states} onSelect={pick} onChanged={refresh} /></Scope>
        </SheetContent>
      </Sheet>
      <section className="flex min-h-0 min-w-0 flex-1 flex-col">
        {!railShown && (
          <button
            type="button"
            onClick={showRail}
            className="flex items-center gap-1.5 px-4 py-2 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
          >
            <PanelLeft className="size-3.5" />
            {selectedBot ? agentLabel(selectedBot) : t('bots.showRail')}
          </button>
        )}
        {/* Not above the main TIM's welcome: a rule on teams means nothing to
            someone meeting their first agent. Nor while that is looked up. */}
        {selectedBot && chatMode !== 'welcome' && chatMode !== 'hold' && (
          <CloisonnementStrip
            bot={selectedBot}
            team={teams.find((team) => team.id === selectedBot.team) ?? null}
          />
        )}
        {selected ? (
          /* Keyed on the bot, like `chat-route.tsx`: without a remount the
             chat keeps the previous agent's project and mission, and shows
             the wrong conversation. */
          chatMode === 'welcome'
              ? <MainAgentWelcome key={`welcome:${selected}`} onMission={onWelcomeMission} onClosed={onWelcomeClosed} />
              : chatMode === 'ended' && ended
                ? <EndedMainAgentWelcome key={`ended:${ended.missionId}`} welcome={ended} />
                : chatMode === 'chat' && <AgentConversation key={selected} agent={selected} />
        ) : loading ? (
          // The list decides what a link may open: nothing is painted before it.
          <div aria-hidden className="flex-1" />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
            <BotIcon className="size-8 text-muted-foreground/60" />
            <p className="max-w-sm text-[12px] text-muted-foreground">
              {bots.length > 0 ? t('bots.emptyTitle') : t('bots.emptyNoBots')}
            </p>
            <Link
              href="/edit?new=1"
              onClick={(e) => {
                e.preventDefault();
                openAgentEditor({ isNew: true });
              }}
              className="flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-[11px] transition-colors hover:bg-muted/40"
            >
              <Plus className="size-3.5" />
              {t('bots.newBot')}
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}
