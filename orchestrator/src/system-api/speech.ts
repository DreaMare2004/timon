/** System area `speech`: which speech service this installation has, and what the local one is defined by. */
import { config } from '../config/load.js';
import { containersSuppression } from '../host/containers-policy.js';
import { getHost, type Host } from '../host/index.js';
import { TIMON_HOME } from '../paths.js';
import { composeFileOf, composeStackAvailable, repoRootOf, resolveTts } from '../speech-service.js';
import type { SystemScope } from './index.js';

export function open({ root }: SystemScope) {
  return {
    /** Read now: the URL is a setting, the stack a file on disk. */
    service() {
      const cfg = config();
      const host = (root.get('host') as Host | undefined) ?? getHost();
      const repoRoot = repoRootOf(cfg);
      return {
        ...resolveTts(Boolean(host.containers), composeStackAvailable(cfg)),
        repoRoot,
        composeFile: composeFileOf(repoRoot),
        containers: Boolean(host.containers),
        /** Why this daemon may not use containers, when a rule says so. */
        suppressed: containersSuppression({ env: process.env, home: TIMON_HOME })?.message ?? null,
      };
    },
  };
}
