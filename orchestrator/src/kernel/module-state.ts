/**
 * Which bundled modules the kernel is actually running, for the code that lives
 * OUTSIDE the modules.
 *
 * A module's own routes and jobs disappear with its fiber — that is the loader's
 * job and it needs nothing from here. But some paths sit on the daemon's core
 * (an agent spawn, a plugin context) and still have to ask "is that module on?".
 * Reading `kernel/capabilities.ts` from there would drag the config, the host
 * adapter and the licence into modules that need one boolean, and would risk an
 * import cycle with `secrets/`. Hence this leaf: the id table, one set, posted by
 * the same call that posts the live decisions (`setLiveDecisions`), so a hot
 * toggle moves it too.
 *
 * Unset means "everything is on": the CLI, the tests and any code that never
 * boots the kernel must keep the behaviour they had before this file existed.
 */
import { PACKAGED_MODULES } from './legacy-ids.js';

let active: ReadonlySet<string> | null = null;

/** What became of a module that is now a package, by its former id. */
export type PackagedState = { active: boolean; reason: string | null; options: Record<string, unknown> };

/**
 * The modules that became packages (`PACKAGED_MODULES`) answer from the plugin
 * loader, under their former id: a removed one is off, like a disabled one.
 * `null` until its first pass, which reads as "on" for the same reason as above.
 */
let packaged: ReadonlyMap<string, PackagedState> | null = null;

/** Posted by the plugin loader's owner after each pass. */
export function setPackagedStates(states: ReadonlyMap<string, PackagedState>): void {
  packaged = states;
}

export function packagedStates(): ReadonlyMap<string, PackagedState> {
  return new Map(Object.keys(PACKAGED_MODULES).map((id) => [
    id, packaged === null ? { active: true, reason: null, options: {} } : packaged.get(id) ?? { active: false, reason: 'not installed', options: {} },
  ]));
}

/** Posted by `setLiveDecisions`, at boot and on every hot recomposition. */
export function setActiveModules(ids: Iterable<string>): void {
  active = new Set(ids);
}

export function moduleActive(id: string): boolean {
  if (id in PACKAGED_MODULES) return packaged === null || packaged.get(id)?.active === true;
  return active === null || active.has(id);
}

/** The ids running now, `null` while no kernel has spoken. */
export function activeModuleIds(): readonly string[] | null {
  return active === null ? null : [...active];
}

/** Tests only: back to "no kernel has spoken". */
export function resetActiveModules(): void {
  active = null;
  packaged = null;
}
