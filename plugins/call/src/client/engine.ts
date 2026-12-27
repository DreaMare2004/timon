/** Which engine carries the calls of this person here: their own choice, else the one the install had chosen. */
import { callEngines, chosenEngine, currentAccount, onAccountChange, subscribeCallEngines, type EngineRef } from '@timon/system';
import { readStatus } from './daemon.js';

/** Sent by the settings of an engine: whether there is a button to show may have changed. */
export const CHANGED = 'timon:call-settings-changed';

export type ChosenEngine = EngineRef & { readonly label: string };

export function followEngine(changed: () => void) {
  /** `undefined`: this person may not call, or it is not known yet. */
  let install: EngineRef | null | undefined;
  let chosen: ChosenEngine | null = null;
  let asked = 0;

  const read = () => {
    const user = currentAccount();
    let next: ChosenEngine | null = null;
    if (user && install !== undefined) {
      const mine = chosenEngine(user, 'voice');
      const ref = mine ?? install;
      const here = ref && callEngines('voice').find((one) => one.pluginId === ref.pluginId && one.engineId === ref.engineId);
      // A choice whose plugin is gone keeps its button: the click says what is missing.
      const label = here?.label ?? mine?.label;
      if (ref && label) next = { pluginId: ref.pluginId, engineId: ref.engineId, label };
    }
    if (next?.pluginId === chosen?.pluginId && next?.engineId === chosen?.engineId && next?.label === chosen?.label) return;
    chosen = next;
    changed();
  };
  const refresh = async () => {
    const mine = asked += 1;
    const answer = currentAccount() ? await readStatus() : undefined;
    if (mine !== asked) return;
    install = answer;
    read();
  };
  const onChanged = () => { void refresh(); };
  const offs = [subscribeCallEngines(read), onAccountChange(() => { install = undefined; read(); void refresh(); })];
  window.addEventListener(CHANGED, onChanged);
  void refresh();

  return {
    current: () => chosen,
    /** The person chose another one, on this page. */
    reread: read,
    dispose() {
      asked += 1;
      for (const off of offs) off();
      window.removeEventListener(CHANGED, onChanged);
    },
  };
}
