/**
 * What uninstalling a plugin from the app would remove, and why it may not.
 * The removal itself is `removePlugin`; this only reads.
 *
 * Stricter than `timon plugin remove`, which the operator runs knowing the
 * machine: from the app, a plugin another installed one needs stays.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CATALOG } from '../kernel/catalog.js';
import { CONFIG_FILE } from '../config/load.js';
import { PLUGINS_DIR } from '../paths.js';
import type { ResolvedBuiltin } from './builtin.js';
import { builtinNamed } from './builtin-names.js';
import { bundleChildIds, packageOfId } from './install.js';
import { requiredBy as requiring } from './dependencies.js';
import { discoverPlugins } from './loader.js';
import { presentBuiltins } from './removed-builtins.js';
import { resolveId } from './toggle.js';

export type UninstallPlan = {
  id: string;
  pkg: string;
  label: string | null;
  /** Shipped with Timon: it leaves the app, not the disk, and can come back without a network. */
  shipped?: true;
  /** The plugins a bundle takes with it. */
  children: Array<{ id: string; label: string | null }>;
};

export type UninstallRefusalCode = 'unknown' | 'module' | 'required';

export class UninstallRefusal extends Error {
  constructor(
    readonly code: UninstallRefusalCode,
    message: string,
    /** `required` only: the installed plugins that need what would be removed. */
    readonly requiredBy: string[] = [],
  ) {
    super(message);
    this.name = 'UninstallRefusal';
  }
}

export type UninstallPlanOptions = {
  root?: string;
  config?: string;
  builtins?: readonly ResolvedBuiltin[];
};

type Discovered = ReturnType<typeof discoverPlugins>[number];

const idOf = (d: Discovered): string => ('refusal' in d ? d.pkg : d.manifest.id);
const labelOf = (d: Discovered | undefined): string | null => (d && !('refusal' in d) ? d.manifest.label ?? null : null);

/** The npm dependencies of an installed package; none when its `package.json` cannot be read. */
function dependenciesOf(dir: string): string[] {
  try {
    const json = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as { dependencies?: unknown };
    return typeof json.dependencies === 'object' && json.dependencies !== null ? Object.keys(json.dependencies) : [];
  } catch {
    return [];
  }
}

const required = (id: string, by: string[]) => new UninstallRefusal('required', `\`${id}\` is needed by ${by.join(', ')} — uninstall that first`, by);

function planShipped(id: string, root: string, builtins: readonly ResolvedBuiltin[]): UninstallPlan {
  const all = discoverPlugins(root, builtins).flatMap((d) => ('refusal' in d ? [] : [d]));
  const target = all.find((d) => d.builtin && d.manifest.id === id);
  if (!target) throw new UninstallRefusal('unknown', `unknown plugin \`${id}\``);
  const others = all.filter((d) => d !== target).map((d) => d.manifest);
  const by = [...new Set([...requiring(new Set([id]), others), ...others.filter((m) => m.contains.includes(id)).map((m) => m.id)])];
  if (by.length) throw required(id, by);
  return { id, pkg: target.pkg, label: labelOf(target), shipped: true, children: [] };
}

/** `id` is what the gallery shows: a manifest id, or the npm name of a refused package. */
export function planUninstall(id: string, opts: UninstallPlanOptions = {}): UninstallPlan {
  const root = opts.root ?? PLUGINS_DIR;
  const builtins = presentBuiltins({ config: opts.config, builtins: opts.builtins });
  const module = () => new UninstallRefusal('module', `\`${id}\` is a module of Timon, not an installed plugin — it can only be disabled`);
  if (CATALOG.some((m) => m.id === id)) throw module();
  // The gallery shows the built-in under its id; a user copy of it is listed under its npm name.
  if (builtinNamed(id, builtins) === id) return planShipped(id, root, builtins);
  const pkg = packageOfId(id, root);
  if (!pkg) {
    const shipped = builtinNamed(id, builtins);
    if (shipped) return planShipped(shipped, root, builtins);
    if (CATALOG.some((m) => m.id === resolveId(id))) throw module();
    throw new UninstallRefusal('unknown', `unknown plugin \`${id}\``);
  }

  const installed = discoverPlugins(root);
  const target = installed.find((d) => d.pkg === pkg);
  const manifest = target && !('refusal' in target) ? target.manifest : null;
  const children = bundleChildIds(manifest, opts.config ?? CONFIG_FILE).map((childId) => {
    const childPkg = packageOfId(childId, root);
    return { id: childId, pkg: childPkg, label: labelOf(installed.find((d) => d.pkg === childPkg)) };
  });

  const leaving = new Set([pkg, ...children.flatMap((c) => (c.pkg ? [c.pkg] : []))]);
  const leavingIds = new Set([...(manifest ? [manifest.id] : []), ...children.map((c) => c.id)]);
  // A plugin shipped with Timon may require one that was installed, so those are asked too.
  const declared = new Set(requiring(leavingIds, discoverPlugins(root, builtins).flatMap((d) => ('refusal' in d ? [] : [d.manifest]))));
  const byPackage = installed
    .filter((d) => !leaving.has(d.pkg))
    .filter((d) => (!('refusal' in d) && d.manifest.contains.some((c) => leavingIds.has(c)))
      || dependenciesOf(d.dir).some((dependency) => leaving.has(dependency)))
    .map(idOf);
  const requiredBy = [...new Set([...byPackage, ...declared])];
  if (requiredBy.length) {
    throw required(id, requiredBy);
  }
  return { id: manifest?.id ?? pkg, pkg, label: labelOf(target), children: children.map(({ id: childId, label }) => ({ id: childId, label })) };
}
