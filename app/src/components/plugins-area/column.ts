/**
 * The one column of the Plugins area, said here and nowhere else (guarded by
 * `column.test.ts`): a screen that sets a width of its own makes the tabs and
 * the content jump from one view to the next.
 *
 * The scrollbar's room is kept by the area's one scroll (`AREA_SCROLL`), so a
 * short view and a long one stand at the same place too.
 */

/** Every view: homes, lists, modules, Pro, and the page of one item. A long text bounds its own lines. */
export const AREA_COLUMN = 'mx-auto w-full px-8 max-[680px]:px-4 max-w-[1240px]';

/** What a screen leaves above its first line. */
export const SCREEN_TOP = 'pt-7 max-[900px]:pt-3';

/**
 * The first line of a screen (the way back, or the title) goes up beside the
 * search when no filter stands there: up by `SCREEN_TOP` and the head's own
 * line (40 px), and short of the search (260 px) and its gap. Only a line that
 * asks for it moves: a page a plugin redraws starts under the search.
 */
export const BESIDE_SEARCH = 'min-[900px]:group-has-[[data-search-alone]]/scroll:-mt-[68px] min-[900px]:group-has-[[data-search-alone]]/scroll:mr-[276px]';

/**
 * On that line, the title's own gesture is centred on the search and not on the
 * text under the title. Where it may wrap, it starts under the title.
 */
export const ASIDE_BESIDE_SEARCH = 'max-[1280px]:group-has-[[data-search-alone]]/scroll:ml-0 min-[900px]:group-has-[[data-search-alone]]/scroll:flex min-[900px]:group-has-[[data-search-alone]]/scroll:h-10 min-[900px]:group-has-[[data-search-alone]]/scroll:items-center min-[900px]:group-has-[[data-search-alone]]/scroll:self-start';

/** What a finger may have to hit is this tall, on a narrow screen and on any touch one. */
export const TOUCH_TARGET = 'max-[900px]:h-10 [@media_(pointer:coarse)]:h-10';

export const AREA_SCROLL ='overflow-y-auto overflow-x-hidden [scrollbar-gutter:stable]';
