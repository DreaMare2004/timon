/** The areas of the system API this package asks for (`timon.system` in package.json). Types only: nothing of the daemon is bundled. */
import type { SystemApi } from '../../../orchestrator/src/system-api/index.js';

export type Timon = Pick<SystemApi, 'events' | 'http' | 'identity' | 'kit' | 'missions' | 'settings' | 'voice'>;

/** Set once, by `apply`, before anything of this package runs. */
export let timon: Timon;

type Zod = Timon['kit']['z'];

/** A schema built at its first use, once the daemon has lent its zod: these files are read before `apply`. */
export function schema<T>(build: (z: Zod) => T): () => T {
  let built: { value: T } | null = null;
  return () => (built ??= { value: build(timon.kit.z) }).value;
}

export function useTimon(api: Timon): void {
  timon = api;
}
