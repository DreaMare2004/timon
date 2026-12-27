'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type MouseEvent, type PointerEvent } from 'react';
import { centreOf, controlsPoint, keepInside, type Bounds, type Box, type Size } from '@/lib/voice/frame-position';
import { createSphereHold } from './sphere-hold';

/** The canvas is drawn again at its size past this, in a gesture still going on: scaled further, it would be a blur. */
const REDRAW_AT = 1.5;

function write(node: HTMLElement, box: Box): void {
  const { style } = node;
  style.left = `${box.left}px`;
  style.top = `${box.top}px`;
  style.width = `${box.width}px`;
  style.height = `${box.height}px`;
}

/**
 * Where the call is painted, in and out of a gesture. It alone writes the
 * place of the stage: while the person drags or zooms, the elements are moved
 * without a render, the stage by a transform so that its canvas is not drawn
 * again for each step. `settle` tells where it ended.
 */
export function useCallHold({ box, bounds, kind, over, settle }: {
  box: Box;
  bounds: Bounds;
  kind: 'window' | 'sphere';
  over: boolean;
  settle(box: Box, resized: boolean): void;
}) {
  const stage = useRef<HTMLElement | null>(null);
  const guard = useRef<HTMLElement | null>(null);
  const controls = useRef<{ node: HTMLElement; size: Size } | null>(null);
  /** Where it is on screen now, and the box the stage's own size stands for. */
  const live = useRef(box);
  const drawn = useRef(box);
  const now = useRef({ bounds, kind, over, settle });
  now.current = { bounds, kind, over, settle };

  const [{ hold, paint, arrange }] = useState(() => {
    const place = () => {
      const held = controls.current;
      if (!held) return;
      const at = live.current;
      const { size, node } = held;
      const centre = centreOf(at);
      const point = now.current.over
        ? keepInside({ left: centre.left - size.width / 2, top: centre.top - size.height / 2 }, now.current.bounds, size)
        : controlsPoint(at, size, now.current.bounds);
      node.style.left = `${point.left - at.left}px`;
      node.style.top = `${point.top - at.top}px`;
    };
    const paintAt = (next: Box) => {
      live.current = next;
      const grown = next.width / drawn.current.width;
      if (stage.current) {
        if (grown > REDRAW_AT || grown < 1 / REDRAW_AT) write(stage.current, drawn.current = next);
        const base = drawn.current;
        stage.current.style.transform = next.left === base.left && next.top === base.top && next.width === base.width
          ? ''
          : `translate(${next.left - base.left}px, ${next.top - base.top}px) scale(${next.width / base.width})`;
      }
      if (guard.current) {
        const { style } = guard.current;
        style.left = `${next.left}px`;
        style.top = `${next.top}px`;
        if (now.current.kind === 'sphere') { style.width = `${next.width}px`; style.height = `${next.height}px`; }
      }
      place();
    };
    return {
      paint: paintAt,
      arrange(node: HTMLElement | null) {
        controls.current = node && { node, size: { width: node.offsetWidth, height: node.offsetHeight } };
        place();
      },
      hold: createSphereHold({
        box: () => live.current,
        bounds: () => now.current.bounds,
        zooms: () => now.current.kind === 'sphere',
        paint: paintAt,
        settle: (at, resized) => now.current.settle(at, resized),
      }),
    };
  });

  // On every render: whatever moved, the page is written once, before it is painted.
  useLayoutEffect(() => {
    if (hold.active()) { paint(live.current); return; }
    drawn.current = live.current = box;
    if (stage.current) {
      write(stage.current, box);
      stage.current.style.transform = '';
    }
    paint(box);
  });
  useEffect(() => { if (over) hold.stop(); }, [hold, over]);
  useEffect(() => () => hold.stop(), [hold]);

  return { stage, guard, live, hold, arrange };
}

/** Long enough to cross from the sphere to its controls, corners included. */
const LEAVE_MS = 600;
const LOOK_MS = 500;

/** Whether the person asks for the controls: the pointer or the focus is on the sphere or on them, or a finger called them. */
export function useAskedFor(moved: () => boolean, inside: (target: Node) => boolean) {
  const [near, setNear] = useState(false);
  const [called, setCalled] = useState(false);
  const leaving = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mouse = useRef(false);
  const come = useCallback(() => {
    if (leaving.current) clearTimeout(leaving.current);
    leaving.current = null;
    setNear(true);
  }, []);
  const leave = useCallback(() => {
    if (leaving.current) clearTimeout(leaving.current);
    leaving.current = setTimeout(() => setNear(false), LEAVE_MS);
  }, []);
  useEffect(() => () => { if (leaving.current) clearTimeout(leaving.current); }, []);
  // A finger has no way to leave: the next touch elsewhere is one.
  const within = useRef(inside);
  within.current = inside;
  useEffect(() => {
    if (!called) return;
    const elsewhere = (event: globalThis.PointerEvent) => { if (!within.current(event.target as Node)) setCalled(false); };
    document.addEventListener('pointerdown', elsewhere, true);
    return () => document.removeEventListener('pointerdown', elsewhere, true);
  }, [called]);

  const [stay] = useState(() => ({
    onPointerOver(event: PointerEvent<HTMLElement>) {
      mouse.current = event.pointerType !== 'touch';
      if (mouse.current) come();
    },
    onPointerOut(event: PointerEvent<HTMLElement>) { if (event.pointerType !== 'touch') leave(); },
    onFocus(_event: FocusEvent<HTMLElement>) { come(); },
    onBlur(_event: FocusEvent<HTMLElement>) { leave(); },
  }));
  const onPress = useCallback((event: MouseEvent<HTMLElement>) => {
    // A mouse is already there, and the end of a drag is no click. A keyboard or a screen reader clicks without a pointer.
    if (event.detail > 0 && (moved() || mouse.current)) return;
    setCalled((before) => !before);
  }, [moved]);
  return { asked: near || called, stay, onPress };
}

/**
 * Whether something of the page lies over the sphere: a dialog, a window. It
 * cannot be hovered any more, so its controls are shown for as long as it lasts.
 */
export function useCovered(watched: boolean, live: { readonly current: Box }, stage: { readonly current: HTMLElement | null }): boolean {
  const [covered, setCovered] = useState(false);
  useEffect(() => {
    if (!watched || typeof document.elementFromPoint !== 'function') { setCovered(false); return; }
    const look = () => {
      const centre = centreOf(live.current);
      const top = document.elementFromPoint(centre.left, centre.top);
      setCovered(!!top && !stage.current?.contains(top) && !top.hasAttribute('data-timon-call-guard'));
    };
    let picture = 0;
    const soon = () => { cancelAnimationFrame(picture); picture = requestAnimationFrame(look); };
    soon();
    // A dialog is a new child of the body, or a style on it: seen at once. The rest waits for the next look.
    const observer = new MutationObserver(soon);
    observer.observe(document.body, { childList: true, attributes: true, attributeFilter: ['style'] });
    const timer = setInterval(look, LOOK_MS);
    return () => { observer.disconnect(); clearInterval(timer); cancelAnimationFrame(picture); };
  }, [watched, live, stage]);
  return covered;
}
