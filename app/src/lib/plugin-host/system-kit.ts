'use client';

/**
 * `@timon/system`: what the browser half of a package signed by Timon may use
 * beyond `@timon/ui`, the counterpart of the daemon's system API
 * (`orchestrator/src/system-api/`). Not a contract: no snapshot, no promise
 * between versions. A package says which Timon it follows with
 * `requires: { "@timon/<module>": … }`.
 *
 * The daemon refuses a manifest that names it without the right. All browser
 * halves share one page, so this is a rule of admission, not a wall.
 *
 * Every name here is one more thing a package depends on: list, never re-export
 * a whole module. `system-kit.test.ts` pins them.
 */
import { createElement, Suspense, useCallback, type ComponentProps, type ComponentType } from 'react';
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import { useChatRail } from '@/components/chat/chat-rails';
import { NavLink } from '@/components/nav-link';
import type { WidgetProps } from '@/components/widget-host/widget-props';
import {
  isModuleOn, isNavSurfaceAllowed, isPageSurfaceAllowed, isPluginSurfaceAllowed, isWidgetSurfaceAllowed, isZoneVisible, moduleOptions, onCapabilities,
  type Capabilities,
} from '@/lib/capabilities';
import type { AppCardCategory } from '@/components/app-card/app-card-context';
import { CONNECTORS_CHANGED } from '@/components/plugins-area/connectors/catalogue';
import { chatHref, chatIslandContent } from '@/lib/chat-island-params';
import { openInIsland } from '@/lib/island-bus';
import { useAfterConversation } from '@/lib/load-priority';
import { hasKey, t } from '@/lib/i18n';
import { nameNavPage } from '@/lib/nav-labels';
import { unavailableText, type PlanPipelineOption } from '@/lib/series-plan-pipelines';
import { requestNavigation } from '@/lib/navigate-proposals';
import { connectorCategoriesInOrder, connectorDomainKey } from '@/lib/plugin-browse';
import { connectorsCategoryHref } from '@/lib/plugins-routes';
import { useCapabilities } from '@/lib/capabilities';
import { BRAND } from '@/lib/brand';
import { fileViewer } from '@/lib/file-viewer';
import type { FileBody } from '@/components/chat/chat-types';
import type { ClientContext } from './loader';
import { packageScopeProps, PackageScopeContext } from './package-scope';
import { AGENTS_VIEW_SLOT, type AgentsViewOptions, type PageOptions, type WidgetOptions } from './slots';

export * from './system-kit-board';
export { registerProposalKind } from '@/components/chat/packaged-proposal-kinds';
export { default as Link } from 'next/link';
export { usePathname, useRouter } from 'next/navigation';
export { useChatRail } from '@/components/chat/chat-rails';
export { ChatLink } from '@/components/chat/chat-link';
export type { ModelPick } from '@/components/model-picker';
export { SegControl } from '@/components/seg-control';
export { parseJsonList } from '@/components/task-form/task-form-model';
export { useColorScheme } from '@/components/theme-provider';
export { formatDuration, formatTokens, safeJson, type TraceSpan } from '@/components/trace/format';
export { RunStatusBadge } from '@/components/trace/run-status-badge';
export type { TraceGroup } from '@/components/trace/trace-panel';
export { Badge } from '@/components/ui/badge';
export { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
export { Textarea } from '@/components/ui/textarea';
export { useWorkspaceLayout } from '@/components/workspace-layout-provider';
export { useStoredLayout } from '@/hooks/use-stored-layout';
export { pickableServers, type AccountConnectorsState } from '@/lib/account-connectors';
export { useAgentLabels } from '@/lib/agent-label';
export type { BackendCatalog } from '@/lib/backends';
export { isModuleExplicitlyOn, isModuleOn, useCapabilities } from '@/lib/capabilities';
export { chatMissionHref } from '@/lib/chat-island-params';
export { dateTimeFormat } from '@/lib/intl';
export { activeMachineId, machineSessionStorage } from '@/lib/machines/machine-storage';
export { LOCAL_MACHINE_ID } from '@/lib/machines/machine-id';
export { apiLevelVerdict } from '@/lib/machines/api-level';
// Settings → Devices asks for the form of a new machine too.
export { onAddRequest, requestAddMachine, takeAddRequest } from '@/lib/machines/add-request';
export {
  MACHINE_NAME_MAX, MACHINE_URL_MAX, cleanMachineName, fleetErrorKind, listMachines, normalizeMachineUrl, pairMachine, probeMachine, remoteAccountLabel,
  removeMachine, renameMachine, switchToLocal, switchToMachine, type FleetFailure, type FleetMachine, type MachineStatus,
} from '@/lib/machines/fleet';
export { BackToLocalButton } from '@/components/machines/back-to-local';
export {
  DEFAULT_EXCLUDED_APPS, computerAppMode, normalizeAllowedApps, normalizeExcludedApps, type AllowedApp, type ComputerAppMode,
} from '@/lib/computer-use';
export { useHoldNavExpanded, useNavChrome } from '@/components/nav-link';
export { DropdownMenuGroup } from '@/components/ui/dropdown-menu';
export { planPipelineOptions, type PlanPipelineOption } from '@/lib/series-plan-pipelines';
export { sharedGet } from '@/lib/shared-read';
export { taskModelPick } from '@/lib/task-model-pick';
export { thinkingBarFor, thinkingValues } from '@/lib/thinking-bar';
export { workspaceRowHandover } from '@/lib/workspace-route';
export type { AppView } from '@/components/plugins-area/connectors/catalogue';
// The built-in browser: its bar, which other packages graft on, and what the chat and the desktop tell it.
export {
  BROWSER_DRAWER_SLOT, BrowserChromeProvider, BrowserDrawerSlot, BrowserSurfaceSlot, BrowserToolbarSlot, PLUGIN_DRAWER_PREFIX,
  type BrowserChrome, type BrowserSurface, type PluginDrawer,
} from '@/components/browser-chrome';
export {
  nativeBrowserRequest, useBuiltInBrowser,
  type BrowserCommand, type BrowserProfile, type BrowserProfileOwner, type BrowserShot, type NativeBrowserLane, type NativeBrowserStatus,
} from '@/lib/native-browser';
export { announceBrowserAnnotationsPosted, BROWSER_PANEL_NAVIGATE, takePendingBrowserUrl, useChatConversation } from '@/lib/browser-panel-bus';
// A native view painted over the page by the desktop: where it goes, and when it must step aside.
export { desktopBridge } from '@/lib/desktop';
export { useIslandUnderPopup } from '@/lib/island-cover';
export { useIslandGesture } from '@/lib/island-drag';
export { useNativeViewsCovered } from '@/lib/native-view-cover';
export { cachedUiZoom, readUiZoom, subscribeUiZoom } from '@/lib/ui-zoom';
export { SegmentedChoice } from '@/components/settings/row-controls';
export { pickLabel, type ModelPickerFilter } from '@/components/model-picker/picker-model';
export { isValidAgentName, normalizeAgentName } from '@/lib/agent-name-rule';
export { annotationElementLabel, newestBrowserAnnotation, updateBrowserAnnotationState } from '@/lib/browser-annotations';
export { replaceBrowserRecording } from '@/lib/browser-recording';
export { annotationPageLabel } from '@/lib/annotation-card';
export { readAnnotationAttachment } from '@/lib/annotation-attachment';
export { cwdValue } from '@/lib/cwd-value';
export { humanAge, lastSeenLabel, type Agent as ListedAgent, type CwdReport, type Project as ListedProject } from '@/lib/project-records';
export { cardPrimary, commandsProblem, HOST_SOURCE, isAsleep, readProject, type ProjectReading } from '@/lib/project-health';
export { agentsInMission, EMPTY_PROJECTS_ACTIVITY, projectLastActivity, useProjectsActivity } from '@/lib/projects-activity';
export { pendingFor } from '@/lib/command-requests';
export { usePendingCommandRequests } from '@/lib/use-pending-command-requests';
export { useReportedProblems, useReportedProblemsOf, type ProjectProblem } from '@/components/project-signal/problems';
export { ProjectSignalReporters, ProjectSignalSlot } from '@/components/project-signal/project-signal';
export { ATTENTION_TEXT, BROKEN_TEXT, GestureLink, isExternalHref, Tip } from '@/components/project-signal/signal-line';
export { ProjectDisc } from '@/components/project-disc';
export type { PoleRecord } from '@/app/agents/agents-client';
export { useAgentsContentClass } from '@/app/agents/agents-widget-rails';
export { dropConfirmText, dropDoneText } from '@/app/agents/drop-confirm';
export { setProjectPole } from '@/app/agents/hierarchy-actions';
export { useViewSearchShortcut, VIEW_SEARCH_KEYSHORTCUTS } from '@/lib/view-search-shortcut';
export { deleteWorkspaceAfterConfirm } from '@/app/agents/workspace-directory';
export { WorkspaceMenuSlot } from '@/app/agents/workspace-menu';
export { AGENTS_STRUCTURE_CHANGED_EVENT } from '@/lib/agents-actions';
export { defaultLookFor } from '@/components/mascot/agent-look';
export { resolveRole } from '@/lib/roles';
export { createProjectStatusStore, postProjectAction } from '@/lib/project-status-store';
export { renderSlotEntries, SlotRegion, useSlotEntries, useSlotEntry } from './render';
export { useSearchParams } from 'next/navigation';
export { slotEntry } from './slots';
export { MENU_DIMMED, MENU_FOLLOWS } from '@/lib/menu-colours';
export { accentVars } from '@/lib/accent-color';
export { autoColor, isIconUrl } from '@/lib/project-visual';
export { machineLocalStorage } from '@/lib/machines/machine-storage';
export { widgetButtonClass } from '@/components/widget-toolbar';
export { useChatMcp, useChatSkills } from '@/components/chat/chat-rails';
export { toast } from 'sonner';
export { FileContextMenu, type FileMenuItem } from '@/components/chat/file-context-menu';
export { UiDocumentNote } from '@/components/chat/ui-document-block';
export { apiErrorMessage, apiErrorMessageOrNull, responseErrorMessage } from '@/lib/api-error';
export { copyToClipboard } from '@/lib/clipboard';
export { TonePill } from '@/components/provider-page/provider-status-pill';
// The chat names the account behind a Google result: read again after one is connected or removed.
export { refreshGoogleAccountNames } from '@/components/chat/google-content-block';
// The onboarding reads and writes the same choice.
export {
  PRIVACY_DOCS_URL, fetchTelemetryPreference, putTelemetryPreference, telemetryStatusText, type TelemetryPreferenceView,
} from '@/lib/telemetry-preference';
export { reportUsage, usageSurface, type UsageEvent, type UsageSurface } from '@/lib/usage-events';
export { WIDGET_SELECT, WidgetButton } from '@/components/widget-toolbar';
export { useAccess, useProviderAccess } from '@/hooks/use-me';
export { responseErrorText } from '@/lib/permission-refusal';
export type { FileBody } from '@/components/chat/chat-types';
// The page's one state of each repository: the composer's branch reads it too.
export { checkoutBranch } from '@/lib/git-checkout';
export {
  gitRepoId, invalidateGit, refreshGit, setGitRemote, useGit,
  type GitCommit, type GitDashboard, type GitRef, type GitRemote, type GitRemoteChange, type GitRemoteEntry, type GitRemoteTarget, type GitRepo, type GitWorktree,
} from '@/lib/git-store';
export { activateIslandTab, islandTabOf, openIslandTab, setIslandTabParams, useIslandBus, type IslandBusSnapshot } from '@/lib/island-bus';
export { useInIsland } from '@/components/islands/island-content';
export { useSeededIslands } from '@/hooks/use-seeded-islands';
export { ISLAND_ICON_BROWSER, ISLAND_ICON_TERMINAL } from '@/lib/island-tab-icons';
export { HOST_ROUTE, newIslandId, type DropRegion, type IslandContent, type IslandLeaf, type IslandParams, type IslandTab, type IslandTree, type TabId } from '@/lib/island-tree';
export { settingsPath } from '@/lib/settings-path';
export { detectTerminalPlatform, type TerminalKeyEvent, type TerminalPlatform } from '@/lib/terminal-keys';
export {
  TERMINAL_SHOWN_EVENT, fetchTerminalStatus, onTerminalOpen, openTerminalWindow, scopeFromKey, scopeKey,
  type TerminalOpenRequest, type TerminalScope, type TerminalSession, type TerminalStatus, type TerminalUnavailableReason,
} from '@/lib/terminal-web';
// A notification as the Agents page's rail and the notification centre both paint it.
export { CopyNotificationButton } from '@/components/notifications/copy-notification-button';
export { NotificationIconBadge, NotificationKindBadge, UrgentPill } from '@/components/notifications/notification-icon';
export { PluginPermissionNotificationAction } from '@/components/plugin-permissions/notification-action';
export { AccountLinkDialog, type AccountLinkDialogTarget } from '@/components/plugin-permissions/account-link-dialog';
export { PluginPermissionDialog } from '@/components/plugin-permissions/permission-dialog';
export type { PluginPermissionTarget } from '@/lib/plugin-permission-requests';
export { notificationHref } from '@/lib/notification-href';
export { reltime } from '@/lib/notification-age';
export { systemNotificationText, type SystemNotificationPresentation } from '@/lib/system-notifications';
export { plainPreview } from '@/lib/plain-preview';
/** Clears the count on the app's icon: only a page that read zero knows it is stale. */
export { reportNoUnread } from '@/lib/app-badge';
/** The account of the page each time it is named, the first included: for a store that lives outside React. */
export { onAccountChange as onAccountAnnounced } from '@/lib/account-change';
export const PRODUCT_NAME: string = BRAND.displayName;
export { machineScopedStorage } from '@/lib/machines/machine-storage';
export { mdToSafeHtml } from '@/lib/markdown';
export { openSettingsFromAnywhere, useSettingsNavigation } from '@/lib/settings-navigation';
export type { ProjectSignalProblem } from '@/components/project-signal/project-signal';
export type { ProjectSignalLineTone } from '@/components/project-signal/signal-line';
export type { ClientContext } from './loader';
export type { WidgetProps } from '@/components/widget-host/widget-props';
export { sseOn } from '@/lib/sse-stream';
// A voice call: the microphone, the sound and the consent stay with the app, the package holds the conversation.
export { CallSphere } from '@/components/call/call-sphere';
export { callHost, hangUpCall, type CallHost, type CallLease, type CallLeaseEnd } from '@/lib/voice/lease';
export { beginCallQuiet } from '@/lib/voice/quiet';
export { chooseAccount, chooseEngine, chosenAccount, chosenEngine, type AccountChoice } from '@/lib/voice/choice';
export { consentRequest, subscribeCallConsent } from '@/lib/voice/consent';
export { callEngines, subscribeCallEngines } from '@/lib/voice/engines';
export { registerCallControl, type CallControl, type CallControlEvent, type CallControlView, type CallInterlocutor } from '@/lib/voice/control';
export type { CallTurn } from '@/lib/voice/thread';
export type { PlaybackReport } from '@/lib/voice/call-device';
export { CallOpenError } from '@/lib/voice/errors';
// The question form on screen, so that a call can fill the very one the person sees.
export {
  changeQuestionForm, closeQuestionForm, onQuestionForm, openQuestionForm, questionForm, settleQuestionForm, type QuestionForm,
} from '@/lib/question-forms';
export type { EngineRef } from '@/lib/voice/declaration';
export type {
  CallActivity, CallCommands, CallView, VoiceAccount, VoiceEngine, VoiceEngineEvent, VoiceEngineSession, VoiceErrorCode, VoiceStartOptions, VoiceUtterance,
} from '@/lib/voice/contract';

// Loaded on demand: every page of the app loads this kit.
/** A conversation, as the chat page shows it, inside a screen of the package. */
export const ConversationView = dynamic(() => import('@/app/chat/chat-client').then((m) => m.ChatClient), { ssr: false });
/** The applications an agent may never drive on this computer, edited as a list. */
export const ExcludedAppsDialog = dynamic(() => import('@/components/agent-editor/computer-use-all-apps').then((m) => m.ExcludedAppsDialog), { ssr: false });
/** The choice of several values by name: skills, servers. */
export const ChipToggles = dynamic(() => import('@/components/task-form/task-form-parts').then((m) => m.ChipToggles), { ssr: false });
/** The model of one step, and the browser profile it may use. */
export const ModelPickerPopover = dynamic(() => import('@/components/model-picker').then((m) => m.ModelPickerPopover), { ssr: false });
export const BrowserProfileSelect = dynamic(() => import('@/components/browser-profile-select').then((m) => m.BrowserProfileSelect), { ssr: false });
/** What agents did, step by step: spans already read, or those of one mission, read as it goes. */
export const TraceTimeline = dynamic(() => import('@/components/trace/trace-panel').then((m) => m.TraceTimeline), { ssr: false });
export const MissionSpansTimeline = dynamic(() => import('@/components/trace/mission-spans-timeline').then((m) => m.MissionSpansTimeline), { ssr: false });

/** The file tree of an agent's folder, fetched when it first paints. Its files open in the app's viewer. */
export const AgentFiles = dynamic(() => import('@/components/chat/file-browser').then((m) => m.FileBrowser), { ssr: false });

export { AGENTS_CHANGED_EVENT, type AgentRename } from '@/lib/agents-changed';
export { agentFace, findAgent, findProject, useAgents, useProjects, type KnownProject, type PickableAgent, type Visage } from '@/lib/installed-agents';
export { FaceAgent, faceFrame, FramedFace } from '@/components/agent-face';
export { ActiveAgentAvatar, AgentAvatar, agentIdentity, isHttpUrl, showsMascot, useAgentIdentities } from '@/components/agent-avatar';
export { useActiveAgents } from '@/lib/active-agents';
export { STATE_VISUALS, type ActiveState } from '@/lib/agent-state';
export { isGlobalAgent } from '@/lib/global-agents';
export { mainAgentChatMode, useEndedWelcome, type EndedWelcome } from '@/components/onboarding/ended-welcome';
export { agentLabel } from '@/lib/agent-label';
export { resolveHierarchy, type HierarchyWorkspace } from '@/lib/hierarchy';
export { CHAT_ISLAND_TYPE, chatHref } from '@/lib/chat-island-params';
export { mainAgentOf, type MainAgentCandidate } from '@/lib/main-agent';
export { foldText } from '@/lib/multichat-rail';
export { loadLayout, saveLayout } from '@/lib/ui-layout-store';
export { useCan } from '@/hooks/use-me';
export { openAgentEditor } from '@/components/agent-editor/agent-editor-modal';
export { AgentMenuActions, AgentPointerMenu } from '@/components/agent-editor/agent-menu';
export { AgentMenuSlot } from '@/components/agent-editor/agent-menu-slot';

// The app's own dialogs and fields, fetched when one opens.
export const DuplicateAgentDialog = dynamic(() => import('@/components/duplicate-agent-dialog').then((m) => m.DuplicateAgentDialog), { ssr: false });
export const RenameAgentDialog = dynamic(() => import('@/components/agent-editor/rename-agent-dialog').then((m) => m.RenameAgentDialog), { ssr: false });
export const ProjectEditDialog = dynamic(() => import('@/components/project-edit-dialog').then((m) => m.ProjectEditDialog), { ssr: false });
export const PoleDialog = dynamic(() => import('@/app/agents/pole-dialog').then((m) => m.PoleDialog), { ssr: false });
export const LogoField = dynamic(() => import('@/components/logo-field').then((m) => m.LogoField), { ssr: false });

const ChatClient = dynamic<{ forcedAgent: string; compact: boolean; chromeComplet: boolean }>(() => import('@/app/chat/chat-client').then((m) => m.ChatClient), { ssr: false });
/** The whole chat of one agent, as `/chat` shows it, for a card. A `key` on the agent keeps one's state out of the next. */
export function AgentConversation({ agent }: { agent: string }) {
  return createElement(Suspense, { fallback: null }, createElement(ChatClient, { forcedAgent: agent, compact: true, chromeComplet: true }));
}

// The welcome of the main agent, a step of the onboarding a page may host (`mainAgentChatMode` says when).
export const MainAgentWelcome = dynamic(() => import('@/components/onboarding/main-agent-welcome').then((m) => m.MainAgentWelcome), { ssr: false });
export const EndedMainAgentWelcome = dynamic(() => import('@/components/onboarding/main-agent-welcome').then((m) => m.EndedMainAgentWelcome), { ssr: false });

/**
 * Lays down the styles `scripts/build-package.mjs` compiled for a package.
 *
 * First in `<head>`: at equal weight the app's own sheet wins, so a component
 * of `@timon/ui` painted inside the package keeps its look.
 */
export function installPackageStyles(pluginId: string, css: string): () => void {
  const style = document.createElement('style');
  style.setAttribute('data-timon-plugin-styles', pluginId);
  style.textContent = css;
  document.head.prepend(style);
  return () => { style.remove(); };
}

/** The component inside the scope its styles are written for, the panels it opens in the body included. The wrapper has no box of its own. */
export function scopedToPackage<P extends object = Record<string, never>>(pluginId: string, Component: ComponentType<P>): ComponentType<P> {
  function Scoped(props: P) {
    return createElement(PackageScopeContext.Provider, { value: pluginId },
      createElement('div', { ...packageScopeProps(pluginId), style: { display: 'contents' } }, createElement(Component, props)));
  }
  return Scoped;
}

/**
 * The chat a rail card is mounted in; `null` outside a chat, and until the
 * conversation is shown: a card reads its route after the messages, never
 * before them. `slug` is the project, `null` for an agent without one.
 */
export function useChatProject(): { agentId: string; slug: string | null } | null {
  const chat = useChatRail();
  const later = useAfterConversation();
  return chat && later ? { agentId: chat.agentId, slug: chat.slug } : null;
}

/** Opens a text file already read, where the Files card opens them. */
export function openTextFile(agentId: string, file: FileBody): void {
  fileViewer.openText(agentId, file);
}

/** Whether the installation shows a zone, for a piece of a card that follows another one's. */
export function useZoneVisible(zone: string): boolean {
  return isZoneVisible(useCapabilities(), zone);
}

/** A conversation in the chat: a floating island where the workspace can host one, the chat page otherwise. */
export function openChat(agent: string, missionId: string): void {
  if (!openInIsland(chatIslandContent(agent, missionId), { edge: 'float', pinned: true })) requestNavigation(chatHref(agent, missionId));
}

/** Official connectors as cards of the Connectors space. Loaded on demand: every page of the app loads this kit. */
export const ConnectorCards = dynamic(() => import('@/components/plugins-area/connectors/connector-cards').then((m) => m.ConnectorCards), { ssr: false });

/** The categories of the official connectors, named and ordered as the Connectors space's column does, each with its own view. */
export function connectorCategories(): { id: AppCardCategory; label: string; href: string }[] {
  return connectorCategoriesInOrder().map((id) => ({ id, label: t(connectorDomainKey(id)), href: connectorsCategoryHref(id) }));
}

/** Runs when a server is added, changed or removed, and while a consent runs elsewhere. Returns the way out. */
export function onConnectorsChanged(handler: () => void): () => void {
  window.addEventListener(CONNECTORS_CHANGED, handler);
  return () => window.removeEventListener(CONNECTORS_CHANGED, handler);
}

/** Keeps a surface up while the capabilities allow it. Shown until they are known, as everywhere in the app. */
function whileAllowed(allowed: (caps: Capabilities | null) => boolean, show: () => () => void): () => void {
  let hide: (() => void) | null = null;
  const leave = onCapabilities((caps) => {
    if (!allowed(caps)) { hide?.(); hide = null; } else if (!hide) hide = show();
  });
  return () => { leave(); hide?.(); hide = null; };
}

/**
 * Keeps a surface up while the installation shows its zone (`ui.hidden` in the
 * configuration), and takes it down when a new read hides it.
 */
export function whileZoneVisible(zone: string, show: () => () => void): () => void {
  return whileAllowed((caps) => isZoneVisible(caps, zone), show);
}

/** A pipeline's name: a built-in's in the person's language, a person's own as they wrote it. */
export function pipelineOptionName(option: Pick<PlanPipelineOption, 'id' | 'name' | 'builtin'>): string {
  const key = `kanbanPipelines.builtinName.${option.id}`;
  return option.builtin && hasKey(key) ? t(key) : option.name;
}

/** Why a pipeline cannot run in the project it was judged for; `null` when it can. */
export function pipelineRefusal(option: PlanPipelineOption): string | null {
  if (!option.unavailable) return null;
  const { key, vars } = unavailableText(option.unavailable);
  return t(key, vars);
}

/** Fills a slot of one occupant by default: any plugin that takes the slot is painted instead, whichever came first. */
export function registerDefaultOccupant(
  ctx: ClientContext, slot: string, Component: ComponentType, own: Pick<Parameters<ClientContext['slots']['register']>[0], 'bubble'> = {},
): void {
  // `fallback` is the product's word, absent from the options a plugin is offered.
  const options: Parameters<ClientContext['slots']['register']>[0] & { fallback: true } = { ...own, slot, fallback: true };
  ctx.slots.register(options, Component);
}

/** What a page reads from its address, and how it moves: `push` leaves a step to come back to. */
export function usePageAddress(): { params: URLSearchParams; go: (href: string, push?: boolean) => void } {
  const router = useRouter();
  const params = useSearchParams();
  const go = useCallback((href: string, push = true) => {
    if (push) router.push(href, { scroll: false }); else router.replace(href, { scroll: false });
  }, [router]);
  return { params, go };
}

/**
 * Keeps surfaces up while the configuration turns on `option` of the package,
 * read under the id it had as a module. Held back until that is known.
 */
export function whileModuleOption(ctx: ClientContext, module: string, option: string, surfaces: (held: ClientContext) => void): void {
  holdWhile(ctx, (caps) => moduleOptions(caps, module)[option] === true, surfaces);
}

/**
 * Keeps surfaces up while another module is off or gone, for a package that
 * stands in for its page. Held back until that is known: both would claim the
 * same address.
 */
export function whileModuleOff(ctx: ClientContext, module: string, surfaces: (held: ClientContext) => void): void {
  holdWhile(ctx, (caps) => caps !== null && !isModuleOn(caps, module), surfaces);
}

/** `surfaces` through a context whose effects leave as soon as the capabilities no longer allow them. */
function holdWhile(ctx: ClientContext, allowed: (caps: Capabilities | null) => boolean, surfaces: (held: ClientContext) => void): void {
  ctx.effect(() => whileAllowed(allowed, () => {
    const leaves: Array<() => void> = [];
    surfaces({ ...ctx, effect: (setup) => { const leave = setup(); if (leave) leaves.push(leave); } });
    return () => { for (const leave of leaves.splice(0).reverse()) leave(); };
  }));
}

/** Keeps a surface up while the person's roles open a page of the app: for a view painted inside that page. */
export function whilePageAllowed(route: string, show: () => () => void): () => void {
  return whileAllowed((caps) => isPageSurfaceAllowed(caps, route), show);
}

/** A page of the product and its entry in the side menu. */
export type ProductPage = {
  /** Its path. The order, the pins and the hidden entries of a person's menu refer to it. */
  route: string;
  Component: ComponentType;
  /** The addresses it had before: a grant written for one still opens it, and its entry is lit there too. */
  formerRoutes?: string[];
  /** How the island workspace paints it. */
  options?: PageOptions;
  /** Absent: a page reached from elsewhere, without an entry. */
  nav?: {
    label: () => string; icon: ComponentProps<typeof NavLink>['icon']; order: number; zone: string;
    /** Routes below this one with an entry of their own: this entry stays unlit there. */
    exceptRoutes?: readonly string[];
  };
};

/**
 * Registers a page that used to be a module's, under the path it had, with the
 * checks a module's page and menu entry go through (`plugins-client/page.tsx`,
 * `plugins-client/nav.tsx`).
 */
export function registerProductPage(ctx: ClientContext, page: ProductPage): void {
  const { route, Component, options, nav, formerRoutes = [] } = page;
  // `page` is the product's word, absent from the options a plugin is offered.
  const slot: Parameters<ClientContext['slots']['register']>[0] & { page?: PageOptions } = { slot: 'page', key: route, page: options };
  ctx.effect(() => whileAllowed(
    (caps) => [route, ...formerRoutes].some((path) => isPageSurfaceAllowed(caps, path)) || isPluginSurfaceAllowed(caps, ctx.id),
    () => ctx.slots.register(slot, Component),
  ));
  if (!nav) return;
  const { label, icon, order, zone, exceptRoutes } = nav;
  ctx.effect(() => nameNavPage(route, label));
  const Entry = () => createElement(NavLink, { href: route, label: label(), icon, activeRoutes: formerRoutes, exceptRoutes });
  ctx.effect(() => whileAllowed(
    (caps) => isZoneVisible(caps, zone) && [route, ...formerRoutes].some((path) => isNavSurfaceAllowed(caps, path, ctx.id)),
    () => ctx.slots.register({ slot: 'nav.item', key: route, order }, Entry),
  ));
}

/** A view of the Agents page that used to be a page of its own. */
export type AgentsPageView = {
  /** Names it in the address, `/agents?view=<key>`. */
  key: string;
  view: AgentsViewOptions;
  Component: ComponentType;
  former: { route: string; label: () => string; icon: ComponentProps<typeof NavLink>['icon']; order: number };
};

/**
 * Registers a view of the Agents page that was a module's. It opens with that
 * page, and to a role granted the view alone, by its address or by the page it
 * was: such a role has no Agents entry in its menu, so it keeps the former
 * page's, which leads to the view. Never both entries at once.
 */
export function registerAgentsView(ctx: ClientContext, { key, view, Component, former }: AgentsPageView): void {
  const alone = (caps: Capabilities | null) => [former.route, `/agents?view=${key}`].some((page) => isPageSurfaceAllowed(caps, page));
  ctx.effect(() => whileAllowed(
    (caps) => isPageSurfaceAllowed(caps, '/agents') || alone(caps),
    () => ctx.slots.register({ slot: AGENTS_VIEW_SLOT, key, view }, Component),
  ));
  const Entry = () => createElement(NavLink, { href: former.route, label: former.label(), icon: former.icon, activeRoutes: ['/agents'] });
  ctx.effect(() => whileAllowed(
    (caps) => alone(caps) && !isNavSurfaceAllowed(caps, '/agents', '@timon/agents') && isNavSurfaceAllowed(caps, former.route, ctx.id),
    () => {
      const leave = [nameNavPage(former.route, former.label), ctx.slots.register({ slot: 'nav.item', key: former.route, order: former.order }, Entry)];
      return () => { for (const stop of leave) stop(); };
    },
  ));
}

/** Registers a cockpit card that used to be a module's: hidden with its zone, when it has one, and from the roles without it. */
export function registerCockpitCard(ctx: ClientContext, card: { key: string; zone?: string; widget: WidgetOptions; Component: ComponentType<WidgetProps> }): void {
  ctx.effect(() => whileAllowed(
    (caps) => (!card.zone || isZoneVisible(caps, card.zone)) && isWidgetSurfaceAllowed(caps, ctx.id, card.key),
    // A card with `frame: 'none'` receives `WidgetProps`; the slot types components without props.
    () => ctx.slots.register({ slot: 'cockpit.widget', key: card.key, widget: card.widget }, card.Component as ComponentType),
  ));
}
