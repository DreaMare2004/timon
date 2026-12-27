/**
 * Shipped plugins the person removed, and how they come back.
 *
 * The files of a shipped plugin belong to the installer, and an update of Timon
 * would lay them down again: removing one therefore writes
 * `plugins[<id>].removed = true` in `timon.config.json`. From then on the
 * daemon behaves as if the package were not there: not loaded, not listed as a
 * switched-off plugin, its id free for the marketplace's copy. Its options and
 * its data stay, and `restoreBuiltin` (`restore-builtin.ts`) finds them again, offline, from the
 * shipped copy.
 *
 * `resolveBuiltins` still answers what the release ships; `presentBuiltins` is
 * what the loader and the screens must read.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CONFIG_FILE } from '../config/load.js';
import { resolveBuiltins, type ResolvedBuiltin } from './builtin.js';
import { builtinNamed } from './builtin-names.js';
import { readJson, writeJson } from './config-json.js';
import { readManifest, type PluginManifest } from './manifest.js';

export type BuiltinOptions = { config?: string; builtins?: readonly ResolvedBuiltin[] };

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/** Read on every call, like the loader's: an unreadable file removes nothing. */
function settings(file: string): Record<string, unknown> {
  try {
    const { plugins } = readJson(file);
    return isObject(plugins) ? plugins : {};
  } catch {
    return {};
  }
}

function split({ config = CONFIG_FILE, builtins = resolveBuiltins() }: BuiltinOptions) {
  const wanted = settings(config);
  const removed: ResolvedBuiltin[] = [];
  const present: ResolvedBuiltin[] = [];
  for (const builtin of builtins) {
    const id = builtinNamed(builtin.pkg, [builtin]);
    const setting = id === null ? undefined : wanted[id];
    (isObject(setting) && setting.removed === true ? removed : present).push(builtin);
  }
  return { removed, present };
}

/** The shipped plugins this install still has. */
export function presentBuiltins(opts: BuiltinOptions = {}): ResolvedBuiltin[] {
  return split(opts).present;
}

/** What the shipped plugins the install still has say of themselves; one that cannot be read is left out. */
export function presentBuiltinManifests(opts: BuiltinOptions = {}): PluginManifest[] {
  return split(opts).present.flatMap(({ dir }) => {
    try {
      const read = readManifest(JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')));
      return read.ok ? [read.manifest] : [];
    } catch {
      return [];
    }
  });
}

export type RemovedBuiltin = { id: string; pkg: string; version: string; label: string | null; description: string | null };

/** The shipped plugins the person removed: what can be reinstalled without a network. */
export function removedBuiltins(opts: BuiltinOptions = {}): RemovedBuiltin[] {
  return split(opts).removed.flatMap(({ pkg, dir }) => {
    try {
      const json = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as { version?: unknown };
      const read = readManifest(json);
      if (!read.ok) return [];
      const { id, label, description } = read.manifest;
      return [{ id, pkg, version: typeof json.version === 'string' ? json.version : '0.0.0', label: label ?? null, description: description ?? null }];
    } catch {
      return [];
    }
  });
}

export function editSetting(id: string, file: string, edit: (setting: Record<string, unknown>) => void): void {
  const cfg = readJson(file);
  const plugins = isObject(cfg.plugins) ? cfg.plugins : {};
  const current = plugins[id];
  const setting = isObject(current) ? current : typeof current === 'boolean' ? { enabled: current } : {};
  edit(setting);
  plugins[id] = setting;
  cfg.plugins = plugins;
  writeJson(file, cfg);
}

/** Marks a shipped plugin removed. Its options stay beside the mark. */
export function markBuiltinRemoved(id: string, file: string = CONFIG_FILE): void {
  editSetting(id, file, (setting) => { setting.removed = true; });
}
