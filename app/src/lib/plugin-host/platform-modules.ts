/**
 * The platform modules a plugin bundle may import (`react`, `@timon/ui`, …).
 *
 * They live here rather than inside the route that serves them so that the
 * surface can be READ by a test: `@timon/ui` is part of the SDK contract
 * (§10.15), and an export removed from it breaks every installed plugin that
 * imports it. The route is a thin transport over this table.
 *
 * Each source is an ES module that re-exports from the single React and the
 * single component tree the app owns — a plugin never bundles its own.
 */
/** The runtime names of `system-kit.ts`, held to it by `system-kit.test.ts`. */
const SYSTEM_NAMES = [
  'AGENTS_CHANGED_EVENT', 'AGENTS_STRUCTURE_CHANGED_EVENT', 'ALL_FILTER', 'ATTENTION_TEXT', 'AccountLinkDialog', 'ActiveAgentAvatar',
  'AgentAvatar', 'AgentConversation', 'AgentFiles', 'AgentMenuActions', 'AgentMenuSlot', 'AgentPointerMenu', 'AttachmentsField',
  'BROKEN_TEXT', 'BROWSER_DRAWER_SLOT', 'BROWSER_PANEL_NAVIGATE', 'BackToLocalButton', 'Badge', 'BoardLink', 'BrowserChromeProvider',
  'BrowserDrawerSlot', 'BrowserProfileSelect', 'BrowserSurfaceSlot', 'BrowserToolbarSlot', 'CHAT_ISLAND_TYPE', 'CONFLICT_DIALOG_SLOT',
  'CallOpenError', 'CallSphere', 'ChatLink', 'ChipToggles', 'ClampedText', 'ConnectorCards', 'ConversationView', 'CopyNotificationButton', 'CrewStack',
  'DEFAULT_EXCLUDED_APPS', 'DEFAULT_KANBAN_FILTERS', 'DialogPanel', 'Dropdown', 'DropdownMenuGroup', 'DropdownMenuRadioGroup',
  'DropdownMenuRadioItem', 'DuplicateAgentDialog', 'EMPTY_PROJECTS_ACTIVITY', 'EndedMainAgentWelcome', 'ExcludedAppsDialog', 'FaceAgent',
  'FileContextMenu', 'FramedFace', 'GITHUB_STEP_KINDS', 'GestureLink', 'HOST_ROUTE', 'HOST_SOURCE', 'HumanStepForm', 'HumanStepSection',
  'INSPECTOR_FIELD', 'ISLAND_ICON_BROWSER', 'ISLAND_ICON_TERMINAL', 'InspectorSelect', 'JOB_DIALOG_SLOT', 'JobDialogContext',
  'KANBAN_CARD_SLOT', 'KanbanCardProvider', 'LANDING_CHOICES', 'LANDING_FILTER_KEYS', 'LOCAL_MACHINE_ID', 'Link', 'LogoField',
  'MACHINE_NAME_MAX', 'MACHINE_URL_MAX', 'MENU_DIMMED', 'MENU_FOLLOWS', 'MainAgentWelcome', 'MarkMergedSection', 'MissionSpansTimeline',
  'ModelPickerPopover', 'NotificationIconBadge', 'NotificationKindBadge', 'PIPELINE_EDITOR_SLOT', 'PLUGIN_DRAWER_PREFIX',
  'PRIVACY_DOCS_URL', 'PRODUCT_NAME', 'PROGRESS_CLASS', 'PROJECT_SETTINGS_SLOT', 'PUBLISH_DIALOG_SLOT', 'PULL_REQUEST_DIALOG_SLOT',
  'PipelineEditorProvider', 'PluginBoundary', 'PluginPermissionDialog', 'PluginPermissionNotificationAction', 'PoleDialog',
  'ProductTaskForm', 'ProjectDisc', 'ProjectEditDialog', 'ProjectSignalReporters', 'ProjectSignalSlot', 'PublishDialogContext',
  'PullRequestDialogContext', 'REPOSITORY_KIND', 'RenameAgentDialog', 'RoleBadge', 'RunStatusBadge', 'STATE_VISUALS',
  'STEP_KIND_BEHAVIOURS', 'STEP_REPOSITORY', 'SegControl', 'SegmentedChoice', 'Sheet', 'SheetContent', 'SheetHeader', 'SheetTitle',
  'SlotRegion', 'SlotSingle', 'StackProjectPicker', 'StatusLabel', 'TASK_FORM_SLOT', 'TERMINAL_SHOWN_EVENT', 'TODO_BADGE_SLOT',
  'TODO_FORM_SLOT', 'TODO_LANDING_SLOT', 'TODO_PROGRESSES', 'TODO_SURFACE_LIMIT', 'TODO_URGENCIES', 'Tabs', 'TabsContent', 'TabsList',
  'TabsTrigger', 'TaskFormModal', 'Textarea', 'Tip', 'TodoBadgeSlot', 'TodoDetailSlot', 'TodoFormModal', 'TodoItemProvider', 'TonePill',
  'TraceTimeline', 'URGENCY_CLASS', 'URGENCY_FILTER_KEYS', 'UiDocumentNote', 'UrgentPill', 'VIEW_SEARCH_KEYSHORTCUTS', 'WIDGET_SELECT',
  'WidgetButton', 'WorkspaceMenuSlot', 'accentVars', 'actingUser', 'activateIslandTab', 'activeMachineId', 'agentFace', 'agentIdentity',
  'agentLabel', 'agentOptions', 'agentsInMission', 'annotationElementLabel', 'annotationPageLabel', 'announceBrowserAnnotationsPosted',
  'apiErrorMessage', 'apiErrorMessageOrNull', 'apiLevelVerdict', 'approvalPill', 'autoColor', 'backendShortName', 'beginCallQuiet', 'blocCrew',
  'blockedForLine', 'boardTaskQuery', 'cachedUiZoom', 'callEngines', 'callHost', 'canEditTaskModel', 'canMarkMerged', 'cardPrimary', 'changeQuestionForm', 'chatHref', 'chatMissionHref',
  'checkoutBranch', 'chooseAccount', 'chooseEngine', 'chosenAccount', 'chosenEngine', 'cleanMachineName', 'closeQuestionForm', 'commandsProblem', 'computerAppMode', 'connectorCategories', 'consentRequest', 'copyToClipboard', 'countByUrgency',
  'createProjectStatusStore', 'crewFaces', 'currentAccount', 'cwdValue', 'daemonMessageText', 'dateTimeFormat', 'defaultLookFor',
  'deleteWorkspaceAfterConfirm', 'desktopBridge', 'detectTerminalPlatform', 'dispatchWaitLine', 'dropConfirmText', 'dropDoneText',
  'effectiveProgress', 'faceFrame', 'fetchTelemetryPreference', 'fetchTerminalStatus', 'filterBoardTasks', 'filterByLanding',
  'filterByUrgency', 'filterTodoItems', 'findAgent', 'findProject', 'fleetErrorKind', 'foldText', 'forgeMarkdownHtml', 'formatDuration',
  'formatRunningFor', 'formatScheduled', 'formatTokens', 'gitRepoId', 'handOffIdea', 'hangUpCall', 'hasKey', 'humanAge', 'installPackageStyles',
  'interruptionLabel', 'invalidateGit', 'isAsleep', 'isCockpitAuthor', 'isDaemonRunKind', 'isExternalHref', 'isFiltered', 'isGithubStepKind',
  'isGlobalAgent', 'isHttpUrl', 'isIconUrl', 'isModuleExplicitlyOn', 'isModuleOn', 'isPluginProofId', 'isPluginStepKind',
  'isValidAgentName', 'islandTabOf', 'landingChoice', 'landingOf', 'landingView', 'lastSeenLabel', 'listHumanSteps',
  'listKanbanPipelines', 'listMachines', 'loadLayout', 'machineLocalStorage', 'machineScopedStorage', 'machineSessionStorage',
  'mainAgentChatMode', 'mainAgentOf', 'mdToSafeHtml', 'missionActivity', 'nativeBrowserRequest', 'navLabelOf', 'newIslandId', 'newestBrowserAnnotation',
  'normalizeAgentName', 'normalizeAllowedApps', 'normalizeExcludedApps', 'normalizeMachineUrl', 'notificationHref', 'numberFormat',
  'onAccountAnnounced', 'onAccountChange', 'onAddRequest', 'onConnectorsChanged', 'onQuestionForm', 'onTerminalOpen', 'openAgentEditor', 'openChat',
  'openIslandTab', 'openProposedPage', 'openQuestionForm', 'openSettingsFromAnywhere', 'openTerminalWindow', 'openTextFile', 'pairMachine', 'parseDeps', 'parseJsonList', 'pastedFiles', 'pendingFor',
  'pendingPermissionLine', 'pickLabel', 'pickableServers', 'pipelineOptionName', 'pipelineRefusal', 'plainPreview', 'planPipelineOptions',
  'postProjectAction', 'priorityTone', 'probeMachine', 'projectDefaultRefusalText', 'projectLastActivity', 'projectOptions',
  'pseudoIdentity', 'putTelemetryPreference', 'questionForm', 'readAnnotationAttachment', 'readKanbanFilters', 'readProject', 'readUiZoom', 'refreshGit',
  'refreshGoogleAccountNames', 'refusalText', 'registerAgentsView', 'registerCallControl', 'registerCockpitCard', 'registerDefaultOccupant',
  'registerProductPage', 'registerProposalKind', 'reltime', 'remoteAccountLabel', 'removeMachine', 'renameMachine', 'renderSlotEntries',
  'replaceBrowserRecording', 'reportNoUnread', 'reportUsage', 'repositoryOfKind', 'requestAddMachine', 'requestNavigation',
  'resolveHierarchy', 'resolveRole', 'responseErrorMessage', 'responseErrorText', 'runByTitle', 'safeJson', 'saveLayout', 'saveTaskModel',
  'savedLanding', 'scopeFromKey', 'scopeKey', 'scopedToPackage', 'setGitRemote', 'setIslandTabParams', 'setProjectPole', 'settingsPath',
  'settleQuestionForm', 'sharedGet', 'shortModelName', 'showLandingFilter', 'showsMascot', 'slotEntry', 'sseOn', 'startSecondaryPoll', 'statusTotal',
  'subscribeCallConsent', 'subscribeCallEngines', 'subscribeMissionsPermissionChanges', 'subscribeUiZoom', 'switchToLocal', 'switchToMachine', 'systemNotificationText', 'takeAddRequest',
  'takePendingBrowserUrl', 'taskModelMark', 'taskModelPick', 'taskProject', 'taskRunAgent', 'taskRunView', 'telemetryStatusText',
  'thinkingBarFor', 'thinkingValues', 'toast', 'toggleUrgency', 'unblocksCount', 'updateBrowserAnnotationState', 'usageSurface',
  'useAccess', 'useActiveAgents', 'useAgentIdentities', 'useAgentLabels', 'useAgents', 'useAgentsContentClass', 'useAttachmentItems',
  'useBoardOn', 'useBuiltInBrowser', 'useCan', 'useCapabilities', 'useChatConversation', 'useChatMcp', 'useChatProject', 'useChatRail',
  'useChatSkills', 'useColorScheme', 'useEndedWelcome', 'useGit', 'useHoldNavExpanded', 'useInIsland', 'useIslandBus', 'useIslandGesture',
  'useIslandUnderPopup', 'useMe', 'useNativeViewsCovered', 'useNavChrome', 'usePageAddress', 'usePathname', 'usePendingCommandRequests',
  'useProjectMeta', 'useProjects', 'useProjectsActivity', 'useProviderAccess', 'useReportedProblems', 'useReportedProblemsOf',
  'useRouter', 'useSearchParams', 'useSeededIslands', 'useSettingsNavigation', 'useSlotEntries', 'useSlotEntry', 'useStackProject',
  'useStoredLayout', 'useViewSearchShortcut', 'useWorkspaceLayout', 'useZoneVisible', 'visibleUrgencyKeys', 'waitingOnCount',
  'whileModuleOff', 'whileModuleOption', 'whilePageAllowed', 'whileZoneVisible', 'widgetButtonClass', 'widgetPicto', 'widgetSegmentClass',
  'withProject', 'withTaskModel', 'workspaceRowHandover', 'writeKanbanFilters',
] as const;

export const PLATFORM_MODULE_SOURCES: Record<string, string> = {
  // `react`: the app's React 19. The names after `useSyncExternalStore` open
  // client API 20 — a host 19 does not export them, so a plugin importing one
  // declares 20. `react/jsx-runtime` is deliberately not served.
  'react.js': 'const r=globalThis.__TIMON_PLATFORM__.react;export default r;export const createElement=r.createElement,cloneElement=r.cloneElement,createContext=r.createContext,Fragment=r.Fragment,Component=r.Component,PureComponent=r.PureComponent,memo=r.memo,lazy=r.lazy,Suspense=r.Suspense,useCallback=r.useCallback,useContext=r.useContext,useEffect=r.useEffect,useId=r.useId,useLayoutEffect=r.useLayoutEffect,useMemo=r.useMemo,useReducer=r.useReducer,useRef=r.useRef,useState=r.useState,useSyncExternalStore=r.useSyncExternalStore,'
    + 'use=r.use,useActionState=r.useActionState,useOptimistic=r.useOptimistic,useTransition=r.useTransition,useDeferredValue=r.useDeferredValue,startTransition=r.startTransition,'
    + 'forwardRef=r.forwardRef,useImperativeHandle=r.useImperativeHandle,Children=r.Children,isValidElement=r.isValidElement;',
  'react-dom.js': 'const r=globalThis.__TIMON_PLATFORM__.reactDom;export default r;export const createPortal=r.createPortal,flushSync=r.flushSync;',
  // `@timon/ui`: the two composition slots, then the component kit
  // (`ui-kit.ts`). A name removed from here breaks every plugin that imports
  // it — the surface snapshot (§10.15) refuses it.
  'ui.js': 'const p=globalThis.__TIMON_PLATFORM__,u=p.ui;'
    + 'export const Slot=p.Slot,SlotKeyed=p.SlotKeyed,'
    + 'Tile=u.Tile,BrandMark=u.BrandMark,Button=u.Button,Input=u.Input,Label=u.Label,Separator=u.Separator,Switch=u.Switch,'
    + 'DropdownMenu=u.DropdownMenu,DropdownMenuTrigger=u.DropdownMenuTrigger,DropdownMenuContent=u.DropdownMenuContent,'
    + 'DropdownMenuItem=u.DropdownMenuItem,DropdownMenuCheckboxItem=u.DropdownMenuCheckboxItem,'
    + 'DropdownMenuLabel=u.DropdownMenuLabel,DropdownMenuSeparator=u.DropdownMenuSeparator,'
    + 'Tooltip=u.Tooltip,TooltipTrigger=u.TooltipTrigger,TooltipContent=u.TooltipContent,TooltipProvider=u.TooltipProvider,'
    + 'AnchoredPopover=u.AnchoredPopover,'
    + 'Dialog=u.Dialog,DialogPortal=u.DialogPortal,DialogOverlay=u.DialogOverlay,DialogTrigger=u.DialogTrigger,DialogClose=u.DialogClose,DialogContent=u.DialogContent,DialogHeader=u.DialogHeader,DialogFooter=u.DialogFooter,DialogTitle=u.DialogTitle,DialogDescription=u.DialogDescription,Select=u.Select,SelectGroup=u.SelectGroup,SelectValue=u.SelectValue,SelectTrigger=u.SelectTrigger,SelectContent=u.SelectContent,SelectLabel=u.SelectLabel,SelectItem=u.SelectItem,SelectSeparator=u.SelectSeparator,SelectScrollUpButton=u.SelectScrollUpButton,SelectScrollDownButton=u.SelectScrollDownButton,HUD_SURFACE=u.HUD_SURFACE,'
    + 'cn=u.cn,t=u.t,getLocale=u.getLocale,createTranslator=u.createTranslator,useTodoItem=u.useTodoItem,useTodoDetail=u.useTodoDetail,useMissionItem=u.useMissionItem,useAgentMenuItem=u.useAgentMenuItem,useConnectionForm=u.useConnectionForm,'
    + 'useIslandContent=u.useIslandContent,startIslandDrag=u.startIslandDrag,openInIsland=u.openInIsland,'
    + 'useUiDocument=u.useUiDocument,UiDocumentFrame=u.UiDocumentFrame,uiDocumentUrl=u.uiDocumentUrl,'
    + 'useSecretRequest=u.useSecretRequest,useFenceGrant=u.useFenceGrant,useUpdateStatus=u.useUpdateStatus,'
    + 'usePromptHistory=u.usePromptHistory,canRecallPrompt=u.canRecallPrompt,isTextareaWrapped=u.isTextareaWrapped,'
    + 'useChatMessage=u.useChatMessage,useChatMission=u.useChatMission,useComposerReply=u.useComposerReply,MessageActionButton=u.MessageActionButton,'
    + 'useBrowserChrome=u.useBrowserChrome,useBrowserRecording=u.useBrowserRecording,useBrowserSurface=u.useBrowserSurface,useBrowserAnnotations=u.useBrowserAnnotations,'
    + 'useCallBubble=u.useCallBubble,useCallSphere=u.useCallSphere,callInProgress=u.callInProgress,onCallStart=u.onCallStart,useModelPicker=u.useModelPicker,useBackendCatalog=u.useBackendCatalog,vendorLabel=u.vendorLabel,isPickable=u.isPickable,accountStateHint=u.accountStateHint,'
    + 'byPower=u.byPower,matchesQuery=u.matchesQuery,formatWindow=u.formatWindow,useModelFavorites=u.useModelFavorites,'
    + 'isNewModel=u.isNewModel,backendLimits=u.backendLimits,BackendLimitsBadge=u.BackendLimitsBadge,AccountStateBadge=u.AccountStateBadge,'
    + 'useProviderCliCards=u.useProviderCliCards,NativeViewCover=u.NativeViewCover,useTaskForm=u.useTaskForm,useOpenInNewWindow=u.useOpenInNewWindow,NavLink=u.NavLink,useDirectoryBrowser=u.useDirectoryBrowser,confirmAction=u.confirmAction,useConfirmDialog=u.useConfirmDialog,useGlassScope=u.useGlassScope,'
    + 'formatDate=u.formatDate,formatTime=u.formatTime,formatDateTime=u.formatDateTime,formatNumber=u.formatNumber,formatPercent=u.formatPercent,formatBytes=u.formatBytes,formatRelativeTime=u.formatRelativeTime,formatAgeShort=u.formatAgeShort,formatList=u.formatList,compareText=u.compareText,useAppCard=u.useAppCard,useMcpTab=u.useMcpTab,apiErrorMessage=u.apiErrorMessage,parseApiError=u.parseApiError,'
    + 'BoardCard=u.BoardCard,DetailShell=u.DetailShell,DetailFrame=u.DetailFrame,useKanbanCard=u.useKanbanCard,useTodoForm=u.useTodoForm,useJobDialog=u.useJobDialog,usePublishDialog=u.usePublishDialog,useGitStackProject=u.useGitStackProject,GitStackProjectPicker=u.GitStackProjectPicker,useTodoOpener=u.useTodoOpener,useProjectSettings=u.useProjectSettings,useProjectSignal=u.useProjectSignal,ProjectSignalLine=u.ProjectSignalLine,ProjectSignalAction=u.ProjectSignalAction,useWidgetCount=u.useWidgetCount,useWidgetAttention=u.useWidgetAttention,useWidgetMenu=u.useWidgetMenu,useWidgetInFront=u.useWidgetInFront,usePageToc=u.usePageToc,useAgentMascot=u.useAgentMascot,useEmailCode=u.useEmailCode,useLookStyler=u.useLookStyler,useAgentFolders=u.useAgentFolders,usePullRequestDialog=u.usePullRequestDialog,usePipelineEditor=u.usePipelineEditor,'
    + 'useProviderPage=u.useProviderPage,ProviderSection=u.ProviderSection,ProviderSettingRow=u.ProviderSettingRow,useProviderRow=u.useProviderRow,ProviderRow=u.ProviderRow,'
    + 'useDictationSettingsPage=u.useDictationSettingsPage,useSettingsOpen=u.useSettingsOpen,'
    + 'useNotices=u.useNotices,useNotice=u.useNotice,useUpdateDialog=u.useUpdateDialog,onAccountChange=u.onAccountChange,'
    + 'useAgentsView=u.useAgentsView,useAgentsCanvasStyle=u.useAgentsCanvasStyle,useAgentsActionMenu=u.useAgentsActionMenu,useAgentNodeCard=u.useAgentNodeCard,MenuActionItem=u.MenuActionItem,useAgentsWorkspaceSelector=u.useAgentsWorkspaceSelector,useAgentsWorkspaceMenu=u.useAgentsWorkspaceMenu,'
    + 'useStandaloneApp=u.useStandaloneApp,'
    + 'useMarketplaceCard=u.useMarketplaceCard,useMarketplacePage=u.useMarketplacePage,'
    + 'usePluginTile=u.usePluginTile,usePluginRow=u.usePluginRow,usePluginInstallButton=u.usePluginInstallButton,usePluginEmptyState=u.usePluginEmptyState,usePluginBento=u.usePluginBento,usePluginCover=u.usePluginCover,usePluginTypes=u.usePluginTypes,usePluginPro=u.usePluginPro,'
    + 'useItemTile=u.useItemTile,useItemRow=u.useItemRow,useItemPage=u.useItemPage,'
    + 'useSkillRecipients=u.useSkillRecipients,useSkillHolders=u.useSkillHolders,'
    + 'useConnectorAccess=u.useConnectorAccess,'
    + 'useMessagingConnections=u.useMessagingConnections;',
  'api.js': 'export const api=globalThis.__TIMON_PLATFORM__.api;',
  'theme.js': 'export const theme=globalThis.__TIMON_PLATFORM__.theme;',
  'navigate.js': 'export const navigate=globalThis.__TIMON_PLATFORM__.navigate;',
  // `@timon/system` (`system-kit.ts`): not part of the contract, so never in its snapshot.
  'system.js': `const s=globalThis.__TIMON_PLATFORM__.system;export const ${SYSTEM_NAMES.map((name) => `${name}=s.${name}`).join(',')};`,
};

/** Names a module exports, read from its source — the snapshot test compares
 *  this to `contract-surface.json`, so an export cannot vanish silently. */
export function platformModuleExports(module: string): string[] {
  const source = PLATFORM_MODULE_SOURCES[module];
  if (!source) return [];
  const names = new Set<string>();
  for (const match of source.matchAll(/export const ([\w$]+)=/g)) names.add(match[1]!);
  // `export const a=…,b=…` : the names after the first are not preceded by
  // `export const`, so read the whole declaration list.
  for (const declaration of source.matchAll(/export const ((?:[\w$]+=[^;]+))/g)) {
    for (const part of declaration[1]!.split(',')) {
      const name = part.split('=')[0]!.trim();
      if (/^[\w$]+$/.test(name)) names.add(name);
    }
  }
  if (/export default /.test(source)) names.add('default');
  return [...names].sort();
}
