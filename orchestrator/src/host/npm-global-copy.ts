/**
 * An AI CLI the daemon resolves from a GLOBAL npm install, and how to update that copy in place.
 *
 * A vendor's standalone installer puts its own copy in its own folder (`%LOCALAPPDATA%\Programs\…`,
 * `~/.local/bin`…). When the copy the daemon resolves came from `npm install -g` and sits earlier in
 * the resolution, running that installer as "Update" succeeds and changes nothing missions run
 * (issue #263). npm itself, pointed at the prefix that copy lives in, updates the right one.
 */
import { existsSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { findExecutableBinary, npmPackageRoot, type BinarySearchOptions } from './binary-path.js';
import { declaredBinary } from './declared-binaries.js';
import type { InstallPlan } from './machine.js';

export type NpmGlobalCopy = {
  /** The npm package the copy was installed from (`@openai/codex`). */
  package: string;
  /** The global prefix that holds it: what `npm install -g --prefix` writes to. */
  prefix: string;
  /** The npm installed in that same prefix, when there is one; `null`: the `npm` on PATH. */
  npm: string | null;
};

/** The npm packages a provider declared for `name`: its npm install plans, and the package of its native launcher. */
function declaredNpmPackages(name: string): string[] {
  const declared = declaredBinary(name);
  if (!declared) return [];
  const packages = Object.values(declared.install ?? {}).flatMap((plan) => (plan.kind === 'npm' ? [plan.package] : []));
  if (declared.npmNative) packages.push(declared.npmNative.package);
  return [...new Set(packages)];
}

function sameName(platform: NodeJS.Platform, a: string, b: string): boolean {
  return platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b;
}

/**
 * The global prefix of a package folder, read from npm's global layout: `<prefix>\node_modules\<pkg>`
 * on Windows, `<prefix>/lib/node_modules/<pkg>` elsewhere, with the command shim npm writes for
 * `name` (`<prefix>\<name>.cmd`, `<prefix>/bin/<name>`). Null for a project's local install, whose
 * folder has neither: `npm install -g` there would write a second copy beside it.
 */
function globalPrefix(root: string, pkg: string, name: string, platform: NodeJS.Platform): string | null {
  let modules = root;
  for (let i = 0; i < pkg.split('/').length; i += 1) modules = dirname(modules);
  if (!sameName(platform, basename(modules), 'node_modules')) return null;
  if (platform === 'win32') {
    const prefix = dirname(modules);
    return existsSync(join(prefix, `${name}.cmd`)) ? prefix : null;
  }
  const lib = dirname(modules);
  if (!sameName(platform, basename(lib), 'lib')) return null;
  const prefix = dirname(lib);
  return existsSync(join(prefix, 'bin', name)) ? prefix : null;
}

/**
 * The global npm install `file`, the copy of `name` the daemon resolved, comes from; `null` when it
 * comes from anything else (a standalone installer, a package manager, a project's local install).
 * Only the packages the provider declared count: a fork published under another name is not it.
 */
export function npmGlobalCopy(name: string, file: string, options: BinarySearchOptions = {}): NpmGlobalCopy | null {
  const platform = options.platform ?? process.platform;
  const packages = declaredNpmPackages(name);
  if (packages.length === 0) return null;
  const found = npmPackageRoot(file, packages, options);
  if (!found) return null;
  const prefix = globalPrefix(found.root, found.package, name, platform);
  if (!prefix) return null;
  // The npm of that Node (nvm, a Node installed elsewhere) writes where the copy is; held to the
  // checks of any resolution, so a folder a mission writes never supplies it.
  const own = platform === 'win32' ? join(prefix, 'npm.cmd') : join(prefix, 'bin', 'npm');
  const npm = existsSync(own) ? findExecutableBinary(own, options) : null;
  return { package: found.package, prefix, npm };
}

/** Quoted for a terminal when it has to be: the line is shown to paste into PowerShell, CMD or a shell. */
function shellArg(value: string): string {
  return /[\s"'&|<>^%$`]/.test(value) ? `"${value}"` : value;
}

/**
 * `npm install -g` of the latest version into the prefix the copy lives in: the copy missions run is
 * the one updated, whichever npm or prefix is the default. The line shown names the bare `npm`, which
 * a terminal finds; the daemon runs the npm of that prefix when there is one.
 */
export function npmUpdatePlan(copy: NpmGlobalCopy): InstallPlan {
  const target = `${copy.package}@latest`;
  return {
    display: `npm install -g --prefix ${shellArg(copy.prefix)} ${target}`,
    argv: [copy.npm ?? 'npm', 'install', '-g', '--prefix', copy.prefix, target],
    elevated: false,
  };
}
