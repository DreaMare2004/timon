/**
 * The system API: what a package signed by Timon may reach of the daemon,
 * beyond the plugin SDK (`ctx.timon`).
 *
 * The SDK is a promise made to every author, so it only opens what a stranger's
 * plugin may hold. A feature of Timon that ships as a removable package needs
 * more (its historical routes, the missions, the browser), and the daemon must
 * not import that package to give it. So the package names AREAS in its
 * manifest (`system`), and receives each one as a short list of functions.
 *
 * Three rules:
 *  - an area is a file of this folder, registered below, that lists by hand
 *    what it opens: `index.test.ts` pins the names, so opening one is a change
 *    somebody reads;
 *  - an area is granted to a package by who vouches for it, never by what its
 *    manifest says: the verified release for a shipped one, a key flagged
 *    `system` for an installed one (`systemAccess`). The marketplace key and the
 *    key that also signs third-party packages do not carry the flag;
 *  - nothing here is part of the SDK. A signed package follows Timon's version
 *    with `requires`.
 *
 * Areas are imported when a package asks for them: this file stays free of the
 * daemon's modules, so the loader can import it without a cycle.
 */
import type { Context } from '@deepseek-ai/cordis';
import type { PluginPublicKey } from '../plugins/pubkey.js';

/** Who holds an area: what it registers leaves when `ctx` unloads. */
export type SystemScope = {
  pluginId: string;
  /** The daemon's root context, where the kernel services live. */
  root: Context;
  /** The package's own fiber. */
  ctx: Context;
};

type SystemArea = { open(scope: SystemScope): object };

const AREAS = {
  agents: () => import('./agents.js'),
  automations: () => import('./automations.js'),
  backends: () => import('./backends.js'),
  browser: () => import('./browser.js'),
  'browser-annotations': () => import('./browser-annotations.js'),
  'browser-recordings': () => import('./browser-recordings.js'),
  chrome: () => import('./chrome.js'),
  code: () => import('./code.js'),
  computer: () => import('./computer.js'),
  database: () => import('./database.js'),
  documents: () => import('./documents.js'),
  dreams: () => import('./dreams.js'),
  events: () => import('./events.js'),
  forge: () => import('./forge.js'),
  git: () => import('./git.js'),
  google: () => import('./google.js'),
  host: () => import('./host.js'),
  http: () => import('./http.js'),
  identity: () => import('./identity.js'),
  kanban: () => import('./kanban.js'),
  kit: () => import('./kit.js'),
  machines: () => import('./machines.js'),
  mcp: () => import('./mcp.js'),
  memory: () => import('./memory.js'),
  missions: () => import('./missions.js'),
  notifications: () => import('./notifications.js'),
  oauth: () => import('./oauth.js'),
  projects: () => import('./projects.js'),
  proposals: () => import('./proposals.js'),
  push: () => import('./push.js'),
  resources: () => import('./resources.js'),
  routines: () => import('./routines.js'),
  secrets: () => import('./secrets.js'),
  service: () => import('./service.js'),
  settings: () => import('./settings.js'),
  speech: () => import('./speech.js'),
  telemetry: () => import('./telemetry.js'),
  terminal: () => import('./terminal.js'),
  todos: () => import('./todos.js'),
  triggers: () => import('./triggers.js'),
  upkeep: () => import('./upkeep.js'),
  vault: () => import('./vault.js'),
  voice: () => import('./voice.js'),
  workers: () => import('./workers.js'),
  workflows: () => import('./workflows.js'),
} satisfies Record<string, () => Promise<SystemArea>>;

export type SystemAreaName = keyof typeof AREAS;

/** What `ctx.timon` holds for a package that names every area; a package types its own with `Pick`. */
export type SystemApi = { [K in SystemAreaName]: ReturnType<Awaited<ReturnType<(typeof AREAS)[K]>>['open']> };

export const SYSTEM_AREAS = Object.keys(AREAS) as SystemAreaName[];

const isArea = (name: string): name is SystemAreaName => Object.hasOwn(AREAS, name);

/** Whether a package may hold the system API at all. */
export function systemAccess(vouched: { shipped: boolean; keyId: string | null }, keys: readonly PluginPublicKey[]): boolean {
  if (vouched.shipped) return true;
  const key = vouched.keyId === null ? undefined : keys.find((candidate) => candidate.keyId === vouched.keyId);
  // A marketplace key signs what strangers publish: it never opens the daemon, whatever else it is flagged.
  return key?.system === true && key.marketplace !== true;
}

/** Why a package that asks for `areas` is refused, or `null`. */
export function systemRefusal(id: string, areas: readonly string[] | undefined, access: boolean): string | null {
  if (!areas?.length) return null;
  if (!access) return `plugin \`${id}\` asks for the system API, which is reserved for packages signed by Timon`;
  const unknown = areas.filter((name) => !isArea(name));
  return unknown.length ? `plugin \`${id}\` asks for system areas this version of Timon does not have: ${unknown.join(', ')}` : null;
}

/** Imports the areas a package was granted; `open` then binds them to its fiber. */
export async function loadSystemAreas(areas: readonly string[]): Promise<{ open(scope: SystemScope): Partial<SystemApi> }> {
  const loaded = await Promise.all(areas.filter(isArea).map(async (name) => [name, (await AREAS[name]()) as SystemArea] as const));
  return { open: (scope) => Object.freeze(Object.fromEntries(loaded.map(([name, area]) => [name, Object.freeze(area.open(scope))]))) };
}
