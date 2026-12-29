'use client';

/** Going back inside the Plugins area: the view the reader came from, else the area's home. */
import { createContext, useContext, type ReactElement } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { connectorDomainKey } from '@/lib/plugin-browse';
import {
  connectorsLocation, PLUGINS_HOME, pluginsLocation, skillsLocation, spaceOfPath, type PluginsLocation,
} from '@/lib/plugins-routes';
import { BESIDE_SEARCH, TOUCH_TARGET } from './column';
import { originLabel } from './skills/source';

export type AreaNav = {
  /** The path of the view before this one; `null` when the reader arrived here directly. */
  previous: string | null;
  back: () => void;
};

const NavContext = createContext<AreaNav | null>(null);

export const AreaNavProvider = NavContext.Provider;

export function useAreaNav(): AreaNav {
  const router = useRouter();
  const nav = useContext(NavContext);
  return nav ?? { previous: null, back: () => router.push(PLUGINS_HOME) };
}

/** The words of a view, for the button that leads back to it. */
export function locationLabel(location: PluginsLocation): string {
  switch (location.view) {
    case 'installed': return t('pluginsArea.sidebar.installed');
    case 'modules': return t('pluginsArea.sidebar.modules');
    case 'search': return t('pluginsArea.sidebar.results');
    case 'pro': return t('pluginsPro.name');
    case 'install': return t('pluginsPage.install.backTo');
    case 'category': return t(`pluginsArea.categories.${location.category}.name`);
    case 'publisher': return location.handle;
    case 'plugin': return t('pluginsPlugin.back');
    default: return t('pluginsArea.sidebar.label');
  }
}

/** The words of the view at `pathname`, whichever space it belongs to. */
export function pathLabel(pathname: string): string {
  const space = spaceOfPath(pathname);
  if (space === 'plugins') return locationLabel(pluginsLocation(pathname));
  if (space === 'connectors') {
    const location = connectorsLocation(pathname);
    if (location.view === 'connected') return t('connectorsSpace.tabs.mine');
    if (location.view === 'category') return t(connectorDomainKey(location.category));
    return location.view === 'search' ? t('pluginsArea.sidebar.results') : t('pluginsArea.types.mcp');
  }
  const location = skillsLocation(pathname);
  if (location.view === 'import') return t('pluginsArea.skills.import');
  if (location.view === 'origin') return originLabel(location.origin);
  return location.view === 'search' ? t('pluginsArea.sidebar.results') : t('nav.skills');
}

/** The way back at the top of a screen, on the search's line: first in its screen, or the line would cover what precedes it. */
export function BackLine({ label, onBack }: { label: string; onBack: () => void }): ReactElement {
  return (
    <div className={cn('flex min-h-10 items-center', BESIDE_SEARCH)}>
      <button
        type="button"
        onClick={onBack}
        className={cn(
          '-ml-1.5 inline-flex h-8 min-w-0 items-center gap-1.5 rounded-lg pl-1.5 pr-2.5 text-[13px] text-muted-foreground hover:bg-card hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          TOUCH_TARGET,
        )}
      >
        <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden />
        <span className="truncate">{label}</span>
      </button>
    </div>
  );
}

export function AreaBackLine(): ReactElement {
  const { previous, back } = useAreaNav();
  return <BackLine label={pathLabel(previous ?? PLUGINS_HOME)} onBack={back} />;
}
