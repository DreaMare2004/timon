/**
 * Old module ids → namespaced `@timon/*` ids (plan §10.14).
 *
 * The rename changes a key the user has already written in their
 * `timon.config.json` (`"modules": { "grepai": false }`) and that a licence
 * file may name. Without an alias, a perfectly valid config would silently
 * stop disabling anything: the key would become dead,
 * nobody would see it, and the module believed to be off would run.
 *
 * The alias is a read, never a rewrite: the user's file is not
 * touched. A `timon module disable` writes the current id.
 */

/** Old id → current id. A test locks the values onto the catalogue. */
export const LEGACY_IDS: Readonly<Record<string, string>> = Object.freeze({
  'core-db': '@timon/db',
  'core-settings': '@timon/settings',
  'core-http': '@timon/http',
  'core-plugins': '@timon/plugins',
  'core-secrets': '@timon/secrets-vault',
  'ui-layout': '@timon/ui-layout',
  'core-backends': '@timon/backends',
  'core-agents': '@timon/agents',
  'core-missions': '@timon/missions',
  'core-projects': '@timon/projects',
  notifications: '@timon/notifications',
  'web-push': '@timon/web-push',
  memory: '@timon/memory',
  kanban: '@timon/kanban',
  'kanban-code': '@timon/kanban-code',
  routines: '@timon/routines',
  dreams: '@timon/dreams',
  'agent-chat': '@timon/agent-chat',
  'resources-guard': '@timon/resources-guard',
  vault: '@timon/vault',
  grepai: '@timon/grepai',
  'docker-supervision': '@timon/docker-supervision',
  'browser-embedded': '@timon/browser-embedded',
  'computer-use': '@timon/computer-use',
  'terminal-native': '@timon/terminal-native',
  'terminal-web': '@timon/terminal-web',
  'orchestrator-self': '@timon/orchestrator-self',
  'web-app': '@timon/web-app',
  telegram: '@timon/telegram',
  tts: '@timon/tts',
  'video-factory': '@timon/video-factory',
});

/**
 * Removed ids: the module has disappeared from the product, and nothing replaces it.
 *
 * `@timon/backlog` is the case in point: the "TO DO" notebook merged into
 * `@timon/kanban` (volet 2/4 of the Kanban work). It is NOT aliased to it: a
 * config carrying `"@timon/backlog": false` asked to switch off the notebook,
 * and translating it into `"@timon/kanban": false` would switch off the whole
 * board, a feature the user never targeted. A removed id therefore points to
 * nothing: it stays readable without being a silent dead key (`timon module
 * list` can name it as removed), and the planner ignores it as it ignores any
 * id it does not know.
 */
export const RETIRED_IDS: ReadonlySet<string> = new Set([
  '@timon/backlog',
  // The Google agenda left the public product until it is finished (06/11/2026,
  // tag `agenda-before-removal`). A config that had it on keeps loading: the key
  // names nothing, and nothing else is switched on or off in its place.
  'agenda',
  '@timon/agenda',
  'google-calendar',
  '@timon/google-calendar',
]);

/**
 * Modules that became removable packages: catalog id → plugin id.
 *
 * A config may still switch one off under `modules`, and a licence that fixes
 * the composition still names it by its module id. Both keep their meaning:
 * the loader reads the first as the plugin's own setting until the user writes
 * one under `plugins`, and holds the package to the second.
 */
export const PACKAGED_MODULES: Readonly<Record<string, string>> = Object.freeze({
  '@timon/chrome-extension': 'chrome-extension',
  '@timon/browser-embedded': 'browser-embedded',
  '@timon/projects': 'projects',
  '@timon/machines': 'machines',
  '@timon/notifications': 'notifications',
  '@timon/telemetry': 'telemetry',
  '@timon/triggers': 'triggers',
  '@timon/workflows': 'workflows',
  '@timon/google-connector': 'google-connector',
  '@timon/git': 'git',
  '@timon/kanban-code': 'kanban-code',
  '@timon/kanban': 'kanban',
  '@timon/agents-projects': 'agents-projects',
  '@timon/bots': 'bots',
  '@timon/computer-use': 'computer-use',
  '@timon/routines': 'routines',
  '@timon/mcp-apps': 'mcp-apps',
  '@timon/web-push': 'web-push',
  '@timon/ui-documents': 'ui-documents',
  '@timon/resources-guard': 'resources-guard',
  '@timon/telegram': 'telegram',
  '@timon/terminal-native': 'terminal-native',
  '@timon/grepai': 'grepai',
  '@timon/memory': 'memory',
  '@timon/dreams': 'dreams',
  '@timon/gpt-live': 'gpt-live',
  '@timon/company': 'company',
  '@timon/agent-chat': 'agent-chat',
  '@timon/files-widget': 'files-widget',
  '@timon/skills-widget': 'skills-widget',
  '@timon/mcp-widget': 'mcp-widget',
  '@timon/tts': 'tts',
  '@timon/terminal-web': 'terminal-web',
  '@timon/todo-outcomes': 'todo-outcomes',
  '@timon/browser-recording': 'browser-recording',
  '@timon/vault': 'vault',
  '@timon/orchestrator-self': 'orchestrator-self',
  '@timon/video-factory': 'video-factory',
  '@timon/browser-annotations': 'browser-annotations',
  '@timon/docker-supervision': 'docker-supervision',
});

/**
 * Pages a role may still name for a package that has another route since: the
 * Projects view of the Agents page was listed under its address there, a query
 * the route of a manifest cannot carry.
 */
export const FORMER_PACKAGE_PAGES: Readonly<Record<string, string>> = Object.freeze({
  'agents-projects': '/agents?view=projects',
});

/**
 * Pages that opened a module by its route and open the card it became: a role
 * holding `page:/projects` saw the Projects card, though the page itself is the
 * Projects view of the Agents page, another package.
 */
export const FORMER_PACKAGE_ROUTES: Readonly<Record<string, string>> = Object.freeze({
  projects: '/projects',
});

/** Packages shipped switched off: only there does `true` say more than a plugin's own default. */
const OFF_BY_DEFAULT: ReadonlySet<string> = new Set(['@timon/machines', '@timon/telegram']);

/**
 * Those of them a licence sells one by one (`licensed` in the catalog), by
 * their former id: a licence that names its modules must name them. Written
 * here and not in the manifest, which is a file of the package.
 */
export const SOLD_PACKAGES: readonly string[] = Object.freeze(['@timon/dreams', '@timon/kanban-code', '@timon/machines']);

/** The catalog id a plugin had while it was a module, `null` for any other. */
export function formerModuleId(pluginId: string): string | null {
  return Object.keys(PACKAGED_MODULES).find((id) => PACKAGED_MODULES[id] === pluginId) ?? null;
}

/** Modules that showed nothing until their `ui` option said `true`: as packages they ship switched off, and that option is what turns them on. */
const HIDDEN_WITHOUT_UI: ReadonlySet<string> = new Set(['@timon/company']);

/** What `modules` still says of the packages that left the catalog, as `plugins` would. */
export function packagedSettings(modules: Readonly<Record<string, unknown>>): Record<string, unknown> {
  const table = canonicalizeIds({ ...modules });
  return Object.fromEntries(Object.entries(PACKAGED_MODULES).flatMap(([module, plugin]) => {
    let value = table[module];
    if (HIDDEN_WITHOUT_UI.has(module) && typeof value === 'object' && value !== null && !Array.isArray(value)) {
      value = { ...value, enabled: (value as { ui?: unknown }).ui === true && (value as { enabled?: unknown }).enabled !== false };
    }
    // `true` and `auto` ask for what a plugin does by default, unless that is to stay off.
    return value === false || (value === true && OFF_BY_DEFAULT.has(module)) || (typeof value === 'object' && value !== null) ? [[plugin, value]] : [];
  }));
}

/** True if the id named a module the product no longer ships. */
export function isRetiredModuleId(id: string): boolean {
  return RETIRED_IDS.has(id);
}

/**
 * Current id of a module. An unknown id is returned as is: that is the case of a
 * third-party plugin, which this table does not have to know, and of a removed id,
 * which no longer names anything to translate.
 */
export function canonicalModuleId(id: string): string {
  return LEGACY_IDS[id] ?? id;
}

/**
 * Reindexes a `{ id: value }` table onto the current ids.
 *
 * The current id wins when both forms coexist: a config carrying
 * both `grepai` (legacy) and `@timon/grepai` (written since) must obey the
 * user's latest decision, not the trace of the old one.
 */
export function canonicalizeIds<T>(table: Record<string, T>): Record<string, T> {
  const out: Record<string, T> = {};
  for (const [key, value] of Object.entries(table)) {
    const canonical = canonicalModuleId(key);
    if (canonical !== key && Object.prototype.hasOwnProperty.call(table, canonical)) continue;
    out[canonical] = value;
  }
  return out;
}
