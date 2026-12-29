/** The areas of the system API this package asks for (`timon.system` in package.json). Types only: nothing of the daemon is bundled. */
import type { SystemApi } from '../../../orchestrator/src/system-api/index.js';

export type Timon = Pick<SystemApi, 'agents' | 'browser' | 'browser-annotations' | 'events' | 'http' | 'identity' | 'kit' | 'missions' | 'upkeep'>;
