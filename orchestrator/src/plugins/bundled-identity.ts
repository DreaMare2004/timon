/**
 * What a bundled module IS, in the same vocabulary as a third-party
 * manifest (`kind`, `slots`, `route`, `declares`).
 *
 * A bundled module has no `timon` field — its identity used to be inferred
 * from an empty slot list, which is always `behavior`. That is why the
 * gallery painted thirty identical "behavior (plugs into nothing)" cards.
 * This table is the missing half of the contract: the catalog decides who
 * boots, this file says what each one is on screen.
 *
 * `kind` stays in PLUGIN_KINDS (`behavior` included). The gallery translates
 * `behavior` to "Backend" — a host-only module, not a missing surface.
 */
import { BRAND } from '../brand.js';
import type { PluginKind } from './manifest.js';

export type SlotMode = 'single' | 'list' | 'keyed';

export type BundledIdentity = {
  kind: PluginKind[];
  slots: readonly string[];
  route: string | null;
  declares: Record<string, SlotMode>;
};

/**
 * Graft slots into native settings groups. Mirrors
 * `app/src/lib/plugin-host/settings-slots.ts` — do not slugify a group name
 * (`LLM fallback` is `settings.llmfallback`, never `llm-fallback`).
 */
const SETTINGS_GRAFT_DECLARES: Record<string, SlotMode> = {
  'settings.missions': 'list',
  'settings.llmfallback': 'list',
  'settings.localllm': 'list',
  'settings.resources': 'list',
  'settings.reaper': 'list',
  'settings.worktrees': 'list',
  'settings.permissions': 'list',
  'settings.wake': 'list',
  'settings.memoryinjection': 'list',
  'settings.memorycapture': 'list',
  'settings.memorysynthesis': 'list',
  'settings.memorypromotion': 'list',
  'settings.digest': 'list',
  'settings.scoring': 'list',
  'settings.dreaming': 'list',
  'settings.terminal': 'list',
  'settings.misc': 'list',
  'settings.infra': 'list',
  'settings.backlog': 'list',
  'settings.voice': 'list',
  'settings.backup': 'list',
  'settings.agenttrash': 'list',
  'settings.notifications': 'list',
  'settings.browser': 'list',
};

/**
 * Mirrors the app's `UI_LAYOUT_CHILD_SLOTS` (`app/src/lib/plugin-host/ui-layout.tsx`)
 * key for key; `bundled-identity.test.ts` reads that file and fails on drift.
 */
const LAYOUT_DECLARES: Record<string, SlotMode> = {
  page: 'keyed',
  'nav.item': 'list',
  // The foot of the nav (the Machines switcher, TODO #329).
  'nav.footer': 'list',
  'topbar.item': 'list',
  'cockpit.widget': 'list',
  'agents.view': 'keyed',
  'agents.canvas.style': 'keyed',
  'agents.action.menu': 'single',
  'agents.action': 'list',
  // The card a canvas node shows on hover or tap (single, the product's in fallback).
  'agents.node.card': 'single',
  'agents.workspace.selector': 'single',
  // Entries a plugin adds to a workspace's menu on the canvas (right click on its node).
  'agents.workspace.menu': 'list',
  // Lines a plugin adds to the help popup of `/agents` (the "?" button).
  'agents.help.item': 'list',
  'agents.left.widget': 'list',
  'agents.right.widget': 'list',
  // Agents/Bots action bar and onboarding's agent step (agent import, volet 7).
  'agents.toolbar': 'list',
  // Foot of the `/bots` rail and the menu of one agent (mirror of `UI_LAYOUT_CHILD_SLOTS`).
  'bots.rail.action': 'list',
  'agent.menu.item': 'list',
  'onboarding.agent': 'list',
  'chat.composer.action': 'list',
  'chat.message.action': 'list',
  'settings.section': 'keyed',
  'settings.connection.form': 'keyed',
  // Sections of the page of one provider (client API 16).
  'settings.provider.section': 'list',
  ...SETTINGS_GRAFT_DECLARES,
  'kanban.column': 'list',
  'kanban.todo.detail': 'list',
  'kanban.todo.badge': 'list',
  // Head of the MCP tab of Capabilities (the official connectors).
  'mcp.featured': 'list',
  // Above what Discover offers, under its head (API 42).
  'mcp.lead': 'list',
  // The built-in browser's chrome (TODO #461).
  'browser.toolbar': 'list',
  'browser.drawer': 'keyed',
  'browser.surface': 'list',
  'mission.card.action': 'list',
  'mission.card.badge': 'list',
  'sidebar.left.widget': 'list',
  'sidebar.right.widget': 'list',
  'chat.left.widget': 'list',
  'chat.right.widget': 'list',
  // The top bar's line of widgets (bell, quota ring). Mirrors the app's
  // `UI_LAYOUT_CHILD_SLOTS`; admission there also asks for a flat form.
  'topbar.widget': 'list',
  overlay: 'list',
  'island.content': 'list',
  // Speech-to-text engines, keyed by engine (`kind: dictation`, API 14, TODO #484).
  // Declared at boot: an engine registers long before anyone dictates.
  'dictation.engine': 'keyed',
  'voice.engine': 'keyed',
  'speech.engine': 'keyed',
  'call.bubble': 'single',
  'call.sphere.style': 'keyed',
};

const FALLBACK: BundledIdentity = {
  kind: ['behavior'],
  slots: [],
  route: null,
  declares: {},
};

function identity(
  kind: PluginKind | readonly PluginKind[],
  extra: Partial<Omit<BundledIdentity, 'kind'>> = {},
): BundledIdentity {
  return {
    kind: Array.isArray(kind) ? [...kind] : [kind],
    slots: extra.slots ?? [],
    route: extra.route ?? null,
    declares: extra.declares ?? {},
  };
}

const page = (route: string, slots: readonly string[] = ['nav.item']): BundledIdentity =>
  identity('page', { route, slots });

const widget = (slots: readonly string[] = ['cockpit.widget']): BundledIdentity =>
  identity('widget', { slots });

/**
 * One entry per catalogue id. A test locks the two lists together so a new
 * module cannot ship as a nameless `behavior` by omission.
 */
export const BUNDLED_IDENTITY: Readonly<Record<string, BundledIdentity>> = Object.freeze({
  '@timon/db': identity('behavior'),
  // Also the default occupant of the folder browser, the confirmation dialog and the notice card,
  // and the source of the product's own notices (`notices`).
  '@timon/settings': page('/settings', ['nav.item', 'settings.resources', 'directory.picker', 'confirm.dialog', 'notices', 'notices.card']),
  '@timon/http': page('/dashboard'),
  '@timon/users': identity('behavior'),
  // The shared pieces of the Plugins area are its own fallbacks.
  '@timon/plugins': page('/plugins', ['nav.item', 'plugins.tile', 'plugins.row', 'plugins.install', 'plugins.empty', 'plugins.bento', 'plugins.types', 'plugins.pro']),
  '@timon/secrets-vault': page('/secrets', ['nav.item', 'chat.secret']),
  // The layout also paints the cockpit clock.
  '@timon/ui-layout': identity(['layout', 'widget'], { slots: ['root', 'cockpit.widget'], declares: LAYOUT_DECLARES }),
  '@timon/ui-theme': identity('theme', { slots: ['theme', 'settings.section'] }),
  '@timon/backends': identity('behavior', { slots: ['settings.section', 'settings.provider.section', 'model.picker', 'providers.cli', 'providers.row'] }),
  // No chat card left: Files, Skills and MCP are the packages `files-widget`,
  // `skills-widget` and `mcp-widget` (TODO #356, #357), which still read the
  // routes served here.
  '@timon/agents': identity(['page', 'widget'], {
    route: '/agents',
    // `agent.mascot`: the meerkat, default occupant of the boot slot.
    // `agent.lookstyler`: its configurator, same footing.
    // `agent.folders`: an agent's or a project's extra folders, same footing.
    // `agents.view`: the canvas, the view `/agents` opens on.
    // `agents.node.card`: the card of a canvas node, its fallback occupant.
    // `items.*`: the card of the connectors and skills of the Plugins area.
    // `skills.*`: who receives a skill, and the agents it can be given to.
    slots: ['nav.item', 'cockpit.widget', 'settings.agenttrash', 'agent.mascot', 'agent.lookstyler', 'agent.folders', 'agents.view', 'agents.canvas.style', 'agents.action.menu', 'agents.workspace.selector', 'agents.node.card', 'items.tile', 'items.row', 'items.page', 'skills.recipients', 'skills.holders', 'connectors.access'],
  }),
  '@timon/missions': identity(['page', 'widget'], { route: '/missions', slots: ['nav.item', 'cockpit.widget', 'chat.media', 'chat.fence', 'chat.elicitation'] }),
  '@timon/web-app': identity('behavior'),
  // Its client half is a source of `notices`: a newer version and the end of this build, as one card;
  // and the default occupant of `updates.dialog`, the update window that card opens.
  '@timon/updates': identity('behavior', { slots: ['notices', 'updates.dialog'] }),
  // Its client half is the default occupant of a catalog card and of a plugin's page in the app.
  '@timon/marketplace': identity('behavior', { slots: ['marketplace.card', 'marketplace.page'] }),
});

export function bundledIdentity(id: string): BundledIdentity {
  return BUNDLED_IDENTITY[id] ?? FALLBACK;
}

/** Publisher shown on every bundled card. Third-party plugins carry their own. */
export const BUNDLED_AUTHOR = BRAND.displayName;
