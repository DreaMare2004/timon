/**
 * Whether grepai is on for a mission, for the code that sits on the core (the MCP
 * injected at spawn, the preamble): grepai lives entirely in its removable
 * package, so none of them may act on a `.grepai` folder while it is off or absent. A
 * leaf on purpose (`kernel/module-state.ts` is its only Timon import), so the
 * spawn, the preamble and the doctor share it without a cycle.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { moduleActive } from './kernel/module-state.js';

/** The id it had as a module, which `module-state` still answers to. */
export const GREPAI_MODULE_ID = '@timon/grepai';

export function grepaiModuleActive(): boolean {
  return moduleActive(GREPAI_MODULE_ID);
}

/** The module runs and the project's root holds a `.grepai` index. */
export function grepaiIndexAvailable(cwd?: string | null): boolean {
  if (!cwd || !grepaiModuleActive()) return false;
  return existsSync(join(cwd, '.grepai'));
}
