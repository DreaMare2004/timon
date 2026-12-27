import { MAX_FIELD, forgetChoiceMemory, readStoredChoice, storeChoice } from '../audio/choice';

/**
 * The dictation engine the user chose (TODO #492), kept per machine through
 * `machineLocalStorage` like the consent beside it (`consent.ts`): a choice
 * made while working on a remote machine does not follow the user home.
 *
 *  - `auto`: the order the product always had (its own engines first, Web
 *    Speech before any engine in a browser). The default: nothing changes
 *    for whoever never opens the selector;
 *  - `web-speech`: the browser's recognizer;
 *  - `engine`: one registered engine, named by its plugin AND its id — an
 *    engine id taken over by another plugin after an uninstall is another
 *    engine, with another destination, and never matches.
 *
 * A chosen engine that cannot run is never replaced in silence by one that
 * sends the voice elsewhere (`recognition.ts`). One whose plugin is gone for
 * good is reset to `auto`, and the reset is kept as a notice until the user
 * chooses again, so the Voice pane can say it.
 */

export type DictationChoice =
  | { kind: 'auto' }
  | { kind: 'web-speech' }
  /** `label` is the engine's as it was chosen: what to name it once it is gone. */
  | { kind: 'engine'; pluginId: string; engineId: string; label: string };

export const AUTO_CHOICE: DictationChoice = { kind: 'auto' };

const STORAGE_KEY = 'timon.dictation.engine';
const VERSION = 1;

type Stored = { v: typeof VERSION; choice: DictationChoice; resetFrom?: string };

const listeners = new Set<() => void>();

function readStored(): Stored {
  const stored = readStoredChoice(STORAGE_KEY);
  return stored?.choice ? { ...stored, choice: stored.choice } : { v: VERSION, choice: AUTO_CHOICE };
}

function writeStored(stored: Stored): void {
  storeChoice(STORAGE_KEY, stored);
  for (const listener of [...listeners]) listener();
}

export function dictationChoice(): DictationChoice {
  return readStored().choice;
}

/** The engine a reset to `auto` replaced, until the user chooses again. */
export function dictationChoiceResetFrom(): string | null {
  return readStored().resetFrom ?? null;
}

export function setDictationChoice(choice: DictationChoice): void {
  writeStored({ v: VERSION, choice });
}

/** Back to `auto` because the chosen engine is gone, remembering which one. */
export function resetDictationChoice(label: string): void {
  writeStored({ v: VERSION, choice: AUTO_CHOICE, resetFrom: label.slice(0, MAX_FIELD) });
}

/** The notice of a reset, read: the pane stops showing it. */
export function dismissDictationChoiceReset(): void {
  const stored = readStored();
  if (!stored.resetFrom) return;
  writeStored({ v: VERSION, choice: stored.choice });
}

export function sameChoice(a: DictationChoice, b: DictationChoice): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind !== 'engine' || b.kind !== 'engine') return true;
  return a.pluginId === b.pluginId && a.engineId === b.engineId;
}

/** A choice here or in another window of this machine. */
export function subscribeDictationChoice(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key.endsWith(STORAGE_KEY)) listener();
  };
  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage);
  };
}

/** Test seam: forget this window's in-memory state. */
export function resetDictationChoiceForTests(): void {
  forgetChoiceMemory(STORAGE_KEY);
}
