/** `@timon/system`: the names it opens, and how a package's styles stay in their place. */
import assert from 'node:assert/strict';
import { join } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PLATFORM_MODULES } from './modules';
import { platformModuleExports } from './platform-modules';
import * as system from './system-kit';

const NAMES = [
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
];

test('the module serves exactly the names of the kit, and no other', () => {
  assert.deepEqual(Object.keys(system).filter((name) => name !== 'default').sort(), NAMES);
  assert.deepEqual(platformModuleExports('system.js'), NAMES);
  assert.equal(PLATFORM_MODULES['@timon/system'], '/api/ui/plugin-modules/system.js');
});

test('a package is painted inside its scope, in a wrapper without a box, its props untouched', () => {
  const Scoped = system.scopedToPackage('acme', ({ name }: { name: string }) => React.createElement('b', null, name));
  assert.equal(renderToStaticMarkup(React.createElement(Scoped, { name: 'x' })), '<div data-timon-plugin="acme" data-timon-in-acme="" style="display:contents"><b>x</b></div>');
});

test('what a package paints in the body carries its scope, and an app component outside a package none', async () => {
  const { usePackageScope } = await import('./package-scope');
  const Panel = () => React.createElement('i', usePackageScope());
  assert.equal(renderToStaticMarkup(React.createElement(Panel)), '<i></i>');
  assert.match(renderToStaticMarkup(React.createElement(system.scopedToPackage('acme', Panel))), /<i data-timon-plugin="acme" data-timon-in-acme=""><\/i>/);
  const { packageStyles } = await import(pathToFileURL(join(process.cwd(), '..', 'scripts', 'build-package.mjs')).href) as { packageStyles: (dir: string, id: string) => Promise<string> };
  const css = await packageStyles(join(process.cwd(), '..', 'plugins', 'dreams'), 'dreams');
  assert.match(css, /^:where\(\[data-timon-in-dreams\]\) \.flex,\s*:where\(\[data-timon-in-dreams\]\)\.flex \{/m);
  // `:where(scope, scope *)` makes every element of the page walk its ancestors for each rule: 270 ms a keystroke.
  assert.doesNotMatch(css, /\] \*\)/);
  assert.doesNotMatch(css, /data-timon-plugin/);
});

test('its styles come before the app\'s, and leave with it', async (t) => {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<head><link rel="stylesheet" href="app.css"></head>');
  const before = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', { configurable: true, value: dom.window.document });
  t.after(() => { if (before) Object.defineProperty(globalThis, 'document', before); else Reflect.deleteProperty(globalThis, 'document'); });
  const dispose = system.installPackageStyles('acme', '.a{}');
  assert.equal(dom.window.document.head.firstElementChild?.textContent, '.a{}');
  dispose();
  assert.ok(!dom.window.document.head.querySelector('style'));
});

test('a product page keeps its path, its name and its menu entry, behind the checks of a module', async (t) => {
  const { fetchCapabilities, resetCapabilitiesCacheForTests } = await import('@/lib/capabilities');
  const { navLabelOf } = await import('@/lib/nav-labels');
  const { clientContext } = await import('./loader');
  const { declareSlot, resetSlotsForTests, slotEntry, slotEntries } = await import('./slots');
  resetSlotsForTests();
  resetCapabilitiesCacheForTests();
  for (const [name, kind] of [['page', 'keyed'], ['nav.item', 'list'], ['cockpit.widget', 'list']] as const) declareSlot(name, kind);
  const before = globalThis.fetch;
  t.after(() => { globalThis.fetch = before; resetSlotsForTests(); resetCapabilitiesCacheForTests(); });
  const grant = async (hidden: string[], surfaces: object) => {
    globalThis.fetch = async () => Response.json({ modules: [], ui: { hidden, home: '/' }, surfaces });
    await fetchCapabilities(true);
  };
  const nothing = { pages: [], widgets: [], nav: [], plugins: [], themes: [], layouts: [] };
  const shown = () => ({ page: slotEntry('page', '/brain') !== null, nav: slotEntries('nav.item').map((e) => e.key), card: slotEntries('cockpit.widget').length });
  const Empty = () => null;
  const mount = () => {
    const ctx = clientContext('vault', ['page', 'nav.item', 'cockpit.widget'], undefined, [], false, true);
    system.registerProductPage(ctx, { route: '/brain', Component: Empty, nav: { label: () => 'Brain', icon: Empty as never, order: 20, zone: 'nav.brain' } });
    system.registerCockpitCard(ctx, { key: 'vault-graph', zone: 'cockpit.vault-graph', widget: {}, Component: Empty });
    return ctx;
  };

  await grant([], { all: true });
  const ctx = mount();
  assert.deepEqual(shown(), { page: true, nav: ['/brain'], card: 1 });
  assert.equal(slotEntries('nav.item')[0]?.order, 20);
  assert.equal(navLabelOf('/brain/notes'), 'Brain');
  await grant(['nav.brain'], { all: true });
  assert.deepEqual(shown(), { page: true, nav: [], card: 1 }, 'a hidden entry leaves the page its address');
  await grant([], { ...nothing, widgets: ['vault'], plugins: ['@timon/vault', 'vault'] });
  assert.deepEqual(shown(), { page: true, nav: [], card: 1 }, 'the card brings no menu entry: the page gate refuses that address');
  await grant([], { ...nothing, plugins: ['somebody-else'] });
  assert.deepEqual(shown(), { page: false, nav: [], card: 0 }, 'a role without the package');
  await grant([], { ...nothing, pages: ['/brain'] });
  assert.deepEqual(shown(), { page: true, nav: ['/brain'], card: 0 });
  ctx.dispose();
  assert.deepEqual(shown(), { page: false, nav: [], card: 0 });
  assert.equal(navLabelOf('/brain'), null);

  await grant(['nav.brain', 'cockpit.vault-graph'], { all: true });
  const late = mount();
  assert.deepEqual(shown(), { page: true, nav: [], card: 0 }, 'capabilities already known hide it from the start');
  late.dispose();
});
