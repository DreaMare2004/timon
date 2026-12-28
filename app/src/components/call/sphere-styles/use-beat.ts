'use client';

import { useEffect, useRef, type RefObject } from 'react';
import { useCallSphere } from '@/lib/voice/sphere';
import { RESTING_BEAT, stepBeat, stillLight, type Beat } from './beat';

/**
 * Draws a flat style on its `<svg>`, one image per tick of the display and only
 * while someone can see it. `draw` writes attributes: React paints the figure
 * at rest once and is not asked again.
 */
export function useBeat(draw: (svg: SVGSVGElement, beat: Beat) => void): RefObject<SVGSVGElement | null> {
  const ref = useRef<SVGSVGElement>(null);
  const sphere = useCallSphere();
  const latest = useRef({ sphere, draw });
  latest.current = { sphere, draw };

  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const stillness = window.matchMedia('(prefers-reduced-motion: reduce)');
    let beat = RESTING_BEAT;
    let still = false;
    let raf = 0;
    let last: number | null = null;
    let shown = true;

    const tick = (now: number) => {
      raf = window.requestAnimationFrame(tick);
      const { sphere: { activity, levels }, draw: paint } = latest.current;
      const heard = { activity, ...levels() };
      if (stillness.matches) {
        if (!still) paint(svg, RESTING_BEAT);
        still = true;
        svg.style.opacity = stillLight(heard).toFixed(2);
        return;
      }
      if (still) { still = false; svg.style.opacity = ''; }
      beat = stepBeat(beat, heard, last === null ? 0 : now - last);
      last = now;
      paint(svg, beat);
    };
    const sync = () => {
      const run = shown && !document.hidden;
      if (run === (raf !== 0)) return;
      if (run) { last = null; raf = window.requestAnimationFrame(tick); }
      else { window.cancelAnimationFrame(raf); raf = 0; }
    };
    const sight = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((entries) => {
      shown = entries.at(-1)?.isIntersecting ?? true;
      sync();
    });
    sight?.observe(svg);
    document.addEventListener('visibilitychange', sync);
    sync();
    return () => {
      window.cancelAnimationFrame(raf);
      sight?.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);
  return ref;
}
