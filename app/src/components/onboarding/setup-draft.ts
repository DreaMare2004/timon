/**
 * What this tab remembers of the setup until the main agent is made: the AI
 * picked, then the name and look being chosen. "Back" and a reload find them
 * again. Nothing secret goes in it.
 *
 * It belongs to one account: an instance reset under an open tab, or another
 * one served at the same address, makes a new account, whose id is a new one.
 * The draft of the former is then ignored, and replaced at the first write.
 */
import { fetchMe } from '@/lib/auth';
import { machineSessionStorage } from '@/lib/machines/machine-storage';

export const DRAFT_KEY = 'timon.setup.draft';

/** `agent` stays unread here: the agent step checks it (`parseAgentDraft`). */
export type SetupDraft = { ai?: string; agent?: unknown };

/** The account the draft belongs to; `null` (nothing is kept) when nobody is signed in or the daemon does not say. */
export async function draftOwner(): Promise<string | null> {
  return fetchMe().then((me) => me.user?.id ?? null, () => null);
}

export function readDraft(owner: string | null): SetupDraft {
  if (!owner) return {};
  try {
    const raw = JSON.parse(machineSessionStorage()?.getItem(DRAFT_KEY) ?? 'null') as { owner?: unknown; ai?: unknown; agent?: unknown } | null;
    if (!raw || raw.owner !== owner) return {};
    return { ...(typeof raw.ai === 'string' ? { ai: raw.ai } : {}), ...(raw.agent ? { agent: raw.agent } : {}) };
  } catch { return {}; }
}

export function writeDraft(owner: string | null, patch: SetupDraft): void {
  if (!owner) return;
  try { machineSessionStorage()?.setItem(DRAFT_KEY, JSON.stringify({ ...readDraft(owner), ...patch, owner })); } catch { /* private mode */ }
}

export function clearDraft(): void {
  try { machineSessionStorage()?.removeItem(DRAFT_KEY); } catch { /* private mode */ }
}
