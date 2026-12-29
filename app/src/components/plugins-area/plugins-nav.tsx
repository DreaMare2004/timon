'use client';

/**
 * The navigation of the area, the same everywhere: views, what a plugin or a
 * connector is for (where a skill comes from, on skills), then the install of a
 * file. What else can be added, and the modules, are reached from their pages.
 */
import type { ReactElement } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import {
  Activity, AudioLines, Blocks, Briefcase, CodeXml, Compass, CreditCard, Database, FolderGit2, Globe,
  Megaphone, MessageCircle, Package, PackageCheck, Palette, PenLine, Telescope, Users, Workflow, type LucideIcon,
} from 'lucide-react';
import { t } from '@/lib/i18n';
import { domainCounts, type BrowseDomain } from '@/lib/plugin-browse';
import {
  browseHref, browseState, CONNECTORS_CONNECTED, CONNECTORS_HOME, connectorsLocation, listHref, PLUGINS_HOME,
  PLUGINS_INSTALLED, pluginsLocation, SKILL_ORIGINS, SKILLS_HOME, skillsLocation, skillsOriginHref, spaceOfPath,
  type SkillOrigin,
} from '@/lib/plugins-routes';
import { usePluginsArea } from './area-data';
import { useBrowseEntries, useSpaceRights } from './browse';
import { useInstallFile } from './install-entry';
import { proEntry } from './pro-entry';
import { ownConnectors } from './connectors/source';
import { originLabel } from './skills/source';
import { useAreaSources } from './sources';
import { SpaceNav, type SpaceEntry, type SpaceGesture, type SpaceModel } from './space-nav';

const ORIGIN_ICONS: Record<SkillOrigin, LucideIcon> = {
  timon: Package,
  global: Globe,
  project: FolderGit2,
  plugin: Blocks,
};

const DOMAIN_ICONS: Record<BrowseDomain, LucideIcon> = {
  communication: MessageCircle,
  development: CodeXml,
  publishing: PenLine,
  agents: Users,
  voice: AudioLines,
  monitoring: Activity,
  productivity: Briefcase,
  data: Database,
  design: Palette,
  payments: CreditCard,
  marketing: Megaphone,
  research: Telescope,
  automation: Workflow,
  other: Blocks,
};

/** The column's navigation. */
export function PluginsNav(): ReactElement {
  const install = useInstallFile();
  return (
    <>
      <SpaceNav model={usePluginsNav(install.gesture)} />
      {install.dialog}
    </>
  );
}

export function usePluginsNav(installFile: SpaceGesture | null): SpaceModel {
  const pathname = usePathname();
  const params = useSearchParams();
  const rights = useSpaceRights();
  const { installed, views, catalogOn } = usePluginsArea();
  const sources = useAreaSources();
  const connectors = sources.connectors.items;
  const skills = sources.skills;
  const entries = useBrowseEntries();

  const space = spaceOfPath(pathname);
  const plugins = pluginsLocation(pathname);
  const mcp = connectorsLocation(pathname);
  const skill = skillsLocation(pathname);
  const updates = rights.plugins ? views.filter((view) => view.update).length : 0;
  // As on the "My connectors" tab: a failure of Claude's is nothing to fix here.
  const waiting = rights.connectors ? ownConnectors(connectors).toFix.length : 0;
  const onDiscover = space === 'skills' ? skill.view === 'home'
    : space === 'connectors' ? mcp.view === 'home' : plugins.view === 'home';
  // With the module off, the area's home is the installed list. The modules are
  // reached from that list: their page lights it.
  const onInstalled = space === 'connectors'
    ? mcp.view === 'connected'
    : space === 'plugins' && (plugins.view === 'installed' || plugins.view === 'modules'
      || (plugins.view === 'home' && installed !== null && !catalogOn));
  // An item's page lights the domain it sits in.
  const domain = space === 'connectors' && mcp.view === 'item'
    ? entries.find((entry) => entry.key === `connector:${mcp.id}`)?.domain ?? null
    : space === 'plugins' && plugins.view === 'plugin'
      ? entries.find((entry) => entry.key === `plugin:${plugins.id}`)?.domain ?? null
      : browseState(pathname, params).domain;
  const hrefOf = (id: BrowseDomain): string => (rights.plugins ? listHref(id) : browseHref({ type: 'mcp', domain: id, q: '' }));
  const home = rights.plugins ? PLUGINS_HOME : rights.connectors ? CONNECTORS_HOME : SKILLS_HOME;

  const spaceViews: SpaceEntry[] = [];
  if (!rights.plugins || catalogOn) {
    spaceViews.push({
      id: 'discover',
      href: home,
      current: onDiscover && !onInstalled,
      icon: Compass,
      label: t('pluginsArea.sidebar.discover'),
    });
  }
  if (rights.plugins || rights.connectors) {
    spaceViews.push({
      id: 'installed',
      href: rights.plugins ? PLUGINS_INSTALLED : CONNECTORS_CONNECTED,
      current: onInstalled,
      icon: PackageCheck,
      label: t(rights.plugins ? 'pluginsArea.sidebar.installed' : 'pluginsArea.connectors.connected'),
      count: updates + waiting || null,
      hot: true,
    });
  }
  if (rights.plugins) spaceViews.push(proEntry(space === 'plugins' && plugins.view === 'pro'));

  const gestures = rights.plugins && installFile ? [installFile] : [];

  // On skills the categories would have no effect: where they come from instead.
  if (space === 'skills') {
    // A skill's page lights the origin it is filed under.
    const origin = skill.view === 'origin' ? skill.origin
      : skill.view === 'item' ? skills.items.find((entry) => entry.item.id === skill.id)?.origin ?? null
        : null;
    return {
      views: spaceViews,
      sectionLabel: t('pluginsArea.skills.originLabel'),
      sections: SKILL_ORIGINS.map((id) => ({
        id,
        href: skillsOriginHref(id),
        current: origin === id,
        icon: ORIGIN_ICONS[id],
        label: originLabel(id),
        count: skills.status === 'ready' ? skills.items.filter((entry) => entry.origin === id).length : null,
      })),
      gestures,
    };
  }

  return {
    views: spaceViews,
    sectionLabel: t('pluginsArea.sidebar.categories'),
    sections: domainCounts(entries).map((entry) => ({
      id: entry.domain,
      href: hrefOf(entry.domain),
      current: domain === entry.domain,
      icon: DOMAIN_ICONS[entry.domain],
      label: t(`pluginsArea.categories.${entry.domain}.name`),
      count: entry.count,
    })),
    gestures,
  };
}
