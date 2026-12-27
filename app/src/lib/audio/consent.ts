import { machineKey, machineLocalStorage } from '@/lib/machines/machine-storage';
import type { ConsentDecision } from '../dictation/consent';

const VERSION = 1;
/** Way above any real install; a store past it is junk, not consents. */
const MAX_RECORDS = 200;

export type ConsentRecord = { decision: ConsentDecision; egress: string };
type Stored = { v: typeof VERSION; engines: Record<string, ConsentRecord> };

export const listeners = new Set<() => void>();
/** Changes made by this window when storage is out of reach (private mode): kept for the session. */
const memory = new Map<string, Record<string, ConsentRecord>>();

export function consentKey(pluginId: string, engineId: string): string {
  return `${pluginId} ${engineId}`;
}

export function readRecords(key: string): Record<string, ConsentRecord> {
  const local = memory.get(machineKey(key));
  if (local) return local;
  let raw: string | null = null;
  try { raw = machineLocalStorage()?.getItem(key) ?? null; } catch { raw = null; }
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Partial<Stored> | null;
    if (!parsed || parsed.v !== VERSION || typeof parsed.engines !== 'object' || parsed.engines === null) return {};
    const out: Record<string, ConsentRecord> = {};
    for (const [key, value] of Object.entries(parsed.engines).slice(0, MAX_RECORDS)) {
      const v = value as Partial<ConsentRecord> | null;
      if (!v || (v.decision !== 'granted' && v.decision !== 'refused') || typeof v.egress !== 'string') continue;
      out[key] = { decision: v.decision, egress: v.egress };
    }
    return out;
  } catch {
    return {};
  }
}

export function writeRecords(records: Record<string, ConsentRecord>, key: string): void {
  const stored: Stored = { v: VERSION, engines: records };
  try {
    const storage = machineLocalStorage();
    if (!storage) throw new Error('no storage');
    storage.setItem(key, JSON.stringify(stored));
    memory.delete(machineKey(key));
  } catch {
    memory.set(machineKey(key), records);
  }
  publish();
}

function publish(): void {
  for (const listener of [...listeners]) listener();
}
