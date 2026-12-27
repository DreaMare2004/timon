/** System area `host`: the adapter of this machine's system. A package never calls a program of its own. */
import { join } from 'node:path';
import { getHost, type Host } from '../host/index.js';
import { processImage } from '../host/process-tree.js';
import { stopProcessGroup } from '../host/kill-tree.js';
import { ensurePrivateDir } from '../host/private-dir.js';
import { TIMON_HOME } from '../paths.js';
import { systemEnv } from '../secrets/env.js';
import type { SystemScope } from './index.js';

export function open({ root }: SystemScope) {
  return {
    /** The one the kernel runs on. */
    getHost: (): Host => (root.get('host') as Host | undefined) ?? getHost(),
    processImage,
    /** An environment for a program it starts: the system's variables, none of the daemon's own. */
    systemEnv,
    /** Ends a program started as a group, and what it started. */
    stopProcessGroup,
    /** A folder only the daemon's account reads. */
    ensurePrivateDir,
    /** Where a package keeps its working files, under the Timon home. */
    homeFolder: (name: string): string => join(TIMON_HOME, name),
  };
}
