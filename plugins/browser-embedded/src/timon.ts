/** The areas of the system API this package asks for (`timon.system` in package.json). Types only: nothing of the daemon is bundled. */
import type { SystemApi } from '../../../orchestrator/src/system-api/index.js';

export type Timon = Pick<SystemApi, 'agents' | 'backends' | 'browser' | 'browser-annotations' | 'browser-recordings' | 'events' | 'host' | 'http' | 'identity' | 'kit' | 'missions' | 'secrets' | 'settings' | 'upkeep'>;

/** Set once, by `apply`, before anything of this package runs. */
export let timon: Timon;

export function useTimon(api: Timon): void {
  timon = api;
}
