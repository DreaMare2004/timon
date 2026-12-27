import { readStoredChoice, storeChoice } from '../audio/choice';
import type { EngineKind, EngineRef } from './declaration';

type Choice = EngineRef & { label: string };
function key(userId: string, kind: EngineKind) {
  if (!userId.trim()) throw new Error('Missing account');
  return 'timon.calls.' + kind + '.choice.' + encodeURIComponent(userId);
}

export function chosenEngine(userId: string, kind: EngineKind): Choice | null {
  const choice = readStoredChoice(key(userId, kind))?.choice;
  return choice?.kind === 'engine' ? choice : null;
}

export function chooseEngine(userId: string, kind: EngineKind, choice: Choice | null) {
  storeChoice(key(userId, kind), { v: 1, choice: choice && { kind: 'engine', pluginId: choice.pluginId, engineId: choice.engineId, label: choice.label } });
}

/** With the name it had when picked: the account may be gone by the time a call needs to say so. */
export type AccountChoice = { readonly id: string; readonly label: string };

function accountKey(userId: string, { pluginId, engineId }: EngineRef) {
  return key(userId, 'voice') + '.account.' + encodeURIComponent(pluginId) + '.' + encodeURIComponent(engineId);
}

/** The account this person picked for an engine. `null`: automatic. */
export function chosenAccount(userId: string, engine: EngineRef): AccountChoice | null {
  // The stored record is an engine choice's, already checked on reading: the account sits where the engine id does.
  const choice = readStoredChoice(accountKey(userId, engine))?.choice;
  return choice?.kind === 'engine' ? { id: choice.engineId, label: choice.label } : null;
}

export function chooseAccount(userId: string, engine: EngineRef, account: AccountChoice | null) {
  storeChoice(accountKey(userId, engine), {
    v: 1, choice: account && { kind: 'engine', pluginId: engine.pluginId, engineId: account.id, label: account.label },
  });
}
