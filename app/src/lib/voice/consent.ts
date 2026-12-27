import { consentKey, listeners, readRecords, writeRecords } from '../audio/consent';
import type { DictationEgress } from '../dictation/declaration';
import { decideEngineConsent, engineConsent } from '../dictation/consent';
import { destinationFingerprint, dictationPluginLabel, engineDestination } from '../dictation/destination';
import { dictationEngines } from '../dictation/engines';
import { machineKey } from '../machines/machine-storage';
import type { ConsentDecision } from '../dictation/consent';
import { registeredEngines } from '../audio/engines';
import type { EngineKind, EngineRef } from './declaration';
import { callDestination, callPluginLabel, callServiceName, fingerprint } from './destination';

function key(userId: string, kind: EngineKind) {
  return 'timon.calls.' + kind + '.consent.' + encodeURIComponent(userId);
}

/** Keep the exact question across the async consent card, even if a manifest changes. */
export function consentRequest(userId: string, kind: EngineKind, ref: EngineRef) {
  const destination = callDestination(kind, ref);
  if (!destination || !userId.trim()) return null;
  const storage = key(userId, kind);
  const scope = machineKey(storage);
  const id = consentKey(ref.pluginId, ref.engineId);
  const egress = fingerprint(destination);
  const record = readRecords(storage)[id];
  const decision: ConsentDecision | 'ask' = record?.egress === egress ? record.decision : 'ask';
  return {
    destination, decision,
    decide(answer: ConsentDecision | null) {
      const current = callDestination(kind, ref);
      if (scope !== machineKey(storage) || !current || fingerprint(current) !== egress) return false;
      const records = readRecords(storage);
      if (answer === null) delete records[id];
      else records[id] = { decision: answer, egress };
      writeRecords(records, storage);
      return true;
    },
  };
}

/** One engine of a call, as the card shows it and as its answer is kept. */
export type CallConsentItem = {
  readonly engine: string;
  readonly plugin: string;
  readonly service: string;
  /** What it is given: the voice, the voice with the last messages, or the text of the replies. */
  readonly data: 'audio' | 'history' | 'text';
  readonly egress: DictationEgress;
  readonly webrtc?: string;
  /** Read now: an answer changed in the settings counts at once. */
  decision(): ConsentDecision | 'ask';
  /** False when the question is no longer the one that was shown. */
  decide(answer: ConsentDecision): boolean;
};

function callItem(userId: string, kind: EngineKind, ref: EngineRef): CallConsentItem | null {
  const request = consentRequest(userId, kind, ref);
  const label = registeredEngines(kind).find(e => e.pluginId === ref.pluginId && e.engine.id === ref.engineId)?.engine.label;
  if (!request || !label) return null;
  const { egress, webrtc, context } = request.destination;
  return {
    engine: label, plugin: callPluginLabel(ref.pluginId), service: callServiceName(kind, ref), egress, webrtc,
    data: kind === 'speech' ? 'text' : context ? 'history' : 'audio',
    decision: () => consentRequest(userId, kind, ref)?.decision ?? 'refused',
    decide: request.decide,
  };
}

/** A dictation engine in a call hears the same voice for the same place: its own consent stands, under its own key. */
function dictationItem(ref: EngineRef): CallConsentItem | 'not-needed' | null {
  const label = dictationEngines().find(e => e.pluginId === ref.pluginId && e.engine.id === ref.engineId)?.engine.label;
  const destination = engineDestination(ref.pluginId, ref.engineId);
  if (!label || destination.kind === 'undeclared') return null;
  if (destination.kind === 'device') return 'not-needed';
  const shown = destinationFingerprint(destination);
  const plugin = dictationPluginLabel(ref.pluginId);
  const egress = destination.kind === 'hosts' ? destination.hosts : destination.kind === 'daemon' ? 'daemon' : 'none';
  return {
    engine: label, plugin, egress, data: 'audio', service: typeof egress === 'string' ? plugin : egress.join(', '),
    decision() {
      const consent = engineConsent(ref.pluginId, ref.engineId);
      return consent === 'granted' || consent === 'ask' ? consent : 'refused';
    },
    decide(answer) {
      if (destinationFingerprint(engineDestination(ref.pluginId, ref.engineId)) !== shown) return false;
      // Refusing a call is not refusing to dictate: only a yes is written there.
      return answer === 'refused' || decideEngineConsent(ref.pluginId, ref.engineId, answer);
    },
  };
}

/** Every engine a call would use. `null` when one of them says nowhere what it does with what it is given. */
export function callConsentItems(userId: string, engine: EngineRef, parts: readonly EngineRef[]): CallConsentItem[] | null {
  const items: CallConsentItem[] = [];
  const main = callItem(userId, 'voice', engine);
  if (!main) return null;
  items.push(main);
  for (const part of parts) {
    const item = callDestination('speech', part) ? callItem(userId, 'speech', part) : dictationItem(part);
    if (!item) return null;
    if (item !== 'not-needed') items.push(item);
  }
  return items;
}

/** An answer given or taken back, here or in another window. */
export function subscribeCallConsent(listener: () => void): () => void {
  const onStorage = (event: StorageEvent) => { if (event.key === null || event.key.includes('.consent')) listener(); };
  listeners.add(listener);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}
