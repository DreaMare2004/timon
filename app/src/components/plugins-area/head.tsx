'use client';

/**
 * The head of the content, up on every view: the types as filters on the homes
 * and the lists, and the area's search at the right, always at the same place.
 * It hosts the filters' slot and paints its occupant, the product's while no
 * plugin took it. Under 900 px the area's head (`mobile-head.tsx`) holds the
 * search: the filters alone stand here, under it.
 */
import { useRef, type ReactElement } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { LayoutGrid } from 'lucide-react';
import { t } from '@/lib/i18n';
import { BROWSE_TYPES, inScope, typeCounts, type BrowseType } from '@/lib/plugin-browse';
import { PLUGINS_TYPES_SLOT } from '@/lib/plugin-host/slots';
import {
  browseHref, browseState, connectorsLocation, pluginsLocation, skillsLocation, spaceOfPath,
} from '@/lib/plugins-routes';
import { cn } from '@/lib/utils';
import { usePluginsArea } from './area-data';
import { AreaSearch } from './area-search';
import { searchEntries, useBrowseEntries, useSpaceRights } from './browse';
import { TYPE_ICONS } from './card-shell';
import { AREA_COLUMN, TOUCH_TARGET } from './column';
import { PluginTypesProvider, usePluginTypes, type PluginTypeChip, type PluginTypesValue } from './head-context';
import { Piece } from './pieces';
import { RAISED_CONTROL } from './raised';
import { useRowScroll } from './row-scroll';
import { useAreaSources } from './sources';
import { useNarrow } from './use-narrow';

/**
 * Beside the filters the search gives its room up first: folded to its picto
 * and its key, it opens when the cursor enters it, and once the cursor left it
 * keeps enough to read its words. The filters scroll for what is still missing.
 */
const FOLDING = [
  'flex-[0_9999_240px] min-w-[98px] motion-safe:transition-[min-width]',
  'has-[input:not(:placeholder-shown)]:min-w-[160px] focus-within:!min-w-[240px]',
].join(' ');

export function ProductPluginTypes(): ReactElement | null {
  const value = usePluginTypes();
  return value && <TypeRow types={value.types} />;
}

function TypeRow({ types }: PluginTypesValue): ReactElement {
  const row = useRef<HTMLElement>(null);
  useRowScroll(row, types.find((chip) => chip.current)?.id);
  return (
    <nav
      ref={row}
      aria-label={t('pluginsArea.types.label')}
      className={cn(
        // The padding keeps the chips' ring and shadow out of the clipped edge.
        'scrollbar-none -mx-1 -my-4 flex gap-2 overflow-x-auto px-1 py-4',
        // Said on the chips too, which show a link's hand otherwise.
        'data-[overflows]:cursor-grab data-[overflows]:select-none [&[data-overflows]_a]:cursor-grab data-[pulled]:!cursor-grabbing [&[data-pulled]_a]:!cursor-grabbing',
        '[mask-image:linear-gradient(to_right,transparent,#000_var(--fade-start,0px),#000_calc(100%-var(--fade-end,0px)),transparent)]',
      )}
    >
      {types.map((chip) => {
        const Icon = chip.id === 'all' ? LayoutGrid : TYPE_ICONS[chip.id];
        return (
          <Link
            key={chip.id}
            href={chip.href}
            aria-current={chip.current ? 'page' : undefined}
            data-type={chip.id}
            className={cn(
              'inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-card px-3.5 text-[13.5px] text-muted-foreground transition-colors',
              TOUCH_TARGET,
              'hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              'aria-[current=page]:bg-foreground aria-[current=page]:font-medium aria-[current=page]:text-background',
              // The narrow head is flat: no shadow under its filters.
              'min-[900px]:[.light_&]:shadow-[0_1px_2px_hsl(20_25%_30%/0.05),0_8px_24px_-16px_hsl(20_30%_30%/0.22)]',
              !chip.current && `${RAISED_CONTROL} dark:text-foreground`,
            )}
          >
            {/* Icon and count stay at every width: short of room the line overflows, and its fade says so. */}
            <Icon className="size-4" aria-hidden />
            {chip.label}
            {chip.count !== null && <span className="tabular-nums opacity-65 dark:opacity-75">{chip.count}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

export function PluginTypes({ value }: { value: PluginTypesValue }): ReactElement {
  return (
    <PluginTypesProvider value={value}>
      <Piece slot={PLUGINS_TYPES_SLOT} Product={ProductPluginTypes} />
    </PluginTypesProvider>
  );
}

/** Whether the address on screen shows the chips: an item's page, the modules and the import do not. */
export function typesShown(pathname: string, catalogOn: boolean): boolean {
  const space = spaceOfPath(pathname);
  if (space === 'skills') {
    const { view } = skillsLocation(pathname);
    return view === 'home' || view === 'origin' || view === 'search';
  }
  if (space === 'connectors') {
    const { view } = connectorsLocation(pathname);
    return view === 'home' || view === 'category' || view === 'search';
  }
  const { view } = pluginsLocation(pathname);
  // With the marketplace off the home is the installed list.
  return view === 'search' || view === 'category' || (view === 'home' && catalogOn);
}

/**
 * What the chips are painted with. `everywhere`: whatever the view, for the
 * narrow screen's head, which stays up from a view to another.
 */
export function useTypeChips(everywhere = false): PluginTypeChip[] {
  const pathname = usePathname();
  const params = useSearchParams();
  const rights = useSpaceRights();
  const { installed, catalogOn } = usePluginsArea();
  const sources = useAreaSources();
  const entries = useBrowseEntries();

  const shown = typesShown(pathname, catalogOn);
  if (!everywhere && !shown) return [];
  // Connectors alone, or skills alone, are one type: nothing to filter.
  if (!rights.plugins && !(rights.connectors && rights.skills)) return [];

  // A view that lists nothing to filter holds no type nor domain.
  const { type, domain, q } = everywhere && !shown ? { type: null, domain: null, q: '' } : browseState(pathname, params);
  const read = (status: string): boolean => status === 'ready' || status === 'failed';
  const counted = (id: BrowseType): boolean => (id === 'mcp' ? read(sources.connectors.status)
    : id === 'skill' ? read(sources.skills.status)
      : installed !== null);
  const found = q ? searchEntries(entries, q) : entries;
  // A domain says nothing of a skill: its chip counts them all, as it leads to them all.
  const counts = typeCounts(found.filter((entry) => entry.kind === 'skill' || inScope(entry, { type: null, domain })));

  const allowed = BROWSE_TYPES.filter((id) => (id === 'mcp' ? rights.connectors : id === 'skill' ? rights.skills : rights.plugins));
  const chips = allowed.map((id): PluginTypeChip => ({
    id,
    label: t(`pluginsArea.types.${id}`),
    count: counted(id) ? counts[id] : null,
    href: browseHref({ type: id, domain, q }),
    current: type === id,
  }));
  // The mixed list is the plugins' space: without it there is no "All".
  if (!rights.plugins) return chips;
  const all: PluginTypeChip = {
    id: 'all', label: t('pluginsArea.types.all'), count: null, href: browseHref({ type: null, domain, q }), current: type === null,
  };
  return [all, ...chips];
}

export function AreaHead(): ReactElement {
  const types = useTypeChips();
  const narrow = useNarrow();
  return (
    <div
      className={cn(AREA_COLUMN, 'pt-5 max-[900px]:pt-1', types.length === 0 && 'max-[900px]:hidden')}
      data-testid="area-head"
      // The screen's first line then comes up beside the search (`BESIDE_SEARCH`).
      data-search-alone={types.length === 0 ? '' : undefined}
    >
      <div className="flex min-h-10 items-center gap-4">
        {types.length > 0 && <div className="min-w-0 flex-auto"><PluginTypes value={{ types }} /></div>}
        {/* Not mounted narrow, where the other head has its own: one field answers the keys. */}
        {narrow !== true && (
          <div className={cn('ml-auto max-[900px]:hidden', types.length > 0 ? FOLDING : 'w-[260px] shrink-0')}>
            <AreaSearch />
          </div>
        )}
      </div>
    </div>
  );
}
