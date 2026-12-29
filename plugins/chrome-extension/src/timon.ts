/** The areas of the system API this package asks for (`timon.system` in package.json). Types only: nothing of the daemon is bundled. */
import type { SystemApi } from '../../../orchestrator/src/system-api/index.js';

export type Timon = Pick<SystemApi, 'agents' | 'chrome' | 'events' | 'http' | 'identity' | 'kanban' | 'kit' | 'missions' | 'projects' | 'triggers'>;

/** What this package uses of its plugin context. */
export type PluginScope = { timon: Timon; effect(run: () => () => void): unknown };

/** Set once, by `apply`, before anything of this package runs. */
export let timon: Timon;

export function useTimon(api: Timon): void {
  timon = api;
}
