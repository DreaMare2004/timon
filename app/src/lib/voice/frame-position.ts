import { machineLocalStorage } from '../machines/machine-storage';

/** Where the call sits on the page, and how big. Pure geometry, in CSS pixels of the window. */

export type Bounds = { left: number; top: number; width: number; height: number };
export type Box = Bounds;
export type Point = { left: number; top: number };
export type Size = { width: number; height: number };
/** Shares of the free room, 0 to 1: a call put against an edge stays there when the window or its own size changes. */
export type Place = { x: number; y: number };
/** `size`: the diameter the person gave the sphere, `null` while they gave none. */
export type Spot = { place: Place; size: number | null };

export const FRAME_MARGIN = 8;
const DEFAULT_PLACE: Place = { x: 1, y: 1 };
/** The air kept around what a call that opens must not cover, and how finely a free spot is looked for. */
const CLEAR_GAP = 4;
const OPENING_STEP = 4;

/** The window of a bubble that keeps one, without its bar. */
const WINDOW: Size = { width: 320, height: 220 };

/** Under it, a thumbnail nobody can aim at. */
export const SPHERE_MIN = 64;
export const SPHERE_MAX = 560;
const SPHERE_DEFAULT = { least: 120, most: 192, share: 0.34 };
/** Between the sphere and its controls. */
export const CONTROLS_GAP = 8;
/** The room of the controls on one line, with their gap. */
const CONTROLS_ROOM = 56;

const STORAGE_KEY = 'timon.calls.frame';

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));

/** `strip`: the height of the bar at the top of the window. */
export function windowSize(bounds: Bounds, strip: number): Size {
  return {
    width: clamp(WINDOW.width, 0, bounds.width - 2 * FRAME_MARGIN),
    height: clamp(WINDOW.height + strip, strip, bounds.height - 2 * FRAME_MARGIN),
  };
}

/**
 * The diameter shown for the one asked. It leaves the room of the controls
 * twice over: wherever the sphere is, they fit whole above or below it.
 */
export function sphereSize(asked: number | null, bounds: Bounds): number {
  const room = Math.min(bounds.width - 2 * FRAME_MARGIN, bounds.height - 2 * (FRAME_MARGIN + CONTROLS_ROOM));
  const { least, most, share } = SPHERE_DEFAULT;
  return clamp(asked ?? clamp(bounds.width * share, least, most), SPHERE_MIN, clamp(room, SPHERE_MIN, SPHERE_MAX));
}

function free(bounds: Bounds, size: Size) {
  return {
    x: Math.max(0, bounds.width - 2 * FRAME_MARGIN - size.width),
    y: Math.max(0, bounds.height - 2 * FRAME_MARGIN - size.height),
  };
}

export function toPoint(place: Place, bounds: Bounds, size: Size): Point {
  const room = free(bounds, size);
  return {
    left: bounds.left + FRAME_MARGIN + clamp(place.x, 0, 1) * room.x,
    top: bounds.top + FRAME_MARGIN + clamp(place.y, 0, 1) * room.y,
  };
}

/** Without room on an axis there is nothing to read: `before` is kept for the day there is. */
export function toPlace(point: Point, bounds: Bounds, size: Size, before: Place): Place {
  const room = free(bounds, size);
  const share = (at: number, start: number, length: number, kept: number) => (length > 0 ? clamp((at - start - FRAME_MARGIN) / length, 0, 1) : kept);
  return {
    x: share(point.left, bounds.left, room.x, before.x),
    y: share(point.top, bounds.top, room.y, before.y),
  };
}

export function keepInside(point: Point, bounds: Bounds, size: Size): Point {
  return toPoint(toPlace(point, bounds, size, { x: 0, y: 0 }), bounds, size);
}

export const centreOf = (box: Box): Point => ({ left: box.left + box.width / 2, top: box.top + box.height / 2 });

/** A sphere of this diameter around this point, pushed back whole into the window. */
export function sphereAround(centre: Point, asked: number, bounds: Bounds): Box {
  const width = sphereSize(asked, bounds);
  const size = { width, height: width };
  return { ...keepInside({ left: centre.left - width / 2, top: centre.top - width / 2 }, bounds, size), ...size };
}

/** Where the controls go: under the sphere, above it when the window ends there, always whole on screen. */
export function controlsPoint(sphere: Box, controls: Size, bounds: Bounds): Point {
  const below = sphere.top + sphere.height + CONTROLS_GAP;
  const above = sphere.top - CONTROLS_GAP - controls.height;
  const last = bounds.top + bounds.height - FRAME_MARGIN - controls.height;
  const first = bounds.top + FRAME_MARGIN;
  // On neither side: the one with more room, and the edge pushes them back over the sphere.
  const top = below <= last || (above < first && last - below >= above - first) ? below : above;
  return keepInside({ left: sphere.left + (sphere.width - controls.width) / 2, top }, bounds, controls);
}

/** How much of `box` lies on `other`, the air around it included. */
function covered(box: Box, other: Box): number {
  const wide = Math.min(box.left + box.width, other.left + other.width + CLEAR_GAP) - Math.max(box.left, other.left - CLEAR_GAP);
  const high = Math.min(box.top + box.height, other.top + other.height + CLEAR_GAP) - Math.max(box.top, other.top - CLEAR_GAP);
  return Math.max(0, wide) * Math.max(0, high);
}

/** The sizes a sphere may open at: its own, then smaller for a page that leaves it no room. */
export function openingSizes(bounds: Bounds): Size[] {
  const whole = sphereSize(null, bounds);
  return [1, 0.75, 0.5].map((share) => Math.max(SPHERE_MIN, whole * share)).map((width) => ({ width, height: width }));
}

/**
 * Where a call opens while the person has put none anywhere: off everything in
 * `clear`, or as little on it as can be. The bottom right corner when it is
 * free, which is beside a chat; otherwise from the top, what is new in a chat
 * comes at its foot.
 */
export function openingSpot(bounds: Bounds, sizes: readonly Size[], clear: readonly Box[]): { place: Place; size: Size } {
  let best = { place: DEFAULT_PLACE, size: sizes[0]!, over: Infinity };
  for (const size of sizes) {
    const steps = Math.ceil(free(bounds, size).y / OPENING_STEP);
    const places = [DEFAULT_PLACE];
    for (const x of [1, 0, 0.5]) for (let i = 0; i <= steps; i += 1) places.push({ x, y: steps ? i / steps : 0 });
    for (const place of places) {
      const box = { ...toPoint(place, bounds, size), ...size };
      const over = clear.reduce((sum, other) => sum + covered(box, other), 0);
      if (over === 0) return { place, size };
      // Taken, the corner is where a phone has its composer: anywhere else that is no worse comes first.
      if (over < best.over && place !== DEFAULT_PLACE) best = { place, size, over };
    }
  }
  return { place: best.place, size: best.size };
}

export function readSpot(): Spot | null {
  try {
    const stored = JSON.parse(machineLocalStorage()?.getItem(STORAGE_KEY) ?? 'null') as { v?: unknown; x?: unknown; y?: unknown; size?: unknown } | null;
    if (stored?.v !== 1 || !Number.isFinite(stored.x) || !Number.isFinite(stored.y)) return null;
    return {
      place: { x: clamp(stored.x as number, 0, 1), y: clamp(stored.y as number, 0, 1) },
      size: Number.isFinite(stored.size) ? clamp(stored.size as number, SPHERE_MIN, SPHERE_MAX) : null,
    };
  } catch {
    return null;
  }
}

export function storeSpot({ place, size }: Spot): void {
  try {
    machineLocalStorage()?.setItem(STORAGE_KEY, JSON.stringify({ v: 1, x: place.x, y: place.y, ...(size === null ? {} : { size: Math.round(size) }) }));
  } catch { /* Kept until the page goes. */ }
}
