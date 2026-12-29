/** Which shipped plugin an id or an npm name designates. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ResolvedBuiltin } from './builtin.js';
import { readManifest } from './manifest.js';

/** Manifest id of the built-in that `idOrPkg` names (id or npm name), if any. */
export function builtinNamed(idOrPkg: string, builtins: readonly ResolvedBuiltin[]): string | null {
  for (const b of builtins) {
    let id: string | null = null;
    try {
      const res = readManifest(JSON.parse(readFileSync(join(b.dir, 'package.json'), 'utf8')));
      if (res.ok) id = res.manifest.id;
    } catch { /* unreadable: still matched by its npm name below */ }
    if (b.pkg === idOrPkg || id === idOrPkg) return id ?? b.pkg;
  }
  return null;
}
