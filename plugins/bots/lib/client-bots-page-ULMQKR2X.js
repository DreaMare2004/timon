import {
  BotsRail,
  CloisonnementStrip,
  linkedBot,
  mainBotOf,
  useBotPick,
  useBotStates,
  useBots
} from "/api/ui/plugin-bundles/bots/client-chunk-GOIXUP4I.js";
import {
  BOTS_ROUTE,
  Bot,
  PanelLeft,
  Plus,
  Scope,
  botsRailContent,
  botsSeedTree,
  isBotsRailTab,
  t
} from "/api/ui/plugin-bundles/bots/client-chunk-P4GXKCG2.js";

// src/bots-page.tsx
import { createElement, useCallback, useEffect, useMemo, useState } from "react";
import { openInIsland } from "@timon/ui";
import {
  AgentConversation,
  agentLabel,
  EndedMainAgentWelcome,
  Link,
  mainAgentChatMode,
  MainAgentWelcome,
  openAgentEditor,
  Sheet,
  SheetContent,
  SheetTitle,
  useCapabilities,
  useEndedWelcome,
  useIslandBus,
  useRouter,
  useSearchParams,
  useSeededIslands
} from "@timon/system";
var ISLANDS = { id: "bots", name: () => t("nav.bots"), tree: botsSeedTree };
function BotsPage() {
  const params = useSearchParams();
  const router = useRouter();
  const asked = params.get("agent");
  const { bots, teams, projects, loading, refresh } = useBots();
  const [drawer, setDrawer] = useState(false);
  const states = useBotStates();
  const bus = useIslandBus();
  useSeededIslands(ISLANDS);
  const main = mainBotOf(bots);
  useEffect(() => {
    if (!asked && !loading && main) router.replace(`${BOTS_ROUTE}?agent=${encodeURIComponent(main)}`);
  }, [asked, loading, main, router]);
  const selectedBot = useMemo(() => linkedBot(bots, asked), [bots, asked]);
  const selected = selectedBot?.name ?? null;
  const caps = useCapabilities();
  const [welcomeMission, setWelcomeMission] = useState(null);
  const onWelcomeMission = useCallback((agent, missionId) => setWelcomeMission({ agent, missionId }), []);
  const onWelcomeClosed = useCallback(() => setWelcomeMission(null), []);
  const welcomeAgent = welcomeMission?.agent ?? null;
  const welcomeOver = caps !== null && caps.firstRun === false && caps.mainAgentOnboarding !== true;
  const ended = useEndedWelcome(selected && selected === main && welcomeOver && welcomeAgent !== selected ? selected : null);
  const chatMode = mainAgentChatMode({ selected, main, caps, welcomeAgent, ended });
  const railShown = !bus.narrow && bus.tabs.some((tab) => isBotsRailTab(tab.content));
  const closeDrawer = useCallback(() => setDrawer(false), []);
  const pick = useBotPick(closeDrawer);
  const showRail = () => {
    if (!bus.narrow && openInIsland(botsRailContent(), { edge: "left" })) return;
    setDrawer(true);
  };
  return /* @__PURE__ */ createElement("main", { className: "flex min-h-0 flex-1" }, /* @__PURE__ */ createElement(Sheet, { open: drawer, onOpenChange: setDrawer }, /* @__PURE__ */ createElement(SheetContent, { side: "left", className: "p-0", style: { width: 280, maxWidth: 280 } }, /* @__PURE__ */ createElement(SheetTitle, { className: "sr-only" }, t("nav.bots")), /* @__PURE__ */ createElement(Scope, null, /* @__PURE__ */ createElement(BotsRail, { bots, teams, projects, selected, states, onSelect: pick, onChanged: refresh })))), /* @__PURE__ */ createElement("section", { className: "flex min-h-0 min-w-0 flex-1 flex-col" }, !railShown && /* @__PURE__ */ createElement(
    "button",
    {
      type: "button",
      onClick: showRail,
      className: "flex items-center gap-1.5 px-4 py-2 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
    },
    /* @__PURE__ */ createElement(PanelLeft, { className: "size-3.5" }),
    selectedBot ? agentLabel(selectedBot) : t("bots.showRail")
  ), selectedBot && chatMode !== "welcome" && chatMode !== "hold" && /* @__PURE__ */ createElement(
    CloisonnementStrip,
    {
      bot: selectedBot,
      team: teams.find((team) => team.id === selectedBot.team) ?? null
    }
  ), selected ? (
    /* Keyed on the bot, like `chat-route.tsx`: without a remount the
       chat keeps the previous agent's project and mission, and shows
       the wrong conversation. */
    chatMode === "welcome" ? /* @__PURE__ */ createElement(MainAgentWelcome, { key: `welcome:${selected}`, onMission: onWelcomeMission, onClosed: onWelcomeClosed }) : chatMode === "ended" && ended ? /* @__PURE__ */ createElement(EndedMainAgentWelcome, { key: `ended:${ended.missionId}`, welcome: ended }) : chatMode === "chat" && /* @__PURE__ */ createElement(AgentConversation, { key: selected, agent: selected })
  ) : loading ? (
    // The list decides what a link may open: nothing is painted before it.
    /* @__PURE__ */ createElement("div", { "aria-hidden": true, className: "flex-1" })
  ) : /* @__PURE__ */ createElement("div", { className: "flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center" }, /* @__PURE__ */ createElement(Bot, { className: "size-8 text-muted-foreground/60" }), /* @__PURE__ */ createElement("p", { className: "max-w-sm text-[12px] text-muted-foreground" }, bots.length > 0 ? t("bots.emptyTitle") : t("bots.emptyNoBots")), /* @__PURE__ */ createElement(
    Link,
    {
      href: "/edit?new=1",
      onClick: (e) => {
        e.preventDefault();
        openAgentEditor({ isNew: true });
      },
      className: "flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-[11px] transition-colors hover:bg-muted/40"
    },
    /* @__PURE__ */ createElement(Plus, { className: "size-3.5" }),
    t("bots.newBot")
  ))));
}
export {
  BotsPage
};
