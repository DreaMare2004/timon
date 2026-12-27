import { machineKey, machineLocalStorage } from '@/lib/machines/machine-storage';
import type { DictationChoice } from '../dictation/choice';

export const MAX_FIELD = 214;

type Stored = { v: 1; choice: DictationChoice | null; resetFrom?: string };
const memory = new Map<string, Stored>();

export function forgetChoiceMemory(key: string) { memory.delete(machineKey(key)); }

export function readStoredChoice(key: string): Stored | null {
  const local = memory.get(machineKey(key));
  if (local) return local;
  try {
    const raw = machineLocalStorage()?.getItem(key);
    const parsed = raw ? JSON.parse(raw) as Partial<Stored> | null : null;
    if (parsed?.v !== 1) return null;
    const choice = readChoice(parsed.choice);
    const resetFrom = text(parsed.resetFrom);
    return choice ? { v: 1, choice, ...(resetFrom && { resetFrom }) } : null;
  } catch { return null; }
}

export function storeChoice(key: string, value: Stored) {
  try {
    const storage = machineLocalStorage();
    if (!storage) throw new Error('no storage');
    storage.setItem(key, JSON.stringify(value));
    forgetChoiceMemory(key);
  } catch { memory.set(machineKey(key), value); }
}

export function text(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 && value.length <= MAX_FIELD ? value : null;
}

export function readChoice(value: unknown): DictationChoice | null {
  if (value === null || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  if (v.kind === 'auto' || v.kind === 'web-speech') return { kind: v.kind };
  if (v.kind !== 'engine') return null;
  const pluginId = text(v.pluginId);
  const engineId = text(v.engineId);
  const label = text(v.label);
  return pluginId && engineId && label ? { kind: 'engine', pluginId, engineId, label } : null;
}
