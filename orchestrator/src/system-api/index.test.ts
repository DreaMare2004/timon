/** The system API: which names it opens, and who is refused. */
import '../test-home.js';
import '../../tests/helpers/paid-license.js';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import { test, type TestContext } from 'node:test';
import { Context } from '@deepseek-ai/cordis';
import express from 'express';
import type { ModuleSetting } from '../config/schema.js';
import type { PluginPublicKey } from '../plugins/pubkey.js';

const { createHttpPlugin } = await import('../kernel/http-service.js');
const { daemonHost } = await import('../plugins/context.js');
const { PluginLoader } = await import('../plugins/loader.js');
const { PLUGIN_PUBLIC_KEYS } = await import('../plugins/pubkey.js');
const { hashPluginDirectory } = await import('../plugins/signature.js');
const { dbApi } = await import('../db.js');
const { loadSystemAreas, SYSTEM_AREAS, systemRefusal } = await import('./index.js');

/** Every function a signed package can call. Adding a name here is opening the daemon a little more. */
const SURFACE: Record<string, string[]> = {
  agents: [
    'RevealUnavailableError', 'canonicalAgentName', 'delegatingAgent', 'exists', 'getAgent', 'isValidAgentName', 'loadConfig', 'mainAgentName',
    'names', 'normalizeAgentName', 'normalizeAgentNameParam', 'patchConfig', 'projectAccess', 'promptRewriteRefusal', 'readSkillsAllowedTools',
    'recordWriteOrigin', 'rejectOverride', 'revealAgentPath',
  ],
  automations: ['automationOriginOf', 'bypassMission', 'emitAutomationEvent', 'missionBypasses', 'traceUnattended', 'unattendedMessage'],
  backends: [
    'BackendAccountError', 'backendCatalog', 'backendRunsMinimalPrompt', 'canAnswerNow', 'catalogBackend', 'missionLaunchBackend',
    'ownSignIns', 'resolveLaunchBackend', 'signInFolder',
  ],
  browser: [
    'NATIVE_BROWSER_COMMAND_TIMEOUT_MS', 'NativeBrowserError', 'browserCommandTimeout', 'browserErrorBody', 'browserResultUnknown',
    'browserUnavailableRefusal', 'callNativeBrowser', 'chromeMissingError', 'conversionBrowserCommand', 'conversionBrowserRefusal',
    'conversionMissionOf', 'createBrowserProfile', 'deleteBrowserCredential', 'detectChrome', 'fillBrowserCredential', 'fillRequestedCredential',
    'getBrowserProfile', 'isBrowserGesture', 'isRequestedCredentialId', 'leftoverLegacyNetwork', 'listBrowserCredentials', 'listBrowserProfiles',
    'listRequestedCredentials', 'missionProfile', 'nativeBrowserCapabilities', 'navigationExecutor', 'removeLegacyBrowserContainers',
    'resolveBrowserProfile', 'resolveBrowserProject', 'saveBrowserCredentialFromPage', 'upsertBrowserCredential', 'userBrowserPilotGet',
    'userBrowserPilotSet',
  ],
  'browser-annotations': [
    'ANNOTATION_COMMENT_MAX', 'MAX_ANNOTATIONS_PER_BATCH', 'RESOLUTION_NOTE_MAX', 'annotationStateOf', 'deleteBrowserAnnotation',
    'formatBrowserAnnotations', 'getBrowserAnnotation', 'listBrowserAnnotations', 'listMissionAnnotations', 'missionAnnotationProfile',
    'missionAnnotationView', 'missionMayReachAnnotation', 'ownerAnnotationView', 'picksOf', 'purgeBrowserAnnotations', 'readBrowserAnnotation',
    'readBrowserAnnotationThumbnail', 'resolveBrowserAnnotation', 'saveBrowserAnnotations', 'sendBrowserAnnotations',
    'setBrowserAnnotationComment', 'withdrawBrowserAnnotations',
  ],
  'browser-recordings': [
    'BrowserRecordingPatch', 'conversionAgentRefusal', 'deleteBrowserRecording', 'dropStepsOfLearnMission', 'forgetCollectedBrowserRecording',
    'getBrowserRecording', 'learnRefusal', 'listBrowserRecordings', 'markBrowserRecordingLearning', 'noteCollectedBrowserRecording',
    'patchBrowserRecording', 'publishBrowserRecordingLearned', 'publishBrowserRecordingStarted', 'purgeBrowserRecordings',
    'readBrowserRecordingSteps', 'revertBrowserRecordingLearning', 'saveBrowserRecording', 'stopBrowserRecording',
  ],
  chrome: [
    'AUTONOMOUS_TIMEOUT_MS', 'AUTONOMOUS_TOOLS', 'AnnotationsSchema', 'AutonomousError', 'CLIP_EXCERPT_MAX', 'CLIP_NOTE_MAX', 'CLIP_TITLE_MAX',
    'CLIP_URL_MAX', 'ClipLimitError', 'ConsentRequiredError', 'EXTENSION_NAME_MAX', 'EverywhereError', 'ExtensionCodeLimitError',
    'GROUP_MEMBERS_MAX', 'GROUP_PROJECTS_MAX', 'PairRequestLimitError', 'ROUTINE_MARKER', 'SELECTOR_MAX', 'SHARED_BLOCKED_MAX',
    'SPEECH_MAX_CHARS', 'SkillExistsError', 'SynthesisError', 'TAUGHT_SKILL_PREFIX', 'TEXT_MAX', 'TaskCaptureBody', 'TeachBody',
    'UPLOAD_MAX_FILES', 'UploadPathError', 'WATCH_CONDITIONS', 'WATCH_INTERVALS', 'WATCH_MODES', 'WATCH_TARGETS', 'WatchLimitError', 'ackAlert',
    'addClip', 'addExtensionToProfile', 'agentsSeenBy', 'announceConnection', 'answerCard', 'auditIp', 'autonomyConsent', 'autopairHtml',
    'autopairScript', 'checkThrottle', 'chromeOrigin', 'claimPairRequest', 'claimWatch', 'completeCommand', 'composeCaptureDescription',
    'connectEverywhere', 'controlSnapshot', 'conversationsOf', 'createPairRequest', 'cronOf', 'daemonReachableUrl', 'db', 'decidePairRequest',
    'deleteClip', 'deleteWatch', 'disconnectEverywhere', 'dispatchAgentCommand', 'endTokenConnection', 'everywhereStatus', 'extensionGrant',
    'extensionIdOfOrigin', 'folderOfProfileKey', 'formatAnnotations', 'formatExtensionCode', 'getExtensionToken', 'getSharedSettings',
    'getSkill', 'getWatchOf', 'grantExtensionToken', 'groupGuidance', 'historyOf', 'imageSchema', 'insertWatch', 'installHtml', 'installPageUrl',
    'isAppRelayRequest', 'isKnownExtensionId', 'isValidExtensionId', 'issueExtensionCode', 'latestTurnIsChrome', 'latestTurnWindow',
    'lentTabRefusal', 'listClips', 'listExtensionTokens', 'listPairRequests', 'listProfilesText', 'listReadings', 'listSkillAttachments',
    'listSkills', 'listWatches', 'markAutopairAbsent', 'noteAuthFailure', 'openPairingPages', 'orchestratorOf', 'pageContextsSchema',
    'parseSelector', 'pendingCards', 'planTurn', 'profileSetupList', 'putSharedSettings', 'putSkillAttachment', 'readDaemon', 'readsAloud',
    'redeemAutopairCode', 'redeemExtensionCode', 'registerGroup', 'rememberPairedProfile', 'remoteOriginOf', 'renderTaughtSkill',
    'revokeExtensionToken', 'secretStep', 'sendThrottled', 'setAutonomyByPerson', 'setPaused', 'settle', 'siblingsOf', 'skillIdFor',
    'subscribeConnection', 'switchProfile', 'synthesizer', 'tabs', 'throttleKeys', 'tickWatches', 'touchesControl', 'trackExtensionStream',
    'upsertSkill', 'validateUploadPaths',
  ],
  code: [
    'WorktreeServiceError', 'createTaskWorktree', 'detachTaskWorktree', 'disposeTaskWorktree', 'parseMergedShaBody', 'parseWorktreeCreateBody',
    'parseWorktreeDetachBody', 'reconcileLibrarianConfig', 'reconcileMissingChangesRequested', 'reconcileMissingMerges',
    'reconcileMissingReviews', 'reconcileMissingUserSteps', 'registerReconcileRule', 'seedLibrarianAgent', 'startDeployHook', 'startLibrarian',
    'startMergeIntegrityCheck', 'whenProvidersLoaded',
  ],
  computer: [
    'API_ERROR_CODE', 'HOST_POLL_MAX_S', 'NativeComputerError', 'SCHEMAS', 'accessOf', 'actionRules', 'announceHost', 'appOfResult',
    'callNativeComputer', 'commandTimeout', 'completeCommand', 'computerErrorBody', 'dispatchToHost', 'forgetConversationGrants', 'getHost',
    'isAutonomousMission', 'isComputerCommand', 'isDesktopMissing', 'isGuardedComputerCommand', 'journalArgs', 'journalOfAgent',
    'journalOfMission', 'listHosts', 'machineDisplayName', 'mission', 'nextCommand', 'offerAfterRefusal', 'parseGuardedComputerCommand',
    'preparedAction', 'proposeComputerUse', 'readThumbnail', 'recordJournal', 'reducedArgs', 'refusalOfferMessage', 'registerProposalKind',
    'requestPermission', 'saveThumbnail', 'timonPageMessage', 'withoutThumbData',
  ],
  database: ['openReadOnly'],
  documents: [
    'CreateBody', 'DocumentId', 'HtmlFileError', 'ListQuery', 'MAX_DOCUMENTS_PER_MISSION', 'MAX_HTML_BYTES', 'MAX_REPLY_BYTES',
    'MAX_REPLY_DEPTH', 'PENDING_REPLY', 'ReplyBody', 'UNATTENDED_REPLY', 'createUiDocument', 'defaultProposalWaitMs', 'documentHeaders',
    'documentReplyText', 'get', 'injectBootstrap', 'isAutonomousMission', 'list', 'mission', 'missionPermissionModel', 'nestingDepth',
    'projectUiDocument', 'purge', 'readHtml', 'replyDeliverable', 'resolveUiDocument', 'splitCardMessage', 'waitForDocumentReply',
  ],
  dreams: [
    'decide', 'isDreamEnabled', 'list', 'readDreamInstructionsRaw', 'runDreamNow', 'runScoringNow', 'setDreamEnabled', 'startNightly',
    'writeDreamInstructions',
  ],
  events: ['on', 'publish'],
  forge: [
    'AVATAR_CACHE_MS', 'FORGE_PROPOSAL_BODY_LIMIT', 'FORGE_PROPOSAL_STATES', 'FORGE_PROPOSAL_TARGETS', 'MAX_CONFLICT_FILE_BYTES',
    'MAX_PLAN_BRANCH_CHARS', 'ProjectIntegrationError', 'ProjectIntegrationPatchSchema', 'REPAIR_KINDS', 'branchGestures', 'chainLanding',
    'changedPushTargetFields', 'checkPlanBranch', 'checkProjectIntegration', 'clearProjectIntegration', 'concludeMerged', 'conflictView',
    'discardConflict', 'discardForgeProposal', 'editForgeProposal', 'getForgeConflict', 'getForgeProposal', 'ghLogin', 'integrationOfTask',
    'integrationTargetLabel', 'integrationView', 'integrationVisibleTo', 'isPrRefusal', 'landIntegrationBranch', 'landingSetting',
    'listForgeProposals', 'listIntegrationViews', 'listPullRequests', 'openPullRequest', 'prepareConflict', 'prepareReview',
    'prepareSeriesBranch', 'previewIntegration', 'projectRepository', 'proposeAskContributor', 'proposeBranchUpdate',
    'proposeConflictResolution', 'proposeForgeWrite', 'publishForgeProposal', 'pullRequestLinks', 'readCheckLog', 'readForgeAvatar',
    'readProjectIntegration', 'readPullRequestDiff', 'readPullRequestPage', 'reconcilePullRequest', 'recoverInterruptedPublications',
    'refreshIntegrationChecks', 'requestRepair', 'resolutionDiff', 'resolveConflictFile', 'startIntegrationPoller', 'suggestConflictResolution',
    'sweepConflictScratch', 'updateProjectIntegration', 'usesIntegrationBranch', 'viewOf', 'watchIssueOutcomes', 'watchLocalLandings',
    'watchPullRequestPages', 'watchReviewMissions', 'withJobLinks', 'withKeptState', 'withLandingBranchLock', 'withRepairs',
  ],
  git: [
    'GIT_LOG_MAX', 'GitNoAnswerError', 'REMOTE_URL_MAX', 'REMOTE_URL_MESSAGES', 'REPO_PATH', 'addRemote', 'checkRemoteUrl', 'createRemote',
    'discoverRepos', 'fetchRemote', 'gitCheckout', 'gitDashboard', 'gitDeleteBranch', 'gitInfo', 'gitLog', 'gitWorktrees', 'invalidateGitReads',
    'listRemotes', 'projectCwd', 'pushRemote', 'remoteStatus', 'removeRemote', 'resolveRepoCwd', 'setRemoteUrl', 'validBranchName',
  ],
  google: [
    'GOOGLE_ISSUERS', 'GOOGLE_OAUTH_METADATA', 'PLUGIN_GOOGLE_SCOPES', 'PluginGoogleError', 'addGooglePluginGrant', 'clientIdHash',
    'closeGooglePluginConsent', 'confirmedActions', 'consentPagePath', 'createGooglePluginConsent', 'defaultPurgeDeps', 'deleteGoogleAccountRow',
    'deleteGoogleTouch', 'deliverPluginGoogleEvent', 'dropGooglePluginGrants', 'emitGoogleAccountChanged', 'getGoogleAccountRow',
    'getGooglePluginConsent', 'getGooglePluginGrant', 'googleAccountPlugins', 'googleAccountsStorable', 'googleAgentClient',
    'googleAgentClientState', 'googleContentMark', 'googleOff', 'googlePluginScopesInUse', 'googleTouches', 'listGoogleAccountRows',
    'listGoogleMcpServers', 'listGooglePluginGrants', 'noteGoogleTouch', 'oauthClientOf', 'onGoogleAccountChanged', 'onGoogleRetentionDue',
    'purgeGoogleContent', 'putGoogleMcpServer', 'registerGoogleAccountList', 'registerGoogleAccountResolver', 'registerGoogleMcpCredentials',
    'registerGooglePluginApi', 'revocationAnchor', 'revokeGooglePluginGrant', 'revokeSealedGoogleTokens', 'saveGoogleAccountRow',
    'sealGoogleRevocation', 'setGoogleTouchPurgePending', 'transaction',
  ],
  host: ['ensurePrivateDir', 'getHost', 'homeFolder', 'processImage', 'stopProcessGroup', 'systemEnv'],
  http: ['WebSocketServer', 'rawBody', 'router', 'textBody', 'upgrade', 'whenListening'],
  identity: [
    'UNKNOWN_CALLER', 'accountAllows', 'auditRequest', 'delegationRefusal', 'forbidden', 'forbiddenBody', 'isMissionToken', 'isPersonAuth',
    'isSessionAuth', 'llmChoiceRefusal', 'missionOverrideAuthority', 'overrideAuthority', 'placesVisibleTo', 'reauthenticate',
    'rejectIfAgentDenied', 'rejectIfDenied', 'rejectIfNotDaemonToken', 'rejectIfProjectDenied', 'rejectOverride', 'rejectUnlessAny',
    'requestHasPermission', 'requireAuth', 'spawnWideningDenied', 'teamPlaceVisibility', 'trackDeviceConnection', 'trackLiveConnection',
    'userName', 'viewerFromRequest',
  ],
  kanban: [
    'APPROVAL_COMMENT_MAX', 'AttachmentError', 'AttachmentIdSchema', 'AttachmentUploadSchema', 'CAP_WAY_OUT', 'CORE_FIELDS',
    'KANBAN_PIPELINES_MANAGE', 'KanbanPipelineError', 'PROJECT_TODO_LIST_DEFAULT_LIMIT', 'SeriesParamSchema', 'SeriesServiceError',
    'TODO_LANDING_STATES', 'TODO_PROGRESSES', 'TODO_URGENCIES', 'TaskIdSchema', 'TodoExtensionError', 'TodoIdParamSchema', 'TodoIdSchema',
    'accountCrew', 'agentCwd', 'agentProject', 'agentRequeueDelayMs', 'agentRequeueRefusal', 'alreadyPromoted', 'announceProjectUpdated',
    'applyTodoClosure', 'attachmentHeaders', 'attachmentStream', 'automationOriginOf', 'backendCatalog', 'backendRefusal', 'boardOn',
    'chainCapHold', 'checkScheduledAtPlausibility', 'checkStepClose', 'clearSeriesFallbackRule', 'clearSeriesRoleChoice', 'closeHumanStepWith',
    'closeTask', 'codeAwaitsMerge', 'codeCloseRefusal', 'continueCappedChain', 'countTaskAttachments', 'createKanbanPipeline', 'createPipeline', 'createStepTemplate',
    'createTaskFromBody', 'crossProjectRefusal', 'db', 'delegatingAgent', 'deleteKanbanPipeline', 'deletePipeline', 'deleteProjectAdjustment',
    'deleteStepTemplate', 'deleteTaskAttachment', 'deleteTodoAttachment', 'describeIssues', 'describeStepOutputIssues', 'dispatchWaitOf',
    'duplicateKanbanPipeline', 'duplicateStepTemplate', 'effectiveMergeSha', 'emitAutomationEvent', 'emitKanbanPipelineEvent',
    'getKanbanPipeline', 'getPipeline', 'getRunStatus', 'getStepTemplate', 'getTaskAttachment', 'getTodoAttachment', 'humanStepView',
    'installTaskProjectResolver', 'isClosingOnly', 'isCorrection', 'isOwnMissionTask', 'isPlausibleGitRef', 'isPrivilegedCaller', 'isRunning',
    'isTaskType', 'isValidAgentName', 'kanbanProposalOutcome', 'listAgents', 'listKanbanPipelines', 'listLinkRows', 'listPipelines',
    'listProjectAdjustments', 'listQueuedTasks', 'listRegisteredProofs', 'listRegisteredStepKinds', 'listScopedTaskHeads', 'listScopedTasks',
    'listSeriesFallbackRules', 'listSeriesRoleChoices', 'listStepTemplates', 'listTaskWindow', 'listTasksCut', 'listTodoAttachments',
    'llmChoiceRefusal', 'loadConfig', 'locatedIssues', 'mayCloseHumanStep', 'mergeCloseRefusal', 'mergedShaRefusal', 'missionComesFromTask',
    'missionLlm', 'missionProjectOf', 'normalizeTaskStatusInput', 'orchestratorForProject', 'overrideAuthority', 'ownMissionTaskId',
    'parseAttachSeriesBody', 'parseMarkMergedBody', 'parseStrictBody', 'parseTaskCloseBody', 'parseTaskContinueBody', 'parseTaskCreateBody', 'parseTaskRetryBody',
    'parseTaskUpdateBody', 'parseTodoLink', 'parseTodoProgress', 'parseTodoUrgency', 'patchTodo', 'pendingPermissionSummaries',
    'pipelineProjectFor', 'pipelineProjects', 'pipelineRunVisibleTo', 'pipelineUnavailable', 'pipelineVisibleTo', 'pipelineWritableBy',
    'preambleToStore', 'previewRoleAgent', 'previewTaskRouting', 'projectDefaultPipeline', 'projectRoleRefusal', 'projectsByDefaultPipeline',
    'promoteTodoItem', 'proposePipeline', 'proposeStepTemplate', 'publicTaskAttachment', 'publicTodoAttachment', 'publishTodoChanged',
    'pullRequestCloseRefusal', 'purgeOrphanTaskAttachments', 'purgeOrphanTodoAttachments', 'putProjectAdjustment', 'readMeta',
    'readProjectAdjustment', 'readRoles', 'recordApprovalDecision', 'registerKanbanProposalKinds', 'rejectCrossProject', 'rejectProjectRole',
    'rejectTaskLaunch', 'rejectTaskProjectRole', 'resolveSeriesId', 'resolveTaskLlm', 'roleForTaskType', 'runPipeline', 'runTaskChain',
    'saveTaskAttachment', 'saveTodoAttachment', 'scopedDb', 'seedBundledPipelines', 'seriesVisibleTo', 'setSeriesFallbackRule',
    'setSeriesRoleChoice', 'settingInt', 'shaInBase', 'stageTodoAttachments', 'startDispatcher', 'startPluginJobSteps', 'startTaskChain',
    'stepCloseErrorBody', 'stepTemplateWriteOptions', 'sweepBlockedTasksAtBoot', 'systemMissionId', 'taskAttachmentsWithInherited',
    'taskBaseInUse', 'taskIntegrationBaseRefusal', 'taskOriginFromRequest', 'taskOverrideDenied', 'taskPipelineAvailability', 'taskProjectOf',
    'taskProjectSlug', 'taskRepo', 'taskWorkspaceRefusal', 'todoApi', 'todoExtensionFields', 'todoOriginFromRequest', 'unfitAdjustments',
    'updateKanbanPipeline', 'updatePipeline', 'updateStepTemplate', 'validateScheduledAt', 'viewerPipelineLookup', 'watchTaskDeletions',
    'watchTodoDeletions', 'withLinks', 'withLinksOne', 'withTaskOrigin', 'withTodoOrigin', 'withVerdictLine', 'workBeforeHumanStep',
    'writeOptions', 'writeOriginFromRequest',
  ],
  kit: ['apiError', 'moduleActive', 'z'],
  machines: [
    'MACHINES_PER_OWNER', 'MACHINE_NAME_MAX', 'MACHINE_URL_MAX', 'MachineRequestError', 'checkThrottle', 'clearThrottle', 'computerHostChanged',
    'computerHostPolicySchema', 'countOwnedMachines', 'deleteMachine', 'findOwnedMachineByUrl', 'fleetChanged', 'getOwnedMachine', 'isAppRelay',
    'isVaultFailure', 'listConsentRequests', 'listMachines', 'machineComputerPolicy', 'machineRequest', 'machineToken', 'noteAuthFailure',
    'parseMachineUrl', 'recordMachineStatus', 'renameMachine', 'resolveConsentRequest', 'savePairedMachine', 'sendThrottled',
    'setMachineComputerPolicy', 'startRelays', 'throttleKeys', 'toPublicMachine', 'vaultEnabled',
  ],
  mcp: ['deleteMcp', 'getMcp', 'globalRefusal', 'listMcp', 'upsertMcp'],
  memory: [
    'AGENT_DOC_MAX_BYTES', 'MemoryRuleError', 'addMemoryRule', 'decideProposal', 'deleteDoc', 'deleteMemory', 'deleteProjectMemory',
    'editMemoryRule', 'getProposal', 'getRule', 'groupedLearnings', 'listAudit', 'listDocs', 'listMemory', 'listProjectMemory', 'listRules',
    'memoryOverview', 'previewMemoryRuleRemoval', 'readDoc', 'readMemory', 'readProjectMemory', 'removeMemoryRule', 'runBackfill',
    'runSynthesisNow', 'searchMemoryHits', 'start','writeDoc', 'writeMemory', 'writeProjectMemory',
  ],
  missions: [
    'BackendExhaustedError', 'answersElicitations', 'attended', 'authorizeSubagent', 'backendOf', 'events', 'exists', 'get',
    'notifyResourceKill', 'record', 'runSubagent', 'sendTurn', 'spawn', 'stream',
  ],
  notifications: [
    'DISMISS_ON', 'agentsOf', 'centreOf', 'closePushFor', 'create', 'daemonMessage', 'dismiss', 'presentationsOf', 'resolveAnchor', 'soundsDir',
    'startResolver',
  ],
  oauth: [
    'OAUTH_RETURN_PATHS', 'OAuthFlowError', 'OAuthRefreshError', 'buildAuthorizeUrl', 'exchangeCodeWithIdToken', 'forgetOAuthFlows',
    'isLoopbackHost', 'loopbackRedirect', 'oauthReturnPath', 'oauthState', 'pkcePair', 'putPending', 'refreshTokens',
    'registerOAuthFlowCompletion', 'trustedReturnOrigin',
  ],
  projects: [
    'autoColorFor', 'isKnownCwd', 'lastActivityByAgent', 'listActiveMissions', 'listAgents', 'listProjectRows', 'listProjects',
    'listWorkspaceRecords', 'missionStartsByDay', 'missionTurnActive', 'parseTimeBound', 'projectDir', 'projectUsage', 'readMeta', 'reportOf',
    'resolveProjectCwd', 'visibleProjectSlugs', 'writeMeta',
  ],
  proposals: ['create', 'decide', 'get', 'listByKind', 'registerKind', 'splitCardMessage', 'view'],
  push: [
    'deleteSubscription', 'deleteSubscriptionByEndpoint', 'findSubscription', 'isConfigured', 'listSubscriptions', 'publicKey', 'recordDelivery',
    'registerSink', 'relayedMachineId', 'saveSubscription', 'send', 'setSubscriptionError', 'wasDelivered',
  ],
  resources: ['onAlert', 'onMissionKill', 'startGuard'],
  routines: [
    'backupStatus', 'createRoutine', 'delete', 'enableBackupRoutine', 'get', 'isTaskType', 'list', 'routineStrictRefusal', 'routineTaskExtras',
    'setStrictAgent', 'startRoutines', 'updateRoutine',
  ],
  secrets: ['createSecret', 'deleteSecret', 'redactText', 'vaultEnabled'],
  service: ['rebuild', 'restart', 'status'],
  settings: ['settingBool', 'settingInt', 'settingNum', 'settingStr'],
  speech: ['service'],
  telemetry: [
    'accountRank', 'agentBackends', 'baseBackendId', 'buildChannel', 'builtinProviderIds', 'claimOnce', 'configuredPreference', 'count',
    'daemonMode', 'daemonStopping', 'edition', 'hasAccounts', 'home', 'isCatalogModel', 'isPackaged', 'license', 'mission', 'onRequestFinished',
    'onboarding', 'plugins', 'rateLimitOf', 'reviewVerdictOf', 'servesApp', 'signedByMarketplace', 'storePreference', 'storedPreference', 'task',
    'usageKind', 'version',
  ],
  terminal: [
    'LimitError', 'auditAttach', 'available', 'decideAccess', 'defaultCwd', 'denialBody', 'denialStatus', 'isKnownCwd', 'isSameOriginUpgrade',
    'openSessions', 'scopeCwd', 'shell',
  ],
  todos: ['TodoExtensionError', 'get', 'getOutcome', 'putOutcome', 'registerExtension'],
  triggers: [
    'ACTION_PERMISSION', 'ACTION_UNAVAILABLE', 'TRIGGER_SOURCES', 'actionProvider', 'actionSchema', 'armSchedules', 'businessEventsFor',
    'createEventDispatcher', 'deleteTrigger', 'disableUnapprovedAgentTriggers', 'eventTriggerUnavailable', 'generateSecret', 'getScriptPins',
    'getTriggerRow', 'grantsAllow', 'insertTrigger', 'listDeliveries', 'listTriggerRows', 'nextScheduleAt', 'ownedByPlugin', 'parseTrigger',
    'pinScripts', 'providedSecretSchema', 'registerTriggerWebhook', 'runTriggerTest', 'scheduleCadenceProblem', 'scriptApprovalState',
    'scriptCwd', 'sealLegacyTriggerSecrets', 'setScriptPins', 'setTriggerOutboundSecret', 'setTriggerSecret', 'startBusinessEventSource',
    'startWebhookOutbox', 'stopCoalescing', 'stopScripts', 'testTriggerSchema', 'tickSchedules', 'triggerDefinitionSchema', 'triggersOn',
    'unauthenticatedHooksPossible', 'updateTriggerRow', 'updateTriggerSchema', 'webhookUrlRefusal',
  ],
  upkeep: ['rule', 'settingInt'],
  vault: [
    'DEFAULT_VAULT_EXCLUDES', 'addVault', 'configuredVaults', 'declaredVaults', 'isExcluded', 'isInsideRoot', 'removeVault', 'setVaultExcludes',
  ],
  voice: ['answer', 'begin', 'end', 'onPage'],
  workers: [
    'MAX_RESTARTS', 'RESTART_WINDOW_MS', 'appDirOf', 'appEntryArgs', 'appEntryRunnable', 'botSecretEnv', 'channelChats', 'channelCursor',
    'channelImported', 'channelsDir', 'config',
    'daemonMessage', 'home', 'importChannel', 'nodeRuntime', 'supervise',
  ],
  workflows: [
    'SCRIPT_NODE_AGENT_REFUSAL', 'abortPluginExecutors', 'acceptWorkflowProposal', 'answerWorkflowHuman', 'armWorkflowTriggers',
    'assertHttpNodesAllowed', 'assertScriptNodesAllowed', 'cancelRun', 'changedScriptNodes', 'checkWorkflowTriggers', 'completeWorkflowNode',
    'completeWorkflowTurn', 'convertRoutine', 'deleteWorkflowScriptPins', 'describeWorkflowError', 'disarmWorkflowTriggers',
    'dropWorkflowTriggers', 'ensureWorkflowCoordinator', 'entryNodes', 'failWorkflowMission', 'flushWorkflowReports', 'importAgent',
    'importPipeline', 'listWorkflowProposals', 'migrateLegacyWorkflowTriggers', 'nativeBindings', 'nodeConfigJsonSchema',
    'parseStoredWorkflowDefinition', 'parseStoredWorkflowDraft', 'parseWorkflowDefinition', 'parseWorkflowDraft', 'pinWorkflowScripts',
    'pluginNodeReference', 'proposeWorkflow', 'provisionInlineWorkflowAgents', 'purgeLegacyWorkflowCoordinators', 'reconcile',
    'rejectWorkflowProposal', 'removeInlineWorkflowAgents', 'removeWorkflowCoordinator', 'scheduleKanbanPipelineCheck', 'scriptNodeDenied',
    'seedWorkflowArchitect', 'serveTriggerAction', 'splitCardMessage', 'startPluginWorkflowTriggers', 'startRun', 'store',
    'thirdPartyPluginVisible', 'tickWorkflowTriggers', 'visibleTo', 'whenProvidersLoaded', 'workflowNodeSpecs', 'workflowNodeTriggers',
  ],
};

test('the system API opens these names and no other', async () => {
  const root = new Context();
  const api = (await loadSystemAreas(SYSTEM_AREAS)).open({ pluginId: 'witness', root, ctx: root });
  assert.deepEqual(Object.fromEntries(Object.entries(api).map(([area, names]) => [area, Object.keys(names).sort()])), SURFACE);
  await root.fiber.dispose();
});

const ID = 'internal-witness';

function packaged(t: TestContext, system = ['http']): { root: string; dir: string } {
  const root = mkdtempSync(join(tmpdir(), 'timon-system-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dir = join(root, 'node_modules', ID);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(root, 'package.json'), JSON.stringify({ dependencies: { [ID]: 'file:fake' } }));
  writeFileSync(join(dir, 'package.json'), JSON.stringify({
    name: ID, version: '1.0.0', type: 'module', main: 'index.js',
    timon: { id: ID, apiVersion: 38, kind: 'behavior', system },
  }));
  writeFileSync(join(dir, 'index.js'), `export function apply(ctx) {
    ctx.timon.http.router().get('/api/internal-witness', (_req, res) => res.json({ areas: Object.keys(ctx.timon) }));
  }\n`);
  return { root, dir };
}

function signed(dir: string, flags: Pick<PluginPublicKey, 'system' | 'marketplace'>): PluginPublicKey[] {
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  const hash = hashPluginDirectory(dir);
  writeFileSync(join(dir, 'SIGNATURE'), JSON.stringify({ alg: 'ed25519', keyId: 'witness-key', hash, sig: sign(null, Buffer.from(hash, 'hex'), privateKey).toString('base64') }));
  return [{ keyId: 'witness-key', publicKey: publicKey.export({ type: 'spki', format: 'pem' }).toString(), ...flags }];
}

async function daemon(t: TestContext, dir: string, opts: { keys?: PluginPublicKey[]; unsigned?: boolean; plugins?: () => Record<string, ModuleSetting> }) {
  const app = express();
  const ctx = new Context();
  await ctx.plugin(createHttpPlugin(app));
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const loader = new PluginLoader(ctx, {
    dir, host: daemonHost(ctx), publicKeys: opts.keys ?? [], allowUnsigned: () => opts.unsigned === true, plugins: opts.plugins ?? (() => ({})),
  });
  t.after(async () => { await loader.dispose(); server.close(); await ctx.fiber.dispose(); });
  return { loader, get: () => fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/api/internal-witness`) };
}

test('a third party never holds it: unsigned in developer mode, signed by an ordinary key, or by the marketplace', async (t) => {
  const cases: Array<[string, (dir: string) => { keys?: PluginPublicKey[]; unsigned?: boolean }]> = [
    ['developer mode', () => ({ unsigned: true })],
    ['ordinary key', (dir) => ({ keys: signed(dir, {}) })],
    ['marketplace key', (dir) => ({ keys: signed(dir, { marketplace: true }) })],
    ['marketplace key flagged by mistake', (dir) => ({ keys: signed(dir, { marketplace: true, system: true }) })],
  ];
  for (const [label, how] of cases) {
    const { root, dir } = packaged(t);
    const { loader, get } = await daemon(t, root, how(dir));
    const [record] = await loader.update();
    assert.equal(record?.reason, 'skipped:forbidden-inject', label);
    assert.match(record?.error ?? '', /reserved for packages signed by Timon/, label);
    assert.equal((await get()).status, 404, `${label}: nothing of it ran`);
  }
});

test('a package signed by a system key holds the areas it names, and its routes leave with it', async (t) => {
  const { root, dir } = packaged(t);
  let plugins: Record<string, ModuleSetting> = {};
  const { loader, get } = await daemon(t, root, { keys: signed(dir, { system: true }), plugins: () => plugins });
  assert.equal((await loader.update())[0]?.state, 'active');
  assert.deepEqual(await (await get()).json(), { areas: ['http'] }, 'only the ones it names');
  plugins = { [ID]: false };
  await loader.update();
  assert.equal((await get()).status, 404);
  plugins = {};
  await loader.update();
  assert.equal((await get()).status, 200, 'its paths are free again when it comes back');
});

test('no area hands out a database method that needs its object', () => {
  const methods = dbApi as unknown as Record<string, unknown>;
  const loose = readdirSync(import.meta.dirname).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts')).flatMap((file) =>
    [...readFileSync(join(import.meta.dirname, file), 'utf8').matchAll(/(?<!typeof )\bdbApi\.(\w+)(?=\s*[,}\n])/g)]
      .filter(([, name]) => /\bthis\b/.test(String(methods[name!])))
      .map(([, name]) => `${file}: ${name}`));
  assert.deepEqual(loose, [], 'hand it out with `boundMethods`, or it fails on its first call');
});

test('an area this Timon does not have is refused by name', () => {
  assert.match(systemRefusal(ID, ['http', 'time-machine'], true) ?? '', /time-machine/);
  assert.equal(systemRefusal(ID, undefined, false), null, 'a plugin that asks for nothing is not concerned');
});

test('no key of the registry that signs third-party packages opens the system API', () => {
  assert.equal(PLUGIN_PUBLIC_KEYS.find((key) => key.keyId === 'timon-plugins-2026-11')?.system, undefined);
  assert.ok(PLUGIN_PUBLIC_KEYS.every((key) => !(key.system && key.marketplace)));
});
