/**
 * What a plugin's manifest `requires` (API 38): other plugins by id, bundled
 * modules under `@timon/…`, each with the oldest version that will do.
 *
 * A plugin whose dependency does not run is refused by the loader and stays
 * installed: the next pass that finds the dependency starts it. So the order
 * of a pass matters, and a loop, where each waits for the other, is said as
 * such rather than reported as two missing plugins.
 */
import { PACKAGED_MODULES } from '../kernel/legacy-ids.js';
import type { PluginManifest } from './manifest.js';
import type { PluginStatus } from './loader.js';

/** Id → version, of what runs. */
export type RunningVersions = ReadonlyMap<string, string>;

type Requiring = Pick<PluginManifest, 'id' | 'requires'>;

/** A module that became a package is still found under the name `requires` gave it. */
const idOf = (required: string): string => PACKAGED_MODULES[required] ?? required;

const RELEASE = /^v?(\d+)\.(\d+)\.(\d+)/;

/**
 * Is `version` at least `floor`? Prerelease tags are ignored: a release
 * candidate carries what its release will. An unreadable version never is.
 */
export function versionAtLeast(version: string, floor: string): boolean {
  const have = RELEASE.exec(version);
  const want = RELEASE.exec(floor);
  if (!have || !want) return false;
  for (let i = 1; i <= 3; i += 1) {
    const difference = Number(have[i]) - Number(want[i]);
    if (difference !== 0) return difference > 0;
  }
  return true;
}

/**
 * The same entries, each after the ones it requires, otherwise in the order
 * they came. `loops` gives, for a plugin that requires itself through others,
 * the ids of the loop.
 */
export function dependencyOrder<T>(
  entries: readonly T[],
  manifestOf: (entry: T) => Requiring | null,
): { ordered: T[]; loops: ReadonlyMap<string, readonly string[]> } {
  const byId = new Map<string, T>();
  for (const entry of entries) {
    const id = manifestOf(entry)?.id;
    if (id !== undefined) byId.set(id, entry);
  }
  const ordered: T[] = [];
  const done = new Set<T>();
  const path: string[] = [];
  const loops = new Map<string, readonly string[]>();

  const visit = (entry: T): void => {
    if (done.has(entry)) return;
    const manifest = manifestOf(entry);
    if (manifest) {
      const from = path.indexOf(manifest.id);
      if (from !== -1) {
        const loop = path.slice(from);
        for (const id of loop) loops.set(id, loop);
        return;
      }
      path.push(manifest.id);
      for (const id of Object.keys(manifest.requires ?? {})) {
        const required = byId.get(idOf(id));
        if (required) visit(required);
      }
      path.pop();
    }
    if (done.has(entry)) return;
    done.add(entry);
    ordered.push(entry);
  };
  for (const entry of entries) visit(entry);
  return { ordered, loops };
}

/**
 * Why `manifest` cannot run for want of something it requires, `null` when all
 * of it runs. `settled` holds the plugins this pass has already judged.
 */
export function unmetDependency(
  manifest: Requiring,
  settled: readonly Pick<PluginStatus, 'id' | 'state' | 'version'>[],
  modules: RunningVersions,
  loop?: readonly string[],
): string | null {
  if (loop) return `plugin \`${manifest.id}\` is in a loop of plugins that require each other (${loop.join(', ')}): none of them can start first`;
  for (const [id, floor] of Object.entries(manifest.requires ?? {})) {
    const needs = `plugin \`${manifest.id}\` needs \`${id}\` ${floor} or later`;
    if (id.startsWith('@') && idOf(id) === id) {
      const version = modules.get(id);
      if (version === undefined) return `${needs}, which is not running`;
      if (!versionAtLeast(version, floor)) return `${needs}, this version of Timon is ${version}`;
      continue;
    }
    const found = settled.find((record) => record.id === idOf(id));
    if (!found) return `${needs}, which is not installed`;
    if (found.state === 'disabled') return `${needs}, which is switched off`;
    if (found.state !== 'active') return `${needs}, which cannot run`;
    // Under its module name, the floor is a version of Timon: a package that runs here is good enough.
    if (idOf(id) === id && !versionAtLeast(found.version, floor)) return `${needs}, ${found.version} is installed`;
  }
  return null;
}

/** Why this machine cannot run `manifest`, `null` when it offers all of it. */
export function unmetHost(manifest: Pick<PluginManifest, 'hostCapabilities'>, offered: readonly string[]): string | null {
  const missing = (manifest.hostCapabilities ?? []).filter((name) => !offered.includes(name));
  return missing.length ? `host capability unavailable: ${missing.join(', ')}` : null;
}

/** The plugins, among `installed`, that require one of `ids`. */
export function requiredBy(ids: ReadonlySet<string>, installed: readonly Requiring[]): string[] {
  return installed.filter((m) => !ids.has(m.id) && Object.keys(m.requires ?? {}).some((id) => ids.has(idOf(id)))).map((m) => m.id);
}
