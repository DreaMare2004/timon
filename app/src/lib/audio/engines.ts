import { clientPluginHolds } from '../plugin-host/plugin-permissions';
import { slotEntries } from '../plugin-host/slots';
import { readDictationAvailability, type DictationAvailability, type DictationEngine } from '../dictation/contract';

type Engine = Pick<DictationEngine, 'availability'>;

/** A permission can disappear before the loader has disposed the slot. */
export function registeredEngines<K extends 'voice' | 'speech' | 'dictation'>(kind: K) {
  return slotEntries(kind + '.engine').flatMap(entry => {
    const engine = entry[kind];
    if (!engine || !clientPluginHolds(entry.pluginId, kind + ':engine')) return [];
    return [{ pluginId: entry.pluginId, engine, Panel: entry.Component }];
  });
}

/** An engine that does not answer within this is unknown, not stuck. */
export const AVAILABILITY_DEADLINE_MS = 5_000;

export type Listener = () => void;

export const known = new WeakMap<Engine, DictationAvailability>();
const asking = new WeakMap<Engine, Promise<DictationAvailability | null>>();
export const listeners = new Set<Listener>();

function publish(): void {
  for (const listener of [...listeners]) listener();
}

/** The last availability the engine gave; null while unknown. */
export function knownAvailability(engine: Engine): DictationAvailability | null {
  return known.get(engine) ?? null;
}

/**
 * Asks the engine again; concurrent calls share one question. Resolves to
 * null when it throws, answers out of contract or misses the deadline.
 */
export function readAvailability(engine: Engine, deadlineMs = AVAILABILITY_DEADLINE_MS): Promise<DictationAvailability | null> {
  const inFlight = asking.get(engine);
  if (inFlight) return inFlight;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<null>((resolve) => { timer = setTimeout(() => resolve(null), deadlineMs); });
  const answer = Promise.resolve()
    .then(() => engine.availability())
    .then(readDictationAvailability).catch(() => null);
  const question = Promise.race([answer, deadline]).then((availability) => {
    clearTimeout(timer);
    asking.delete(engine);
    const before = known.get(engine);
    if (availability && (before?.state !== availability.state || before.reason !== availability.reason)) {
      known.set(engine, availability);
      publish();
    }
    return availability;
  });
  asking.set(engine, question);
  return question;
}
