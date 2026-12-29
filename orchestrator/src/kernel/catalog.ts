/**
 * Catalogue of the bundled modules — the list, and nothing else.
 *
 * In a file of its own rather than in `boot.ts` because
 * `/api/capabilities` (served by `@timon/http`) must read it: having it in
 * `boot.ts` would create the cycle `@timon/http` → boot → `@timon/http`.
 */
import type { ModuleDescriptor } from './registry.js';

/**
 * Catalogue of the bundled modules, in the order of §3.4 of the plan.
 *
 * This order is purely documentary: Cordis mounts the entries in parallel
 * and the real order comes from the `inject`s. Keeping it aligned with the plan simply
 * makes the list readable next to it.
 */
export const CATALOG: readonly ModuleDescriptor[] = [
  { id: '@timon/db', name: './plugins-bundled/db/index.js', tier: 'core' },
  { id: '@timon/settings', name: './plugins-bundled/settings/index.js', tier: 'core' },
  { id: '@timon/http', name: './plugins-bundled/http/index.js', tier: 'core' },
  // The person's own account, sessions and login: not negotiable (the maintainer, 05/11/2026).
  { id: '@timon/users', name: './plugins-bundled/users/index.js', tier: 'core' },
  { id: '@timon/plugins', name: './plugins-bundled/plugins/index.js', tier: 'core' },
  { id: '@timon/secrets-vault', name: './plugins-bundled/secrets-vault/index.js', tier: 'opt' },
  { id: '@timon/ui-layout', name: './plugins-bundled/ui-layout/client.js', tier: 'std', clientOnly: true },
  { id: '@timon/ui-theme', name: './plugins-bundled/ui-theme/client.js', tier: 'std', clientOnly: true },
  { id: '@timon/backends', name: './plugins-bundled/backends/index.js', tier: 'core' },
  { id: '@timon/agents', name: './plugins-bundled/agents/index.js', tier: 'core' },
  { id: '@timon/missions', name: './plugins-bundled/missions/index.js', tier: 'core' },
  { id: '@timon/web-app', name: './plugins-bundled/web-app/index.js', tier: 'std' },
  // Whether a newer Timon is published (docs/AUTO-UPDATE.md); TIMON_UPDATES_CHECK turns the request off.
  { id: '@timon/updates', name: './plugins-bundled/updates/index.js', tier: 'std' },
  // The online plugin catalog (docs/MARKETPLACE-CDC.md §6.1): off, nothing contacts the site.
  { id: '@timon/marketplace', name: './plugins-bundled/marketplace/index.js', tier: 'std' },
];

/**
 * The socle: the modules that never become removable packages. Without one of
 * them Timon cannot run, cannot put a removed package back (`marketplace`),
 * cannot repair itself (`updates`) or loses the keys the packages rely on
 * (`secrets-vault`). Every other module of the catalog is meant to leave it for
 * a package. This is about removal only: what can be switched off is `tier`.
 */
export const SOCLE_MODULES: readonly string[] = [
  '@timon/db', '@timon/settings', '@timon/http', '@timon/users', '@timon/plugins',
  '@timon/backends', '@timon/agents', '@timon/missions',
  '@timon/marketplace', '@timon/updates', '@timon/secrets-vault',
];
