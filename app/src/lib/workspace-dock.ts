/**
 * Where the workspace selector of the Agents canvas sits: at the bottom, in
 * the middle, between the view selector on its left and the page's buttons on
 * its right, and between the widget rails when they are up. Measured boxes in,
 * a box out; nothing here touches the DOM.
 *
 * Every length is in pixels, counted from the left edge of the page's own
 * box (the window, or the page's island in a split workspace).
 */
import { CARD_WIDTH, fanReach } from './workspace-wheel';

/** Room the selector needs beside the bottom row: a fan of five cards. Narrower, it looks for more room above the row. */
export const DOCK_MIN_WIDTH = 420;
/** Past this width a wider fan would show no more cards. */
export const DOCK_MAX_WIDTH = 576;
/** Space kept between the selector and what it sits beside. */
export const DOCK_GAP = 12;

export type DockSurroundings = {
  /** Width of the page's box. */
  width: number;
  /** Right edge of the product's menu rail: the canvas starts there. */
  navEnd: number;
  /** The view selector at the bottom left, when it is painted: its right edge, and how high its top stands above the bottom of the page's box. */
  views: { right: number; rise: number } | null;
  /** Left edge of the page's buttons at the bottom right, when painted. */
  actionsStart: number | null;
  /** Right edge of the left widget rail and left edge of the right one, when they hold something. */
  railEnd: number | null;
  railStart: number | null;
};

export type DockPlacement = {
  left: number;
  width: number;
  /** Distance from the bottom of the page's box. */
  bottom: number;
  /** Lifted above the bottom row, for want of room beside it. */
  raised: boolean;
};

const BOTTOM = 16;
/** A ring with more cards than any fan shows: what a width holds, whatever the number of workspaces. */
const WIDE_RING = 99;

/**
 * Beside the bottom row when there is room, centred on the canvas if both
 * sides allow it; otherwise above the row, where only the page's buttons and
 * the rails bound it, when that gives it more width. A box narrower than the
 * minimum is still returned: the selector then shows what it can.
 */
export function dockPlacement(around: DockSurroundings): DockPlacement {
  const rowStart = Math.max(around.navEnd, around.views?.right ?? around.navEnd, around.railEnd ?? 0) + DOCK_GAP;
  const rowEnd = Math.min(around.width, around.actionsStart ?? around.width, around.railStart ?? around.width) - DOCK_GAP;
  const centre = (around.navEnd + around.width) / 2;
  const beside = (span: number): DockPlacement => {
    const width = Math.max(0, Math.min(span, DOCK_MAX_WIDTH));
    return { left: rowStart + (rowEnd - rowStart - width) / 2, width, bottom: BOTTOM, raised: false };
  };

  const half = Math.min(centre - rowStart, rowEnd - centre);
  if (half * 2 >= DOCK_MIN_WIDTH) {
    const width = Math.min(half * 2, DOCK_MAX_WIDTH);
    return { left: centre - width / 2, width, bottom: BOTTOM, raised: false };
  }
  if (rowEnd - rowStart >= DOCK_MIN_WIDTH) return beside(rowEnd - rowStart);

  // Above the row: the view selector no longer bounds it, the buttons still do (a help button stands above them).
  const start = Math.max(around.navEnd, around.railEnd ?? 0) + DOCK_GAP;
  const end = Math.min(around.width, around.actionsStart ?? around.width, around.railStart ?? around.width) - DOCK_GAP;
  // It rises for more cards only, or for one card when the row holds none: between two rails the row above is no wider, and the selector stays down.
  const row = rowEnd - rowStart;
  const gains = fanReach(end - start, WIDE_RING) > fanReach(row, WIDE_RING) || (row < CARD_WIDTH && end - start > row);
  if (!gains) return beside(row);
  const width = Math.max(0, Math.min(end - start, DOCK_MAX_WIDTH));
  const bottom = around.views ? Math.max(BOTTOM, around.views.rise + DOCK_GAP) : BOTTOM;
  return { left: start + (end - start - width) / 2, width, bottom, raised: true };
}

/** Where what stands beside the selector goes: on its right, level with its foot, or `null` for above it. */
export type DockAside = { left: number; bottom: number } | null;

/**
 * Makes room for something `width` wide on the right of the selector (the
 * canvas's arrangement buttons): beside it when the row leaves that much,
 * else beside a selector narrowed down to no less than five cards, else
 * above the selector, against its right edge (`aside: null`).
 */
export function dockWithAside(around: DockSurroundings, dock: DockPlacement, width: number): DockPlacement & { aside: DockAside } {
  if (width <= 0) return { ...dock, aside: null };
  const end = Math.min(around.width, around.actionsStart ?? around.width, around.railStart ?? around.width) - DOCK_GAP;
  const short = dock.left + dock.width + DOCK_GAP + width - end;
  const narrowed = short > 0 ? dock.width - short : dock.width;
  if (narrowed < Math.min(dock.width, DOCK_MIN_WIDTH)) return { ...dock, aside: null };
  return { ...dock, width: narrowed, aside: { left: dock.left + narrowed + DOCK_GAP, bottom: dock.bottom } };
}

/**
 * Where what stands beside the selector goes along the row, once
 * `dockWithAside` has made room for it: in the middle of the free span
 * between the right edge of what the selector paints (`selectorEnd`, its
 * fan, often narrower than its box) and the page's buttons or the right
 * rail; never nearer the selector than the gap, never over the buttons.
 */
export function centredAside(around: DockSurroundings, placed: DockPlacement & { aside: DockAside }, width: number, selectorEnd: number): DockPlacement & { aside: DockAside } {
  if (!placed.aside) return placed;
  const bound = Math.min(around.width, around.actionsStart ?? around.width, around.railStart ?? around.width);
  const start = Math.min(selectorEnd, placed.left + placed.width) + DOCK_GAP;
  const centred = (selectorEnd + bound - width) / 2;
  const left = Math.max(start, Math.min(centred, bound - DOCK_GAP - width));
  return { ...placed, aside: { left, bottom: placed.aside.bottom } };
}
