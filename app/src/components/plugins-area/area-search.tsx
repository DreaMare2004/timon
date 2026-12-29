'use client';

/**
 * The area's search, the only one of the area: typing leads to the results of
 * what is on screen, or narrows the list on screen where it stands (results,
 * a category, the installed lists, the modules, a skill origin). `/`, F3,
 * Ctrl/Cmd+F and Ctrl/Cmd+K put the cursor in it. It stands at the right of the
 * content's head, which stays up from a view to another so the cursor does too,
 * and in the narrow screen's head.
 */
import { useEffect, useRef, useState, useSyncExternalStore, type ReactElement } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Search, X } from 'lucide-react';
import { t } from '@/lib/i18n';
import {
  browseHref, browseState, connectedHref, connectorsLocation, CONNECTORS_HOME, installedHref, listHref, modulesHref,
  PLUGINS_HOME, pluginsLocation, readFilters, SKILLS_HOME, skillsLocation, skillsOriginHref, spaceOfPath, spaceSearchHref,
} from '@/lib/plugins-routes';
import { detectTerminalPlatform } from '@/lib/terminal-keys';
import { cn } from '@/lib/utils';
import { useViewSearchShortcut, VIEW_SEARCH_KEYSHORTCUTS } from '@/lib/view-search-shortcut';
import { usePluginsArea } from './area-data';
import { useSpaceRights } from './browse';
import { FLAT_FIELD_FOCUS, RAISED_FIELD } from './raised';
import { replaceAddress } from './screen-parts';
import { useAreaSources } from './sources';

/** The shortcut the field shows; `null` on the server and while hydrating, which cannot know the machine. */
function useShortcutHint(): string | null {
  return useSyncExternalStore(
    () => () => {},
    () => (detectTerminalPlatform() === 'mac' ? '⌘K' : 'Ctrl F'),
    () => null,
  );
}

/** A list of its own that the words filter where it stands, its field saying so. */
type OwnList = 'installed' | 'modules' | 'connected' | 'origin';

/** What the field does on the view at this address. */
function useListedSearch(): { listed: boolean; scoped: boolean; own: OwnList | null; words: string } {
  const params = useSearchParams();
  const pathname = usePathname();
  const { installed, catalogOn } = usePluginsArea();
  const space = spaceOfPath(pathname);
  let own: OwnList | null = null;
  let results = false;
  let category = false;
  if (space === 'connectors') {
    const { view } = connectorsLocation(pathname);
    own = view === 'connected' ? 'connected' : null;
    results = view === 'search';
    category = view === 'category';
  } else if (space === 'skills') {
    const { view } = skillsLocation(pathname);
    own = view === 'origin' ? 'origin' : null;
    results = view === 'search';
  } else {
    const { view } = pluginsLocation(pathname);
    // With the marketplace off, the home is the installed list.
    own = view === 'installed' || (view === 'home' && installed !== null && !catalogOn) ? 'installed'
      : view === 'modules' ? 'modules' : null;
    results = view === 'search' || view === 'category';
  }
  const listed = results || own !== null;
  return {
    listed,
    // Words typed from a type or a category stay within it; from anywhere else they search everything.
    scoped: results || category,
    own,
    words: listed ? params.get('q') ?? '' : '',
  };
}

export function AreaSearch({ band = false }: {
  /** In the narrow screen's head: a finger's height. */
  band?: boolean;
} = {}): ReactElement {
  const router = useRouter();
  const params = useSearchParams();
  const pathname = usePathname();
  const { offered } = useAreaSources();
  const rights = useSpaceRights();
  const space = spaceOfPath(pathname);
  const { listed, scoped, own, words: current } = useListedSearch();
  const state = browseState(pathname, params);
  // With one space only, "everywhere" would promise what is not there.
  const everywhere = offered.length > 1;
  const [text, setText] = useState(current);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const hint = useShortcutHint();
  // The results' address was asked for and is not shown yet: the next keys replace it.
  const leaving = useRef(false);

  useEffect(() => {
    if (listed) leaving.current = false;
    // The field holds what is being typed; the address wins once the reader left it.
    if (document.activeElement !== input.current) setText(current);
  }, [current, listed]);

  useViewSearchShortcut({
    anchor: box,
    field: input,
    outside: true,
    onSearch: () => { input.current?.focus(); input.current?.select(); },
  });

  /** Where these words are listed, within what is on screen. */
  const hrefOf = (value: string): string => {
    if (own === 'installed') return installedHref({ q: value, p: params.get('p'), t: params.get('t') });
    if (own === 'modules') return modulesHref(value);
    if (own === 'connected') return connectedHref(value);
    if (space === 'skills') {
      const location = skillsLocation(pathname);
      if (location.view === 'origin') return skillsOriginHref(location.origin, value);
      // As from any other home or page: everything, unless skills are all there is to search.
      return scoped || !rights.plugins ? spaceSearchHref('skills', value) : listHref(null, { q: value });
    }
    const type = rights.plugins ? (scoped ? state.type : null) : 'mcp';
    const domain = scoped ? state.domain : null;
    // The connectors' list keeps its own addresses: only the plugins' one holds the other filters.
    if (type === 'mcp') return browseHref({ type, domain, q: value });
    return listHref(domain, { ...(listed ? readFilters(params) : {}), type, q: value });
  };

  /** Emptied, a results view with neither a domain nor a type has nothing left to list: its home. */
  const emptiedHome = (): string | null => {
    if (own) return null;
    if (space === 'skills') return SKILLS_HOME;
    if (state.domain || (state.type && state.type !== 'mcp')) return null;
    return !rights.plugins || state.type === 'mcp' ? CONNECTORS_HOME : PLUGINS_HOME;
  };

  const search = (value: string): void => {
    setText(value);
    const href = hrefOf(value);
    if (listed) {
      const home = value ? null : emptiedHome();
      if (home) router.replace(home);
      else if (new URL(href, 'http://area').pathname === pathname) replaceAddress(href);
      else router.replace(href);
      return;
    }
    if (!value) return;
    if (leaving.current) router.replace(href);
    else router.push(href);
    leaving.current = true;
  };

  const placeholder = own ? t(`pluginsArea.sidebar.searchIn.${own}`)
    : t(everywhere ? 'pluginsArea.sidebar.searchEverywhere' : 'pluginsArea.sidebar.search');
  const label = own ? placeholder
    : t(everywhere ? 'pluginsArea.sidebar.searchEverywhereLabel' : `pluginsArea.sidebar.searchLabels.${space}`);

  return (
    <div ref={box} className="relative min-w-0 [container-type:inline-size]">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <input
        ref={input}
        type="search"
        value={text}
        maxLength={100}
        onChange={(event) => search(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        aria-keyshortcuts={VIEW_SEARCH_KEYSHORTCUTS}
        className={cn(
          'w-full text-ellipsis pl-9 outline-none placeholder:text-muted-foreground [@media_(pointer:coarse)]:text-[16px] [&::-webkit-search-cancel-button]:hidden',
          // Folded in the head, there is no room for a word.
          '[@container_(max-width:170px)]:placeholder:!text-transparent',
          RAISED_FIELD,
          // The room of the shortcut is kept with or without it: nothing moves when it shows.
          band ? `h-11 rounded-[15px] bg-card pr-9 text-[14px] ${FLAT_FIELD_FOCUS}`
            : 'border border-transparent focus:border-ring/60 dark:focus:border-ring h-9 [@media_(pointer:coarse)]:h-10 rounded-full bg-card pr-[60px] text-[13.5px] [.light_&]:shadow-[0_1px_2px_hsl(20_25%_30%/0.05),0_8px_24px_-16px_hsl(20_30%_30%/0.22)]',
        )}
      />
      {!band && !text && hint && (
        <kbd
          aria-hidden
          className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-md bg-muted px-1.5 font-sans text-[11px] leading-5 text-muted-foreground [@media_(pointer:coarse)]:hidden"
        >
          {hint}
        </kbd>
      )}
      {text && (
        <button
          type="button"
          onClick={() => { search(''); input.current?.focus(); }}
          aria-label={t('pluginsArea.sidebar.clear')}
          title={t('pluginsArea.sidebar.clear')}
          className="absolute right-1.5 top-1/2 grid h-[26px] w-[26px] -translate-y-1/2 place-items-center rounded-lg text-muted-foreground hover:bg-card hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="h-3.5 w-3.5" aria-hidden />
        </button>
      )}
    </div>
  );
}
