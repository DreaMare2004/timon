/**
 * The header of a page under its banner: the tile rests on the banner's lower
 * edge, the title and the actions start below it.
 */
import type { ReactElement, ReactNode } from 'react';

export function HeadingBar({ children }: { children: ReactNode }): ReactElement {
  return <header className="relative z-[1] -mt-9 flex flex-wrap items-start gap-x-5 gap-y-3 pl-6 max-[680px]:gap-x-3 max-[680px]:pl-3">{children}</header>;
}

/**
 * The name and what goes with it, beside the tile and under the banner's edge.
 * Its basis sends the actions to the next line before the name has to fold; on
 * the smallest phones the name itself goes under the tile, which is then all
 * the room it needs above.
 */
export function HeadingTitle({ children }: { children: ReactNode }): ReactElement {
  return <div className="min-w-0 flex-1 basis-[200px] pt-11 max-[359px]:basis-full max-[359px]:pt-0">{children}</div>;
}

/** The actions of the page, pills like the filters and the search, flush with the banner's right edge. */
export function HeadingActions({ children }: { children: ReactNode }): ReactElement {
  return (
    <div className="flex items-center gap-2 pt-[52px] max-[680px]:w-full max-[680px]:pt-0 [&_.inline-flex:is(a,button)]:h-9 [&_.inline-flex:is(a,button)]:rounded-full max-[900px]:[&_.inline-flex:is(a,button)]:h-10 max-[900px]:[&_button.w-9]:w-10 [@media_(pointer:coarse)]:[&_.inline-flex:is(a,button)]:h-10 [@media_(pointer:coarse)]:[&_button.w-9]:w-10">
      {children}
    </div>
  );
}

/** The ring in the page's own colour detaches the tile from the banner. */
export function TileOnCover({ children }: { children: ReactNode }): ReactElement {
  // A flex box: a tile is a span, and an inline one would ignore its own size.
  return <span className="flex shrink-0 rounded-[26%] bg-background shadow-[0_0_0_6px_hsl(var(--background))]">{children}</span>;
}
