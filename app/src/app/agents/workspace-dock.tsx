'use client';

/**
 * Where the canvas's workspace selector is painted: a box at the bottom of
 * the canvas, in the middle, between the view selector and the page's
 * buttons, clear of the widget rails. The canvas owns the place; what fills
 * it is the occupant of `agents.workspace.selector`, the product's wheel of
 * cards by default.
 */
import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useWidgetHost } from '@/components/widget-host/widget-host';
import { AGENTS_WORKSPACE_SELECTOR_SLOT, AgentsWorkspaceSelectorContext, WORKSPACE_SELECTOR_EXTENT_ATTR, type AgentsWorkspaceSelector } from '@/lib/agents-workspace-selector';
import { SlotSingle } from '@/lib/plugin-host/render';
import { centredAside, dockPlacement, dockWithAside, type DockAside, type DockPlacement } from '@/lib/workspace-dock';
import { useNoticesAbove } from './agents-view-selector';
import { AGENTS_LEFT_ZONE, AGENTS_RIGHT_ZONE } from './agents-widget-rails';

/** A rail's box is this wide at most; wider, it is the disclosure that covers a narrow page. */
const RAIL_MAX_WIDTH = 320;
/** The notice cards are this wide from the menu: a selector that starts further right is not under them. */
const NOTICES_WIDTH = 400;
/** Width of three icon buttons in their pill, until the real one is measured. */
const ASIDE_WIDTH = 108;

type Placed = DockPlacement & { aside: DockAside };

const same = (a: Placed | null, b: Placed) =>
  !!a && a.left === b.left && a.width === b.width && a.bottom === b.bottom && a.raised === b.raised
  && a.aside?.left === b.aside?.left && a.aside?.bottom === b.aside?.bottom;

/**
 * `aside` stands on the selector's right, level with its foot (the canvas's
 * arrangement buttons), centred between the edge of the selector's cards and
 * the page's buttons; on a row too narrow for both, it goes above the
 * selector, against its right edge.
 */
export function WorkspaceDock({ selector, aside }: { selector: AgentsWorkspaceSelector; aside?: ReactNode }) {
  const probe = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const asideBox = useRef<HTMLDivElement | null>(null);
  /** The last measure, run again once what stands beside is painted, or moved above. */
  const remeasure = useRef<(() => void) | null>(null);
  const [place, setPlace] = useState<Placed | null>(null);
  const hasAside = !!aside;
  const holdAside = useCallback((el: HTMLDivElement | null) => {
    asideBox.current = el;
    if (el) remeasure.current?.();
  }, []);
  const { widgetsOf, editing } = useWidgetHost();
  const leftRail = editing || widgetsOf(AGENTS_LEFT_ZONE).length > 0;
  const rightRail = editing || widgetsOf(AGENTS_RIGHT_ZONE).length > 0;

  useLayoutEffect(() => {
    const el = probe.current;
    if (!el) return;
    const scope: ParentNode = el.closest('[data-agents-page]') ?? document;
    const railBox = (zone: string, held: boolean) => {
      const rect = held ? document.getElementById(`rail-${zone}`)?.getBoundingClientRect() : null;
      return rect && rect.width > 0 && rect.width <= RAIL_MAX_WIDTH ? rect : null;
    };
    const watched = new Set<Element>();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => measure());
    const watch = (target: Element | null) => {
      if (!target || watched.has(target)) return;
      watched.add(target);
      observer?.observe(target);
    };
    function measure() {
      // `fixed` resolves against the page's island in a split workspace: the probe is that box's bottom edge.
      const box = el!.getBoundingClientRect();
      // What stands at the bottom left of the canvas (its style buttons), the view selector being at the top.
      const views = scope.querySelector('[data-agents-bottom-left]');
      const actions = scope.querySelector('[data-agents-actions-trigger]');
      watch(views);
      const viewsBox = views?.getBoundingClientRect();
      const actionsBox = actions?.getBoundingClientRect();
      const around = {
        width: box.width,
        navEnd: Number.parseFloat(window.getComputedStyle(el!).getPropertyValue('--timon-nav-w')) || 0,
        views: viewsBox && viewsBox.width > 0 ? { right: viewsBox.right - box.left, rise: box.bottom - viewsBox.top } : null,
        actionsStart: actionsBox && actionsBox.width > 0 ? actionsBox.left - box.left : null,
        railEnd: (() => { const rail = railBox(AGENTS_LEFT_ZONE, leftRail); return rail ? rail.right - box.left : null; })(),
        railStart: (() => { const rail = railBox(AGENTS_RIGHT_ZONE, rightRail); return rail ? rail.left - box.left : null; })(),
      };
      // What stands beside is measured, not its holder: above the selector, the holder spans the row.
      const held = asideBox.current?.firstElementChild;
      watch(held ?? null);
      // Before its first paint the buttons are given the width of three: they would otherwise start above, then move.
      const asideWidth = hasAside ? (held instanceof HTMLElement && held.offsetWidth) || ASIDE_WIDTH : 0;
      const placed = dockWithAside(around, dockPlacement(around), asideWidth);
      // The cards' edge, measured on the dock as painted and carried to the box about to be: the occupant centres them in it.
      const dockBox = dock.current?.getBoundingClientRect();
      const extent = dock.current?.querySelector(`[${WORKSPACE_SELECTOR_EXTENT_ATTR}]`);
      watch(extent ?? null);
      const extentBox = extent?.getBoundingClientRect();
      const dockEnd = placed.left + placed.width;
      const selectorEnd = dockBox && dockBox.width > 0 && extentBox && extentBox.width > 0 ? dockEnd - (dockBox.right - extentBox.right) : dockEnd;
      const next = centredAside(around, placed, asideWidth, selectorEnd);
      setPlace((previous) => (same(previous, next) ? previous : next));
    }
    remeasure.current = measure;
    measure();
    watch(el);
    // Narrowed or widened, the dock moves the cards' edge with it.
    watch(dock.current);
    // What stands at the bottom left is painted once the canvas's styles are in.
    const mutations = typeof MutationObserver === 'undefined' || !(scope instanceof Element) ? null : new MutationObserver(() => measure());
    if (scope instanceof Element) mutations?.observe(scope, { childList: true });
    // The occupant paints its cards once it has read its stored state: the edge to measure appears then.
    if (dock.current) mutations?.observe(dock.current, { childList: true, subtree: true });
    window.addEventListener('resize', measure);
    return () => {
      remeasure.current = null;
      observer?.disconnect();
      mutations?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [leftRail, rightRail, hasAside]);

  useNoticesAbove(dock, place !== null, 'workspaces', NOTICES_WIDTH, place);

  const asideHere = (className: string, style?: CSSProperties) => <div
    ref={holdAside}
    data-agents-dock-aside
    className={className}
    style={style}
  >
    {aside}
  </div>;

  return <>
    <div ref={probe} aria-hidden className="pointer-events-none fixed inset-x-0 bottom-0 h-0" />
    <div
      ref={dock}
      data-agents-workspace-dock
      data-raised={place?.raised ? '' : undefined}
      className="pointer-events-none fixed z-[5] flex flex-col items-center justify-end"
      style={place
        // On the bottom row the canvas's foot is just below: a selector may run its lowered cards on to it. Raised, the row is in the way.
        ? { left: place.left, width: place.width, bottom: place.bottom, ...(place.raised ? {} : { '--workspace-dock-floor': `${place.bottom}px` }) } as CSSProperties
        : { left: 0, width: 0, bottom: 0, visibility: 'hidden' }}
    >
      {place && place.width > 0 && aside && !place.aside && asideHere('pointer-events-none mb-1 flex w-full justify-end [&>*]:shrink-0')}
      {place && place.width > 0 && <AgentsWorkspaceSelectorContext.Provider value={selector}>
        <SlotSingle name={AGENTS_WORKSPACE_SELECTOR_SLOT} />
      </AgentsWorkspaceSelectorContext.Provider>}
    </div>
    {/* After the selector in the page, as on screen: Tab reaches the wheel, then what stands on its right. */}
    {place && place.width > 0 && aside && place.aside && asideHere('pointer-events-none fixed z-[5] flex', { left: place.aside.left, bottom: place.aside.bottom })}
  </>;
}
