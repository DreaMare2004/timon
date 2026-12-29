/**
 * System area `telemetry`: the facts the anonymous usage statistics are counted
 * from, and the person's choice to share them. Counts, closed lists and rows
 * the package reduces itself; the licence comes without its key, its id or its
 * holder. Nothing here sends anything.
 */
import { agentModelOn, loadConfig } from '../agent-config.js';
import { listAgents } from '../agent.js';
import { builtinProviderIds } from '../backends/builtin-declarations.js';
import { catalogBackend } from '../backends/catalog.js';
import { implicitBackendName } from '../backends/index.js';
import { baseBackendId } from '../backends/instance-id.js';
import { buildInfo } from '../build-info.js';
import { config } from '../config/load.js';
import { daemonShutdownState } from '../daemon-shutdown.js';
import { packagedDaemon, timonVersion } from '../data-version.js';
import { dbApi } from '../db.js';
import { onRequestFinished, type RequestListener } from '../kernel/request-observer.js';
import { licenseState } from '../license/index.js';
import { listMcp } from '../mcp.js';
import {
  ONBOARDING_ACCOUNT_VIA, ONBOARDING_CODE_FAILURES, ONBOARDING_LLM_CHOICES, ONBOARDING_LLM_CONNECTIONS, ONBOARDING_LLM_FAILURES,
  ONBOARDING_SCREEN_ACTIONS, ONBOARDING_SCREENS, ONBOARDING_STEP_ACTIONS, ONBOARDING_STEPS,
} from '../onboarding-events.js';
import { installationUsageKind, USAGE_KINDS } from '../onboarding-usage-kind.js';
import { TIMON_HOME } from '../paths.js';
import { marketplaceKeys } from '../plugins/marketplace/envelope.js';
import type { PluginPublic } from '../plugins/public.js';
import { PLUGIN_PUBLIC_KEYS } from '../plugins/pubkey.js';
import { currentGallery } from '../plugins/runtime.js';
import { listProjects } from '../projects.js';
import { bestRateLimit } from '../rate-limit.js';
import { parseReviewVerdict } from '../review-verdict.js';
import { listSkills } from '../skills.js';
import { daemonMode, stdoutIsJournal } from '../system-info.js';
import type { SystemScope } from './index.js';

/** Key of the row in the `settings` table: kept out of the settings registry, whose fallback for an unreadable value is "on". */
export const TELEMETRY_SETTING_KEY = 'TIMON_TELEMETRY';

/** What was claimed since this process started; outlives a package that is loaded again. */
const claimed = new Set<string>();
export function forgetClaimsForTests(): void {
  claimed.clear();
}

const COUNTS = {
  projects: () => listProjects().length,
  routines: () => dbApi.listRoutines().length,
  routines_enabled: () => dbApi.listRoutines().filter((r) => Boolean(r.enabled)).length,
  workflows: () => dbApi.listWorkflows().length,
  mcp_servers: () => listMcp().length,
  skills: () => listSkills().length,
  accounts: () => dbApi.listUsers().filter((u) => u.status === 'active').length,
  teams: () => dbApi.listTeams().length,
};

/** A mission's origin columns, and the backend and model it runs on, as they are stored. */
function missionRow(missionId: string) {
  const row = dbApi.getMission(missionId);
  if (!row) return null;
  let backend: string | null = row.backend_override;
  let model: string | null = row.model_override;
  try {
    const cfg = loadConfig(row.agent_name);
    model ??= agentModelOn(cfg, backend);
    backend ??= cfg.backend ?? null;
  } catch { /* agent gone: what the row says is all there is */ }
  if (!backend) { try { backend = implicitBackendName(); } catch { backend = null; } }
  const { source_channel, task_id, routine_id, parent_mission_id, workflow_run_id } = row;
  return { origin: { source_channel, task_id, routine_id, parent_mission_id, workflow_run_id }, backend, model };
}

export function open({ ctx }: SystemScope) {
  return {
    /** Where the installation's analytics identity is kept. */
    home: TIMON_HOME,
    version: timonVersion,
    /** Whether an installed app runs, from which release channel, and how the daemon is run. */
    isPackaged: packagedDaemon,
    buildChannel: () => buildInfo().channel,
    daemonMode: (env: NodeJS.ProcessEnv) => daemonMode(env, process.platform, stdoutIsJournal(env)),
    /** Whether the whole daemon is stopping, rather than the package alone. */
    daemonStopping: () => daemonShutdownState() === 'already-stopping',
    /** Whether the daemon serves the web app itself. Throws when the configuration cannot be read, like the two below. */
    servesApp: () => config().app.enabled,
    edition: () => config().edition,
    /** `telemetry.enabled` of the configuration file, as written; `undefined` when it says nothing. */
    configuredPreference: (): unknown => config().telemetry.enabled,
    /** The person's own choice; `null` when none was made. */
    storedPreference: (): string | null => dbApi.getAllSettings()[TELEMETRY_SETTING_KEY] ?? null,
    storePreference: (enabled: boolean): void => { dbApi.setSetting(TELEMETRY_SETTING_KEY, enabled ? '1' : '0'); },
    /** Status, reason and plan of the licence. */
    license() {
      const state: { status: 'valid' | 'unlicensed'; reason: string | null; planId?: string; localFree?: boolean } = licenseState();
      return { status: state.status, reason: state.reason, planId: state.planId, localFree: state.localFree };
    },
    hasAccounts: () => dbApi.countUsers() > 0,
    /** The account's rank among every account ever created (1 = the first), never its id. */
    accountRank(userId: string): number | null {
      const index = dbApi.listUsers().findIndex((user) => user.id === userId);
      return index >= 0 ? index + 1 : null;
    },
    /** Who the installation's first account uses Timon for. */
    usageKind: installationUsageKind,
    /** The closed lists the onboarding speaks with. */
    onboarding: {
      ONBOARDING_ACCOUNT_VIA, ONBOARDING_CODE_FAILURES, ONBOARDING_LLM_CHOICES, ONBOARDING_LLM_CONNECTIONS, ONBOARDING_LLM_FAILURES,
      ONBOARDING_SCREEN_ACTIONS, ONBOARDING_SCREENS, ONBOARDING_STEP_ACTIONS, ONBOARDING_STEPS, USAGE_KINDS,
    },
    mission: missionRow,
    /** What a task is and how it ended, without its title or its text beyond the closing comment. */
    task(taskId: string) {
      const row = dbApi.getTask(taskId);
      return row ? {
        type: row.type, pipeline: row.pipeline, status: row.status,
        createdAt: row.created_at, doneComment: row.done_comment, merged: Boolean(row.merged_commit_sha),
      } : null;
    },
    count: (what: keyof typeof COUNTS): number => COUNTS[what](),
    /** The backend each agent is set to, one entry per agent. */
    agentBackends: () => listAgents().map((agent) => agent.backend),
    /** The providers the product ships, and the one behind a subscription account. */
    builtinProviderIds, baseBackendId,
    /** Whether the product's catalogue lists `model` for `backend`; one a person added does not count. */
    isCatalogModel(backend: string, model: string): boolean {
      const entry = catalogBackend(backend);
      if (!entry || entry.custom) return false;
      return entry.models.some((m) => m.slug === model && m.addedAt === undefined && !m.hidden);
    },
    /** The plugins as the gallery shows them, and whether the marketplace signed one. */
    plugins: currentGallery,
    signedByMarketplace(plugin: PluginPublic): boolean {
      const keyId = plugin.signature?.keyId;
      return !plugin.builtin && Boolean(keyId) && marketplaceKeys(PLUGIN_PUBLIC_KEYS).some((key) => key.keyId === keyId);
    },
    rateLimitOf: bestRateLimit,
    reviewVerdictOf: parseReviewVerdict,
    /** Hears how each request ended, until the package unloads or the returned function is called. */
    onRequestFinished(listener: RequestListener): () => void {
      const stop = onRequestFinished(listener);
      ctx.effect(() => stop);
      return stop;
    },
    /** Whether `key` is claimed for the first time since the daemon started: a package loaded again is not a new start. */
    claimOnce(key: string): boolean {
      if (claimed.has(key)) return false;
      claimed.add(key);
      return true;
    },
  };
}
