/** Puts back a shipped plugin the person removed (`removed-builtins.ts`). */
import { CONFIG_FILE } from '../config/load.js';
import { PLUGINS_DIR } from '../paths.js';
import { resolveBuiltins } from './builtin.js';
import { discoverPlugins } from './loader.js';
import { editSetting, removedBuiltins, type BuiltinOptions } from './removed-builtins.js';

export class RestoreRefusal extends Error {
  constructor(readonly code: 'unknown' | 'installed', message: string) {
    super(message);
    this.name = 'RestoreRefusal';
  }
}

/** Puts back a removed shipped plugin, switched on: asking for it again is asking for it to run. */
export function restoreBuiltin(idOrPkg: string, { root = PLUGINS_DIR, ...opts }: BuiltinOptions & { root?: string } = {}): string {
  const found = removedBuiltins(opts).find((b) => b.id === idOrPkg || b.pkg === idOrPkg);
  if (!found) throw new RestoreRefusal('unknown', `\`${idOrPkg}\` is not a removed plugin of Timon`);
  // Shipped plugins are read first: the installed copy would be shadowed without a word.
  if (discoverPlugins(root).some((d) => !('refusal' in d) && d.manifest.id === found.id)) {
    throw new RestoreRefusal('installed', `another copy of \`${found.id}\` is installed — remove it first`);
  }
  const offByDefault = (opts.builtins ?? resolveBuiltins()).find((b) => b.pkg === found.pkg)?.enabledByDefault === false;
  editSetting(found.id, opts.config ?? CONFIG_FILE, (setting) => {
    delete setting.removed;
    // `true` would also overrule what the machine lacks (`hostCapabilities`): only where it is what turns it on.
    if (offByDefault) setting.enabled = true;
    else delete setting.enabled;
  });
  return found.id;
}
