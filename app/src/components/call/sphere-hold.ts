import type { KeyboardEvent, PointerEvent } from 'react';
import { centreOf, keepInside, sphereAround, sphereSize, type Bounds, type Box, type Point } from '@/lib/voice/frame-position';

/**
 * How a person holds the call: a drag, a wheel, two fingers, a few keys. Outside React: a gesture paints as it goes, and tells where it ended.
 */
export type SphereHold = {
  /** On what the sphere is grabbed by. */
  down(event: PointerEvent<HTMLElement>): void;
  key(event: KeyboardEvent<HTMLElement>): void;
  /** Listens to the wheel over this element. React's own listener could not keep the page still. */
  listen(node: HTMLElement): () => void;
  /** A gesture owns the geometry: nobody else writes it. */
  active(): boolean;
  /** The last press moved the sphere: the click that follows it is not one. */
  moved(): boolean;
  stop(): void;
};

const ARROWS: Record<string, Point> = {
  ArrowLeft: { left: -1, top: 0 }, ArrowRight: { left: 1, top: 0 }, ArrowUp: { left: 0, top: -1 }, ArrowDown: { left: 0, top: 1 },
};
const STEP_PX = 16;
const ZOOM_KEYS: Record<string, number> = { '+': 1.15, '=': 1.15, '-': 1 / 1.15, _: 1 / 1.15 };
/** What a press may move by and still be a click. */
const SLACK_PX = { touch: 10, other: 4 };
const GLIDE_TAU_MS = 60;
/** Without a wheel event for this long the gesture is over, and the page scrolls again. */
const WHEEL_REST_MS = 220;
const LINE_PX = 32;
const PAGE_PX = 400;

/** How much one wheel event resizes by. A trackpad pinch comes as a wheel with `ctrlKey`, in much smaller steps. */
export function wheelFactor(event: Pick<WheelEvent, 'deltaY' | 'deltaMode' | 'ctrlKey'>): number {
  const px = event.deltaY * (event.deltaMode === 1 ? LINE_PX : event.deltaMode === 2 ? PAGE_PX : 1);
  const [most, rate] = event.ctrlKey ? [25, 0.01] : [240, 0.0016];
  return Math.exp(-Math.min(most, Math.max(-most, px)) * rate);
}

export function createSphereHold(sphere: {
  /** Where it is painted now. */
  box(): Box;
  bounds(): Bounds;
  /** A window moves as the sphere does, and keeps its size. */
  zooms(): boolean;
  paint(box: Box): void;
  settle(box: Box, resized: boolean): void;
}): SphereHold {
  const fingers = new Map<number, Point>();
  let from: { box: Box; at: Point; apart: number } = { box: sphere.box(), at: { left: 0, top: 0 }, apart: 0 };
  let moved = false;
  let resized = false;
  /** What a wheel or a key resizes to, around the centre the gesture found. */
  let aim: { centre: Point; size: number } | null = null;
  let picture = 0;
  let painted = 0;
  let asked = 0;

  const middle = (): Point => {
    const all = [...fingers.values()];
    return { left: all.reduce((sum, at) => sum + at.left, 0) / all.length, top: all.reduce((sum, at) => sum + at.top, 0) / all.length };
  };
  const apart = (): number => {
    const [a, b] = [...fingers.values()];
    return a && b ? Math.hypot(a.left - b.left, a.top - b.top) : 0;
  };
  const rebase = () => { from = { box: sphere.box(), at: middle(), apart: apart() }; };
  const pointOf = (event: globalThis.PointerEvent | PointerEvent): Point => ({ left: event.clientX, top: event.clientY });

  /** The second finger, which may land beside a small sphere. */
  const onOther = (event: globalThis.PointerEvent) => {
    if (event.pointerType !== 'touch' || fingers.size !== 1 || !sphere.zooms()) return;
    event.preventDefault();
    event.stopPropagation();
    fingers.set(event.pointerId, pointOf(event));
    rebase();
  };
  const onMove = (event: globalThis.PointerEvent) => {
    if (!fingers.has(event.pointerId)) return;
    fingers.set(event.pointerId, pointOf(event));
    const at = middle();
    const by = { left: at.left - from.at.left, top: at.top - from.at.top };
    const slack = event.pointerType === 'touch' ? SLACK_PX.touch : SLACK_PX.other;
    if (!moved && fingers.size === 1 && Math.hypot(by.left, by.top) < slack) return;
    moved = true;
    const { box } = from;
    if (from.apart > 0) {
      resized = true;
      const centre = centreOf(box);
      sphere.paint(sphereAround({ left: centre.left + by.left, top: centre.top + by.top }, box.width * apart() / from.apart, sphere.bounds()));
    } else {
      sphere.paint({ ...box, ...keepInside({ left: box.left + by.left, top: box.top + by.top }, sphere.bounds(), box) });
    }
  };
  const onUp = (event: globalThis.PointerEvent) => {
    if (!fingers.delete(event.pointerId)) return;
    if (fingers.size > 0) { rebase(); return; }
    release();
    if (moved) sphere.settle(sphere.box(), resized);
  };
  const release = () => {
    fingers.clear();
    window.removeEventListener('pointerdown', onOther, true);
    window.removeEventListener('pointermove', onMove, true);
    window.removeEventListener('pointerup', onUp, true);
    window.removeEventListener('pointercancel', onUp, true);
  };

  const rest = () => {
    if (!aim) return;
    aim = null;
    cancelAnimationFrame(picture);
    window.removeEventListener('wheel', onWheel, true);
    sphere.settle(sphere.box(), true);
  };
  const glide = () => {
    if (!aim) return;
    const now = performance.now();
    const { width } = sphere.box();
    aim.size = sphereSize(aim.size, sphere.bounds());
    const left = aim.size - width;
    const jump = Math.abs(left) < 0.5 || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const next = jump ? aim.size : width + left * (1 - Math.exp(-Math.max(0, now - painted) / GLIDE_TAU_MS));
    painted = now;
    if (next !== width) sphere.paint(sphereAround(aim.centre, next, sphere.bounds()));
    if (jump && now - asked > WHEEL_REST_MS) rest();
    else picture = requestAnimationFrame(glide);
  };
  const zoom = (factor: number) => {
    asked = performance.now();
    if (!aim) {
      aim = { centre: centreOf(sphere.box()), size: sphere.box().width };
      painted = asked;
      picture = requestAnimationFrame(glide);
      // A sphere that shrinks from under the pointer must not hand the rest of the gesture to the page.
      window.addEventListener('wheel', onWheel, { capture: true, passive: false });
    }
    aim.size = sphereSize(aim.size * factor, sphere.bounds());
  };
  const onWheel = (event: WheelEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (fingers.size === 0) zoom(wheelFactor(event));
  };
  /** Safari alone: a trackpad pinch is an event of its own there. */
  let scale = 1;
  const onPinch = (event: Event) => {
    event.preventDefault();
    const now = (event as Event & { scale?: number }).scale ?? 1;
    if (event.type === 'gesturechange' && fingers.size === 0) zoom(now / scale);
    scale = event.type === 'gesturestart' ? 1 : now;
  };

  return {
    down(event) {
      if (event.button !== 0 || !event.isPrimary) return;
      rest();
      release();
      moved = false;
      resized = false;
      fingers.set(event.pointerId, pointOf(event));
      rebase();
      try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* the pointer already left */ }
      window.addEventListener('pointerdown', onOther, true);
      window.addEventListener('pointermove', onMove, true);
      window.addEventListener('pointerup', onUp, true);
      window.addEventListener('pointercancel', onUp, true);
    },
    key(event) {
      // With Ctrl or Cmd they are the browser's.
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const arrow = ARROWS[event.key];
      const factor = sphere.zooms() ? ZOOM_KEYS[event.key] : undefined;
      if (!arrow && !factor) return;
      event.preventDefault();
      if (factor) { zoom(factor); return; }
      rest();
      const step = event.shiftKey ? STEP_PX * 4 : STEP_PX;
      const box = sphere.box();
      sphere.settle({ ...box, ...keepInside({ left: box.left + arrow!.left * step, top: box.top + arrow!.top * step }, sphere.bounds(), box) }, false);
    },
    listen(node) {
      node.addEventListener('wheel', onWheel, { passive: false });
      node.addEventListener('gesturestart', onPinch);
      node.addEventListener('gesturechange', onPinch);
      return () => {
        node.removeEventListener('wheel', onWheel);
        node.removeEventListener('gesturestart', onPinch);
        node.removeEventListener('gesturechange', onPinch);
      };
    },
    active: () => aim !== null || (fingers.size > 0 && moved),
    moved: () => moved,
    stop() {
      release();
      rest();
    },
  };
}
