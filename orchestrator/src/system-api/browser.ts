/**
 * System area `browser`: the built-in browser as the daemon keeps it. The profiles, the sealed
 * passwords and the bridge to the desktop stay here, with the missions that hold them, so they
 * outlive the package that shows the browser and hands it to the agents.
 */
import {
  deleteBrowserCredential, fillBrowserCredential, fillRequestedCredential, isRequestedCredentialId, listBrowserCredentials,
  listRequestedCredentials, saveBrowserCredentialFromPage, upsertBrowserCredential,
} from '../browser-credentials.js';
import { createBrowserProfile, getBrowserProfile, listBrowserProfiles, resolveBrowserProfile, resolveMissionBrowserProfile } from '../browser-profiles.js';
import { resolveBrowserProject } from '../browser-project.js';
import { browserUnavailableRefusal } from '../built-in-browser.js';
import { dbApi, type MissionRow } from '../db.js';
import { detectChromeBinary, type ChromeDetection } from '../host/chrome-binary.js';
import { leftoverLegacyNetwork, removeLegacyBrowserContainers } from '../legacy-browser-cleanup.js';
import {
  browserCommandTimeout, browserErrorBody, browserResultUnknown, callNativeBrowser, chromeMissingError, isBrowserGesture, nativeBrowserCapabilities,
  NATIVE_BROWSER_COMMAND_TIMEOUT_MS, NativeBrowserError,
} from '../native-browser-provider.js';
import { settingStr } from '../settings.js';
import { conversionBrowserCommand, conversionBrowserRefusal, conversionMissionOf } from '../users/conversion-mission.js';
import { boundMethods } from './bound.js';
import type { SystemScope } from './index.js';

type PickResult = { pick: number } | null;
/** A trusted Cordis plugin can replace the choice of a navigation link. It has no handle to the browser or the mission. */
export interface BrowserNavigationExecutor {
  decide(
    input: { target: string; candidates: { role: 'link' | 'tab'; label: string }[] }, ask: () => Promise<PickResult>, signal: AbortSignal,
  ): Promise<PickResult>;
}

declare module '@deepseek-ai/cordis' {
  interface Context { browserNavigationExecutor: BrowserNavigationExecutor }
}

export function open({ root }: SystemScope) {
  return {
    createBrowserProfile, getBrowserProfile, listBrowserProfiles, resolveBrowserProfile, resolveBrowserProject,
    /** The profile a mission is still allowed now, `null` when its access was taken away. */
    missionProfile(mission: MissionRow) {
      const run = mission.workflow_run_id ? dbApi.getWorkflowRun(mission.workflow_run_id) : undefined;
      return resolveMissionBrowserProfile(mission, { workflowSlug: run ? dbApi.getWorkflow(run.workflow_id)?.slug : undefined });
    },
    callNativeBrowser, browserErrorBody, NativeBrowserError,
    browserCommandTimeout, browserResultUnknown, chromeMissingError, isBrowserGesture, nativeBrowserCapabilities, NATIVE_BROWSER_COMMAND_TIMEOUT_MS,
    /** Why no provider answers: the server's browser host, or the desktop app. */
    browserUnavailableRefusal,
    /** The Chrome a person signs in with. The TIMON_CHROME_PATH setting (environment first, then the settings table) pins it. */
    detectChrome: (): ChromeDetection => detectChromeBinary({ env: { ...process.env, TIMON_CHROME_PATH: settingStr('TIMON_CHROME_PATH') } }),
    /** The sealed passwords. The two fills read one and hand it to the page; none of these returns it. */
    deleteBrowserCredential, fillBrowserCredential, fillRequestedCredential, isRequestedCredentialId, listBrowserCredentials,
    listRequestedCredentials, saveBrowserCredentialFromPage, upsertBrowserCredential,
    /** What a mission that turns a recording into a skill may do in the browser. */
    conversionBrowserCommand, conversionBrowserRefusal, conversionMissionOf,
    /** The navigation pilot a person chose, and the plugin that takes its place, if any. */
    ...boundMethods(dbApi, ['userBrowserPilotGet', 'userBrowserPilotSet']),
    navigationExecutor: (): BrowserNavigationExecutor | undefined => root.get('browserNavigationExecutor'),
    /** What the former engine, one container per project, left on the host. */
    leftoverLegacyNetwork, removeLegacyBrowserContainers,
  };
}
