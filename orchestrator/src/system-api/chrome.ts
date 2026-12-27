/**
 * System area `chrome`: the person's own Chrome, as the daemon keeps it. The
 * tokens, the gate that checks them, the lent tabs and the agents' window stay
 * here, with the missions that use them, so they outlive the package that holds
 * the routes and the screens of the side panel.
 */
import { listAgents, teamVisibleAgents } from '../agent.js';
import { AnnotationsSchema, formatAnnotations } from '../chrome-extension/annotation-brief.js';
import { extensionGrant, trackExtensionStream } from '../chrome-extension/auth.js';
import {
  AUTONOMOUS_TIMEOUT_MS, AUTONOMOUS_TOOLS, AutonomousError, addExtensionToProfile, announceConnection, completeCommand, dispatchAgentCommand,
  endTokenConnection, folderOfProfileKey, installPageUrl, lentTabRefusal, listProfilesText, openPairingPages, profileSetupList,
  rememberPairedProfile, subscribeConnection, switchProfile,
} from '../chrome-extension/autonomous.js';
import { autopairHtml, autopairScript, installHtml } from '../chrome-extension/autopair-page.js';
import {
  PairRequestLimitError, claimPairRequest, createPairRequest, decidePairRequest, listPairRequests, markAutopairAbsent, redeemAutopairCode,
} from '../chrome-extension/autopair.js';
import {
  CLIP_EXCERPT_MAX, CLIP_NOTE_MAX, CLIP_TITLE_MAX, CLIP_URL_MAX, ClipLimitError, addClip, deleteClip, listClips,
} from '../chrome-extension/clips.js';
import { answerCard, controlSnapshot, pendingCards, touchesControl } from '../chrome-extension/control.js';
import { daemonReachableUrl } from '../chrome-extension/daemon-url.js';
import { EverywhereError, connectEverywhere, disconnectEverywhere, everywhereStatus } from '../chrome-extension/everywhere.js';
import { isKnownExtensionId } from '../chrome-extension/extension-id.js';
import { GROUP_MEMBERS_MAX, GROUP_PROJECTS_MAX, groupGuidance, orchestratorOf, registerGroup, siblingsOf } from '../chrome-extension/group.js';
import { historyOf } from '../chrome-extension/history.js';
import { imageSchema } from '../chrome-extension/image-attachment.js';
import { chromeOrigin } from '../chrome-extension/origin.js';
import { pageContextsSchema } from '../chrome-extension/page-context.js';
import {
  ConsentRequiredError, SHARED_BLOCKED_MAX, autonomyConsent, getSharedSettings, putSharedSettings, setAutonomyByPerson,
} from '../chrome-extension/shared-settings.js';
import {
  EXTENSION_NAME_MAX, ExtensionCodeLimitError, extensionIdOfOrigin, formatExtensionCode, getExtensionToken, grantExtensionToken,
  isValidExtensionId, issueExtensionCode, listExtensionTokens, redeemExtensionCode, remoteOriginOf, revokeExtensionToken,
} from '../chrome-extension/store.js';
import {
  COMMAND_TIMEOUT_MS, TabLeaseError, announce, complete, dispatch, endTokenLeases, holderOfTab, isTabAction, listLent, onConversationEvent,
  subscribe,
} from '../chrome-extension/tab-lease.js';
import { TaskCaptureBody, composeCaptureDescription } from '../chrome-extension/task-capture.js';
import {
  ROUTINE_MARKER, TAUGHT_SKILL_PREFIX, TeachBody, cronOf, renderTaughtSkill, secretStep, skillIdFor,
} from '../chrome-extension/taught-skill.js';
import { latestTurnIsChrome, latestTurnWindow } from '../chrome-extension/turn-origin.js';
import { planTurn } from '../chrome-extension/turn.js';
import { UPLOAD_MAX_FILES, UploadPathError, validateUploadPaths } from '../chrome-extension/upload-paths.js';
import { SPEECH_MAX_CHARS, SynthesisError, piperSynthesizer, ttsUrlOf, type Synthesizer } from '../chrome-extension/voice.js';
import { SELECTOR_MAX, TEXT_MAX, WATCH_CONDITIONS, WATCH_TARGETS, parseSelector } from '../chrome-extension/watch-extract.js';
import { readDaemon, settle, tickWatches } from '../chrome-extension/watch-run.js';
import {
  WATCH_INTERVALS, WATCH_MODES, WatchLimitError, ackAlert, claimWatch, deleteWatch, getWatchOf, insertWatch, listReadings, listWatches,
  setPaused,
} from '../chrome-extension/watch-store.js';
import { config } from '../config/load.js';
import { dbApi, type DbViewer } from '../db.js';
import { getHost, type Host } from '../host/index.js';
import { isAppRelayRequest } from '../http-peer.js';
import { moduleActive } from '../kernel/module-state.js';
import { listSkillAttachments, putSkillAttachment } from '../skill-attachments.js';
import { getSkill, listSkills, SkillExistsError, upsertSkill } from '../skills.js';
import { filterVisibleAgents } from '../users/agent-access.js';
import { auditIp } from '../users/audit-actor.js';
import { checkThrottle } from '../users/login-throttle.js';
import { scopedDb } from '../users/scoped-db.js';
import { noteAuthFailure, sendThrottled, throttleKeys } from '../users/throttle-http.js';
import { boundMethods } from './bound.js';
import type { SystemScope } from './index.js';

export function open({ root }: SystemScope) {
  return {
    /** What a message of the panel carries: marked points, a picture, pages, and the turn they make. */
    AnnotationsSchema, chromeOrigin, formatAnnotations, historyOf, imageSchema, latestTurnIsChrome, latestTurnWindow, pageContextsSchema,
    planTurn,
    /** The account and the token behind a request, as the gate read them, and a stream that ends with them. */
    extensionGrant, trackExtensionStream,
    /** The agents' own window in Chrome, and the profiles it can use. */
    addExtensionToProfile, announceConnection, AUTONOMOUS_TIMEOUT_MS, AUTONOMOUS_TOOLS, AutonomousError, autonomyConsent, completeCommand,
    ConsentRequiredError, dispatchAgentCommand, endTokenConnection, folderOfProfileKey, getSharedSettings, installPageUrl, lentTabRefusal,
    listProfilesText, openPairingPages, profileSetupList, putSharedSettings, rememberPairedProfile, setAutonomyByPerson, SHARED_BLOCKED_MAX,
    subscribeConnection, switchProfile,
    /** The automatic pairing: its pages, its codes, the requests a person answers. */
    autopairHtml, autopairScript, claimPairRequest, createPairRequest, daemonReachableUrl, decidePairRequest, installHtml, isKnownExtensionId,
    listPairRequests, markAutopairAbsent, PairRequestLimitError, redeemAutopairCode,
    /** The tokens and the one-time codes. */
    EXTENSION_NAME_MAX, ExtensionCodeLimitError, extensionIdOfOrigin, formatExtensionCode, getExtensionToken, grantExtensionToken,
    issueExtensionCode, isValidExtensionId, listExtensionTokens, redeemExtensionCode, remoteOriginOf, revokeExtensionToken,
    /** The extension offered to every profile of the browsers here. */
    connectEverywhere, disconnectEverywhere, EverywhereError, everywhereStatus,
    /** One message to several agents. */
    GROUP_MEMBERS_MAX, GROUP_PROJECTS_MAX, groupGuidance, orchestratorOf, registerGroup, siblingsOf,
    /** What runs and what waits for this person. */
    answerCard, controlSnapshot, pendingCards, touchesControl,
    /** The pages a person keeps. */
    addClip, CLIP_EXCERPT_MAX, CLIP_NOTE_MAX, CLIP_TITLE_MAX, CLIP_URL_MAX, ClipLimitError, deleteClip, listClips,
    /** A page turned into a task, and a journey turned into a skill. */
    composeCaptureDescription, cronOf, renderTaughtSkill, ROUTINE_MARKER, secretStep, skillIdFor, TaskCaptureBody, TAUGHT_SKILL_PREFIX, TeachBody,
    /** The files an agent may hand to a page. */
    UPLOAD_MAX_FILES, UploadPathError, validateUploadPaths,
    /** Reading an answer aloud, by the speech service of this install. */
    SPEECH_MAX_CHARS, SynthesisError,
    synthesizer(): Synthesizer | null {
      const url = ttsUrlOf((root.get('host') as Host | undefined) ?? getHost(), config());
      return url ? piperSynthesizer(url) : null;
    },
    readsAloud: (): boolean => moduleActive('@timon/tts'),
    /** The page watches. */
    ackAlert, claimWatch, deleteWatch, getWatchOf, insertWatch, listReadings, listWatches, parseSelector, readDaemon, SELECTOR_MAX, setPaused,
    settle, TEXT_MAX, tickWatches, WATCH_CONDITIONS, WATCH_INTERVALS, WATCH_MODES, WATCH_TARGETS, WatchLimitError,
    /** The tabs a person lends to one conversation. */
    tabs: {
      COMMAND_TIMEOUT_MS, TabLeaseError, announce, complete, dispatch, endTokenLeases, holderOfTab, isTabAction, listLent, onConversationEvent,
      subscribe,
    },
    /** The agents Timon shows an account, project sharing included. */
    agentsSeenBy: (viewer: DbViewer | null) => filterVisibleAgents(viewer, teamVisibleAgents(listAgents(), null)),
    /** The conversations a person started with these agents, the last first: none a routine or another agent did. */
    conversationsOf: (viewer: DbViewer | null, limit: number, agents: string[]) => scopedDb(viewer).listMissions(limit, agents, undefined, 'user'),
    db: boundMethods(dbApi, ['insertAuditLog', 'listChatEvents', 'listWorkspaceRows', 'markMissionUserEngaged', 'userPrefsGet']),
    /** The pairing is a door without a session: it is slowed down like a login, and refused to a relayed request. */
    auditIp, checkThrottle, isAppRelayRequest, noteAuthFailure, sendThrottled, throttleKeys,
    /** Where a taught journey is written. */
    getSkill, listSkillAttachments, listSkills, putSkillAttachment, SkillExistsError, upsertSkill,
  };
}
