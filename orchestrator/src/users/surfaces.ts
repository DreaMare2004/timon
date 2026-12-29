/**
 * Surface permissions (`docs/MULTI-USER.md` §4 and §7): `page:/kanban`,
 * `plugin:acme-crm`, `widget:dreams`, `theme:*`, `layout:*`, `nav:projects`.
 *
 * The kernel's `/api/capabilities` payload is the machine's truth (modules
 * running, host caps). This file is the per-viewer curtain: a surface the
 * caller cannot see is stripped before the JSON leaves, and the same check
 * hides the gallery, the client bundle, and the SSE echo. Hiding only in
 * the React tree would leave the data on the wire.
 *
 * Consume the M.2 evaluator (`userAllows` / `grantsAllow`). Do not
 * reimplement wildcards here.
 *
 * Historical: no viewer (empty users table, jobs) is unrestricted — the
 * product behaved as if everyone could see every surface. Superadmin (and
 * the daemon-token) carries `*` and so does a grant of `*` itself
 * (Administration preset).
 */
import { FORMER_PACKAGE_PAGES, FORMER_PACKAGE_ROUTES, formerModuleId } from '../kernel/legacy-ids.js';
import { BUNDLED_IDENTITY } from '../plugins/bundled-identity.js';
import type { PluginPublic } from '../plugins/public.js';
import { explainGrantsAll, userAllows } from './permissions.js';
import type { DbViewer } from './owned.js';

/**
 * Native Next routes that have no `bundled-identity` `route` — owned by no
 * plugin, so the permission catalogue keeps them in the core family view
 * rather than grouping them under a plugin card (`permission-catalog.ts`).
 */
export const EXTRA_PAGES = [
  '/',
  '/chat',
  '/multichat',
  '/messages',
  '/skills',
  '/mcp',
  '/pipelines',
  '/edit',
  '/events',
  '/license',
  // The Triggers page, under its former address: a role written for it still opens that page, with or without the `routines` package.
  '/routines',
] as const;

export type SurfacesView =
  | { all: true }
  | {
      all?: false;
      pages: string[];
      widgets: string[];
      nav: string[];
      plugins: string[];
      themes: string[];
      layouts: string[];
    };

export function shortPluginId(id: string): string {
  const slash = id.lastIndexOf('/');
  return slash >= 0 ? id.slice(slash + 1) : id;
}

export function navSlug(href: string): string {
  if (href === '/') return 'home';
  const trimmed = href.replace(/^\//, '');
  const first = trimmed.split('/')[0];
  return first && first.length > 0 ? first : 'home';
}

export function viewerSurfacesUnrestricted(viewer: DbViewer | null | undefined): boolean {
  if (!viewer) return true;
  if (viewer.isSuperadmin) return true;
  return userAllows({ is_superadmin: false }, viewer.permissions ?? [], '*');
}

export function viewerAllows(viewer: DbViewer | null | undefined, permission: string): boolean {
  if (!viewer) return true;
  return userAllows(
    { is_superadmin: viewer.isSuperadmin },
    viewer.permissions ?? [],
    permission,
  );
}

/**
 * `plugin:<id>`. A module that became a package kept the roles written for the
 * module: they name it by its former id, and nobody rewrites a role by hand
 * because a feature moved into a package.
 */
function viewerAllowsPlugin(viewer: DbViewer | null | undefined, id: string): boolean {
  if (viewerAllows(viewer, `plugin:${id}`)) return true;
  const former = formerModuleId(id);
  return former !== null && viewerAllows(viewer, `plugin:${former}`);
}

/** Its surfaces open it one by one, as for the modules it was one of. */
const opensBySurface = (plugin: Pick<PluginPublic, 'id' | 'source'>): boolean =>
  plugin.source === 'bundled' || formerModuleId(plugin.id) !== null;

/**
 * Pages a package paints beside the `route` of its manifest, by plugin id: the
 * Triggers page had another address, and the routines keep it while the
 * triggers are off. A role written for one of them must receive that code.
 */
const ALSO_PAINTS: Readonly<Record<string, readonly string[]>> = {
  triggers: ['/routines'],
  routines: ['/routines', '/triggers'],
};

const opensPaintedPage = (viewer: DbViewer | null | undefined, id: string): boolean => (ALSO_PAINTS[id] ?? [])
  .some((page) => viewerAllows(viewer, `page:${page}`) || viewerAllows(viewer, `nav:${navSlug(page)}`));

/** The route its module had, for a package that has none: the page grant alone, never the menu's. */
const opensByFormerRoute = (viewer: DbViewer | null | undefined, id: string): boolean => {
  const route = FORMER_PACKAGE_ROUTES[id];
  return route !== undefined && viewerAllows(viewer, `page:${route}`);
};

/** What `kinds` says of a package that only paints lines on the projects (see `thirdPartyAssetVisible`). */
export const PROJECT_LINE = 'project.signal';

/** Its one surface is the state line of the projects. With a card besides, the card's own grant decides. */
export const paintsOnlyProjectLines = (slots: readonly string[]): boolean =>
  slots.includes(PROJECT_LINE) && !slots.some((slot) => slot.endsWith('.widget'));

/**
 * The line a former module paints on the projects shows to whoever sees the
 * projects, as it did while the app carried it; `widget:<short>` is the grant
 * the role editor offered for it then.
 */
const seesProjectLines = (viewer: DbViewer | null | undefined, short: string): boolean =>
  ['page:/agents', 'projects:manage', `widget:${short}`].some((grant) => viewerAllows(viewer, grant));

/** What `kinds` says of a package that paints a view of the Agents page (see `thirdPartyAssetVisible`). */
export const AGENTS_VIEW = 'agents.view';

/**
 * The view a former module paints on the Agents page shows to whoever sees
 * that page, as it did while the app carried it, and to the roles that name
 * the view alone. It opens the view, never the rest of the package.
 */
const seesAgentsView = (viewer: DbViewer | null | undefined, id: string): boolean => {
  const former = FORMER_PACKAGE_PAGES[id];
  return viewerAllows(viewer, 'page:/agents') || (former !== undefined && viewerAllows(viewer, `page:${former}`));
};

/**
 * A third-party plugin is visible with `plugin:<id>` (or `plugin:*` / `*`),
 * or — when it is a `kind: theme` / `kind: layout` — with the matching
 * `theme:<short>` / `layout:<short>` grant. That is the
 * assumed consequence of deny-by-default: a freshly installed package stays
 * invisible until a role carries one of the two. Bundled UI modules can
 * also be opened by any surface they declare (`page:/kanban`,
 * `widget:dreams`, `nav:projects`, `theme:<id>`).
 */
export function pluginVisible(plugin: PluginPublic, viewer: DbViewer | null | undefined): boolean {
  return pluginGranted(plugin, viewer) || (formerModuleId(plugin.id) !== null && plugin.slots.includes(AGENTS_VIEW) && seesAgentsView(viewer, plugin.id));
}

/** The same without the view it lends to a page: what the interface reads as "this role has the plugin", its own page included. */
function pluginGranted(plugin: PluginPublic, viewer: DbViewer | null | undefined): boolean {
  if (viewerSurfacesUnrestricted(viewer)) return true;
  if (viewerAllowsPlugin(viewer, plugin.id)) return true;
  const short = shortPluginId(plugin.id);
  // Chrome surface grants cross the bundled line (`docs/MULTI-THEME.md`
  // §3.3): a role allowed to wear a third-party theme or layout must see it
  // in the gallery and receive its client half. The grant opens THAT chrome
  // only; other surfaces from the same package stay behind `plugin:<id>`.
  if (plugin.kind.includes('theme') && viewerAllows(viewer, `theme:${short}`)) return true;
  if (plugin.kind.includes('layout') && viewerAllows(viewer, `layout:${short}`)) return true;
  if (!opensBySurface(plugin)) return false;
  if (opensPaintedPage(viewer, plugin.id) || opensByFormerRoute(viewer, plugin.id)) return true;
  if (plugin.route && viewerAllows(viewer, `page:${plugin.route}`)) return true;
  if (plugin.kind.includes('widget') && viewerAllows(viewer, `widget:${short}`)) return true;
  if (formerModuleId(plugin.id) !== null && paintsOnlyProjectLines(plugin.slots) && seesProjectLines(viewer, short)) return true;
  if (plugin.kind.includes('theme') && viewerAllows(viewer, `theme:${short}`)) return true;
  if (plugin.slots.includes('nav.item')) {
    const slug = plugin.route ? navSlug(plugin.route) : short;
    if (viewerAllows(viewer, `nav:${slug}`)) return true;
  }
  return false;
}

/**
 * Packages that carry a feature an action already opened while the daemon and
 * the app held it: the voice of a call, for whoever may start a mission. By
 * plugin id, and only for the package of the release (`releasePackageOpens`).
 */
const OPENED_BY_ACTION: Readonly<Record<string, string>> = Object.freeze({
  call: 'missions:spawn',
  'gpt-live': 'missions:spawn',
});

/**
 * Whether an action opens this package without `plugin:<id>`. Three doors ask,
 * and no other: its line in the gallery (`filterGallery`), its browser half
 * (`bundles.ts`) and its own router (`context.ts`), whose routes keep their own
 * checks. Not its pages, its settings nor its card's art.
 *
 * `shipped`: the release vouches for its files (`builtin.ts`), as the loader
 * established it. Neither the id nor anything the manifest says proves it: an
 * installed package that takes one of these ids gets nothing here. A role that
 * refuses the plugin, by name or with every plugin, keeps refusing it.
 */
export function releasePackageOpens(
  viewer: DbViewer | null | undefined,
  { id, shipped }: { id: string; shipped: boolean },
): boolean {
  const action = Object.hasOwn(OPENED_BY_ACTION, id) ? OPENED_BY_ACTION[id] : undefined;
  if (!shipped || action === undefined || !viewer) return false;
  const former = formerModuleId(id);
  const names = [`plugin:${id}`, ...(former === null ? [] : [`plugin:${former}`])];
  if (!viewer.isSuperadmin && explainGrantsAll(viewer.permissions ?? [], names).some(({ deniedBy }) => deniedBy.length > 0)) return false;
  return viewerAllows(viewer, action);
}

export function filterGallery(
  plugins: readonly PluginPublic[],
  viewer: DbViewer | null | undefined,
): PluginPublic[] {
  if (viewerSurfacesUnrestricted(viewer)) return [...plugins];
  return plugins.filter((plugin) => pluginVisible(plugin, viewer)
    || releasePackageOpens(viewer, { id: plugin.id, shipped: plugin.client?.shipped === true }));
}

export function declaredPages(plugins: readonly PluginPublic[] = []): string[] {
  const pages = new Set<string>(EXTRA_PAGES);
  for (const identity of Object.values(BUNDLED_IDENTITY)) {
    if (identity.route) pages.add(identity.route);
  }
  for (const plugin of plugins) {
    if (plugin.route) pages.add(plugin.route);
    const former = FORMER_PACKAGE_PAGES[plugin.id];
    if (former) pages.add(former);
  }
  return [...pages].sort();
}

export function surfacesForViewer(
  viewer: DbViewer | null | undefined,
  plugins: readonly PluginPublic[] = [],
): SurfacesView {
  if (viewerSurfacesUnrestricted(viewer)) return { all: true };

  const pages = new Set<string>();
  const widgets = new Set<string>();
  const nav = new Set<string>();
  const pluginIds = new Set<string>();
  const themes = new Set<string>();
  const layouts = new Set<string>();

  for (const page of declaredPages(plugins)) {
    if (viewerAllows(viewer, `page:${page}`)) pages.add(page);
    const slug = navSlug(page);
    if (viewerAllows(viewer, `nav:${slug}`) || viewerAllows(viewer, `page:${page}`)) {
      nav.add(slug);
    }
  }

  for (const plugin of plugins) {
    if (pluginGranted(plugin, viewer)) {
      pluginIds.add(plugin.id);
      // The interface still asks by the former id where a surface of its own leads to the package.
      const former = formerModuleId(plugin.id);
      if (former) pluginIds.add(former);
    }
    if (opensBySurface(plugin)) {
      if (plugin.route && viewerAllows(viewer, `page:${plugin.route}`)) pages.add(plugin.route);
      const short = shortPluginId(plugin.id);
      if (plugin.kind.includes('widget') && viewerAllows(viewer, `widget:${short}`)) {
        widgets.add(short);
      }
      if (plugin.kind.includes('theme') && viewerAllows(viewer, `theme:${short}`)) {
        themes.add(short);
      }
      if (plugin.kind.includes('layout') && viewerAllows(viewer, `layout:${short}`)) {
        layouts.add(short);
      }
    } else {
      // Third-party pages only join the list when the whole package is
      // granted — otherwise `/api/capabilities` would advertise a route
      // whose client.js we refuse to serve. `plugin:<id>` is that grant;
      // A chrome grant alone contributes its theme/layout and nothing else.
      const whole = viewerAllows(viewer, `plugin:${plugin.id}`);
      const short = shortPluginId(plugin.id);
      if (whole && plugin.route) pages.add(plugin.route);
      if (whole && plugin.kind.includes('widget')) widgets.add(short);
      if (plugin.kind.includes('theme') && pluginVisible(plugin, viewer)) themes.add(short);
      if (plugin.kind.includes('layout') && pluginVisible(plugin, viewer)) layouts.add(short);
    }
  }

  return {
    pages: [...pages].sort(),
    widgets: [...widgets].sort(),
    nav: [...nav].sort(),
    plugins: [...pluginIds].sort(),
    themes: [...themes].sort(),
    layouts: [...layouts].sort(),
  };
}

/**
 * Pages no grant takes away: the account's own business. Mirror of
 * `SELF_SERVICE_PAGES` in `app/src/lib/capabilities.ts`, absent from the
 * permission catalogue on purpose.
 */
export const SELF_SERVICE_PAGES: readonly string[] = ['/profile'];

/**
 * Whether the app's page gate (`isPageSurfaceAllowed`) opens `path` for this
 * viewer. Same inputs as `/api/capabilities`, so a daemon-side listing never
 * offers a page the browser then paints as forbidden.
 */
export function pageOpenerFor(
  viewer: DbViewer | null | undefined,
  plugins: readonly PluginPublic[] = [],
): (path: string) => boolean {
  const surfaces = surfacesForViewer(viewer, plugins);
  const pages = surfaces.all === true ? null : new Set(surfaces.pages);
  return (path) => SELF_SERVICE_PAGES.includes(path) || pages === null || pages.has(path);
}

export function attachSurfaces<T extends object>(
  payload: T,
  viewer: DbViewer | null | undefined,
  plugins: readonly PluginPublic[] = [],
): T & { surfaces: SurfacesView } {
  return { ...payload, surfaces: surfacesForViewer(viewer, plugins) };
}

/**
 * The whole of a third-party package: its host API (`ctx.router`), and every
 * surface it declares. `plugin:<id>` (or `plugin:*` / `*`) is the only grant
 * that opens it — deny-by-default, 404 rather than 403 so a hidden plugin
 * does not confirm its existence. (`releasePackageOpens` is asked beside it for
 * the router of two packages of the release, never here.)
 *
 * Chrome surface grants are deliberately NOT accepted here. They name a
 * theme or layout, not a package: a role allowed to wear third-party chrome
 * gets the browser half that paints it (`thirdPartyAssetVisible`) and nothing
 * else. Deciding from the id alone would also trust a permission string the catalogue never
 * minted — a hand-typed `layout:acme-crm` on a `kind: widget` package would
 * open its API.
 */
export function thirdPartyPluginVisible(
  viewer: DbViewer | null | undefined,
  id: string,
): boolean {
  if (viewerSurfacesUnrestricted(viewer)) return true;
  return viewerAllowsPlugin(viewer, id);
}

/**
 * Third-party browser half (`client.js`) and gallery art (`cover`,
 * `still/<n>`): `plugin:<id>`, or a matching chrome surface grant when the
 * resolved package kind really contains `theme` / `layout`
 * (`docs/MULTI-THEME.md` §3.3).
 *
 * `kinds` is the resolved identity of that id (its `kind`, `page:<route>` for the page it has,
 * `PROJECT_LINE` for a package that only paints lines on the projects, `AGENTS_VIEW` for one that
 * paints a view of the Agents page), read from the loader at the
 * route (`plugins-bundled/plugins/routes.ts`), never inferred from the
 * permission. An id the loader does not know yields an empty list, which
 * falls back to the strict `plugin:<id>` curtain — absence of kind is never
 * a grant.
 *
 * Third-party ids carry no scope (`manifest.ts` forbids `/`), so the short id
 * is the id; `shortPluginId` is applied anyway to mirror the catalogue.
 */
export function thirdPartyAssetVisible(
  viewer: DbViewer | null | undefined,
  id: string,
  kinds: readonly string[] = [],
): boolean {
  if (thirdPartyPluginVisible(viewer, id)) return true;
  const short = shortPluginId(id);
  if (kinds.includes('theme') && viewerAllows(viewer, `theme:${short}`)) return true;
  if (kinds.includes('layout') && viewerAllows(viewer, `layout:${short}`)) return true;
  // The card of a former module opens on its own; its page needs its code just as much.
  if (formerModuleId(id) !== null) {
    if (kinds.includes('widget') && viewerAllows(viewer, `widget:${short}`)) return true;
    if (kinds.includes(PROJECT_LINE) && seesProjectLines(viewer, short)) return true;
    if (kinds.includes(AGENTS_VIEW) && seesAgentsView(viewer, id)) return true;
    if (opensPaintedPage(viewer, id) || opensByFormerRoute(viewer, id)) return true;
    const routes = kinds.filter((entry) => entry.startsWith('page:'));
    // Its menu entry is painted by the same code.
    if (routes.some((entry) => viewerAllows(viewer, entry) || viewerAllows(viewer, `nav:${navSlug(entry.slice('page:'.length))}`))) return true;
  }
  return false;
}

export type ChromeNature = 'theme' | 'layout';

/**
 * Whether this viewer may *choose* a theme or layout plugin (T.7 / MULTI-THEME.md §3.1).
 *
 * Superadmin / `*` / first-run: yes. Otherwise `plugin:<id>`, or the surface
 * grant (`theme:<short>` / `layout:<short>`). Refusal at PUT is 404, not 403:
 * a hidden third-party package must not confirm it exists (M.4).
 */
export function viewerMayChooseChrome(
  viewer: DbViewer | null | undefined,
  plugin: PluginPublic,
  nature: ChromeNature,
): boolean {
  if (viewerSurfacesUnrestricted(viewer)) return true;
  if (viewerAllowsPlugin(viewer, plugin.id)) return true;
  const short = shortPluginId(plugin.id);
  return nature === 'theme'
    ? viewerAllows(viewer, `theme:${short}`)
    : viewerAllows(viewer, `layout:${short}`);
}

/**
 * Resolve a PUT `/api/prefs` `theme` / `layout` value against the gallery.
 * Unknown, inactive, wrong kind, or not granted → `null` (HTTP 404).
 */
export function resolveChromeChoice(
  plugins: readonly PluginPublic[],
  viewer: DbViewer | null | undefined,
  id: unknown,
  nature: ChromeNature,
): PluginPublic | null {
  if (typeof id !== 'string' || !id) return null;
  const plugin = plugins.find((row) => row.id === id);
  if (!plugin || plugin.state !== 'active') return null;
  if (!plugin.kind.includes(nature)) return null;
  if (!viewerMayChooseChrome(viewer, plugin, nature)) return null;
  return plugin;
}
