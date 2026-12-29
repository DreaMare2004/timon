import { defaultPermissionModeFor, supportedPermissionModesFor, type CatalogBackend } from '@/lib/backends';
import { fetchBinaries } from '@/lib/backend-binaries';
import { checkProviderClis, fetchProviderClis, type ProviderCli } from '@/lib/provider-clis';
import { MAIN_AGENT_STATUS_PATH, agentConfigPath, loadMainAgent } from './agent-create';
import { localChoice, type AiPick, type Inventory, type PreviousAi } from './llm-choice';
import { draftOwner, readDraft, writeDraft } from './setup-draft';

/**
 * What came before this visit of the step. Reopened by the welcome: the AI the
 * agent runs on, the one that did not work. Else the one picked in this tab,
 * which the agent alone cannot tell: its seed names an AI nobody chose.
 */
export async function readPreviousAi(reopened: boolean): Promise<PreviousAi> {
  if (reopened) return { chosen: null, reopened, failed: (await loadMainAgent()).backend };
  return { chosen: readDraft(await draftOwner()).ai ?? null, reopened, failed: null };
}

/** The row picked, for "Back" and a reload. */
export async function rememberAi(row: string): Promise<void> {
  writeDraft(await draftOwner(), { ai: row });
}

async function catalog(signal: AbortSignal): Promise<CatalogBackend[]> {
  const res = await fetch('/api/ui/backends/catalog', { cache: 'no-store', signal });
  if (!res.ok) throw new Error('catalog unavailable');
  const body = await res.json() as { backends: CatalogBackend[] };
  return body.backends;
}

export async function readInventory(signal: AbortSignal): Promise<Inventory> {
  const [backends, binaries] = await Promise.all([catalog(signal), fetchBinaries().catch(() => [])]);
  // Probe from the daemon's machine, which may be different from the browser's.
  let models: string[] = [];
  if (localChoice(backends, binaries, []).installed) {
    const res = await fetch('/api/ui/backends/custom/test', {
      method: 'POST', signal, headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ protocol: 'openai-responses', baseUrl: 'http://127.0.0.1:11434/v1' }),
    }).catch(() => null);
    if (res?.ok) {
      const body = await res.json() as { outcome: string; models?: string[] };
      if (body.outcome === 'ok') models = body.models ?? [];
    }
  }
  return { binaries, backends, local: localChoice(backends, binaries, models) };
}

/** Installed, of a program Timon runs only in some versions, and which one is not known yet. */
export const versionPending = (cli: ProviderCli): boolean =>
  cli.versionBound === true && cli.path !== null && !cli.version && !cli.unsupportedVersion;

/** The CLIs, the versions that decide known. The first list starts the version check in the background: wait
 * for it, since Timon does not run every version (OpenCode 2.x), even when the machine has only just started. */
export async function clisWithVersions(list?: ProviderCli[]): Promise<ProviderCli[]> {
  const current = list ?? (await fetchProviderClis()).backends;
  if (!current.some(versionPending)) return current;
  return (await checkProviderClis().catch(() => null))?.backends ?? current;
}

/** The mode the agent starts in on `pick`: the product's default there, never bypass. */
export function startingMode(pick: AiPick, backends: CatalogBackend[]): string {
  return defaultPermissionModeFor(supportedPermissionModesFor({ defaultBackend: '', backends }, pick.backend));
}

/** The agent step can switch daemon and reload the page. Store the choice on
 * the seed before its rename, with the mode and model in the same write: coming
 * back to choose another AI must not keep the mode of the previous one. */
export async function saveChoice(pick: AiPick, mode: string, signal: AbortSignal): Promise<void> {
  const res = await fetch(MAIN_AGENT_STATUS_PATH, { cache: 'no-store', signal });
  if (!res.ok) throw new Error('main agent unavailable');
  const { name } = await res.json() as { name?: string };
  if (!name) throw new Error('missing main agent');
  const saved = await fetch(agentConfigPath(name), {
    method: 'PATCH', signal, headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ backend: pick.backend, model: pick.model, permission_mode: mode }),
  });
  if (!saved.ok) throw new Error('choice refused');
}
