'use client';

/**
 * A line of chips that overflows: it fades where it hides some, and moves with
 * a finger (the browser's own scroll), the mouse wheel, or a press and pull.
 */
import { useEffect, type RefObject } from 'react';

/** Under this many pixels a press is a click, however unsteady the hand. */
const PULL_FROM = 5;
/** A line of text and a page, for the wheels that count in them. */
const LINE = 16;
/** The room the fade takes at an edge: wide enough that a chip is seen going out, wherever the edge cuts. */
const FADE = 56;

/** How far a vertical wheel moves the line; `0` hands the event over to the page. */
export function wheelStep(
  event: Pick<WheelEvent, 'deltaX' | 'deltaY' | 'deltaMode' | 'ctrlKey' | 'shiftKey'>,
  line: Pick<HTMLElement, 'scrollLeft' | 'scrollWidth' | 'clientWidth'>,
): number {
  // A zoom, or a gesture that is horizontal already: the browser does both.
  if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return 0;
  const rest = line.scrollWidth - line.clientWidth - line.scrollLeft;
  if (event.deltaY > 0 ? rest <= 1 : line.scrollLeft <= 1) return 0;
  return event.deltaY * (event.deltaMode === 1 ? LINE : event.deltaMode === 2 ? line.clientWidth : 1);
}

/** The least move that shows a chip whole, clear of the fade; `0` when it is. */
export function revealStep(chip: { left: number; right: number }, line: { left: number; right: number }): number {
  if (chip.left < line.left + FADE) return chip.left - line.left - FADE;
  if (chip.right > line.right - FADE) return Math.min(chip.right - line.right + FADE, chip.left - line.left - FADE);
  return 0;
}

/** `current`: what is chosen, shown whole when it changes; the line never moves otherwise. */
export function useRowScroll(row: RefObject<HTMLElement | null>, current: string | undefined): void {
  useEffect(() => {
    const node = row.current;
    if (!node) return;

    const paint = (): void => {
      const rest = node.scrollWidth - node.clientWidth - node.scrollLeft;
      node.style.setProperty('--fade-start', node.scrollLeft > 1 ? `${FADE}px` : '0px');
      node.style.setProperty('--fade-end', rest > 1 ? `${FADE}px` : '0px');
      node.toggleAttribute('data-overflows', node.scrollWidth - node.clientWidth > 1);
    };

    const wheel = (event: WheelEvent): void => {
      const step = wheelStep(event, node);
      if (step === 0) return;
      event.preventDefault();
      node.scrollLeft += step;
    };

    let press: { x: number; from: number; pointer: number } | null = null;
    let pulled = false;
    const down = (event: PointerEvent): void => {
      pulled = false;
      if (event.pointerType !== 'mouse' || event.button !== 0 || !node.hasAttribute('data-overflows')) return;
      press = { x: event.clientX, from: node.scrollLeft, pointer: event.pointerId };
    };
    const move = (event: PointerEvent): void => {
      if (!press || event.pointerId !== press.pointer) return;
      const by = event.clientX - press.x;
      if (!pulled && Math.abs(by) < PULL_FROM) return;
      if (!pulled) {
        pulled = true;
        node.setPointerCapture(press.pointer);
        node.setAttribute('data-pulled', '');
      }
      node.scrollLeft = press.from - by;
    };
    const up = (): void => {
      press = null;
      node.removeAttribute('data-pulled');
      // The click of this release comes right after it; a later one is a real one.
      if (pulled) setTimeout(() => { pulled = false; });
    };
    const click = (event: MouseEvent): void => {
      if (!pulled) return;
      pulled = false;
      event.preventDefault();
      event.stopPropagation();
    };
    // The browser would carry the link away instead of letting the line move.
    const carry = (event: DragEvent): void => event.preventDefault();

    paint();
    // The chips too: their counts arrive late and widen the row, not its box.
    const observer = new ResizeObserver(paint);
    observer.observe(node);
    for (const chip of Array.from(node.children)) observer.observe(chip);
    node.addEventListener('scroll', paint, { passive: true });
    node.addEventListener('wheel', wheel, { passive: false });
    node.addEventListener('pointerdown', down);
    node.addEventListener('pointermove', move);
    node.addEventListener('pointerup', up);
    node.addEventListener('pointercancel', up);
    node.addEventListener('click', click, true);
    node.addEventListener('dragstart', carry);
    // A press released outside before it became a pull.
    window.addEventListener('pointerup', up);
    return () => {
      observer.disconnect();
      node.removeEventListener('scroll', paint);
      node.removeEventListener('wheel', wheel);
      node.removeEventListener('pointerdown', down);
      node.removeEventListener('pointermove', move);
      node.removeEventListener('pointerup', up);
      node.removeEventListener('pointercancel', up);
      node.removeEventListener('click', click, true);
      node.removeEventListener('dragstart', carry);
      window.removeEventListener('pointerup', up);
    };
  }, [row]);

  useEffect(() => {
    const node = row.current;
    const chip = node?.querySelector('[aria-current="page"]');
    // A line with room for all stays where it is, and so does one being pulled.
    if (!node || !chip || node.scrollWidth - node.clientWidth <= 1 || node.hasAttribute('data-pulled')) return;
    // Not `scrollIntoView`, which would move the page's own scroll as well.
    node.scrollLeft += revealStep(chip.getBoundingClientRect(), node.getBoundingClientRect());
  }, [row, current]);
}
