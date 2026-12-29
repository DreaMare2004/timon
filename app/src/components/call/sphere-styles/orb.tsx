'use client';

import { createContext, useContext, useEffect, useRef, type ReactElement, type RefObject } from 'react';
import type { CallSphereContext } from '@/lib/voice/contract';
import { useCallSphere } from '@/lib/voice/sphere';
import { orbFrame, stillLight } from './orb-frame';
import { createOrbPainter, orbContext, releaseContext } from './orbkit/engine';
import type { OrbState, OrbVariant } from './orbkit/types';

/** An orb's shader is fetched when one is drawn, not with the app. */
export type OrbLoader = () => Promise<OrbVariant>;

/** Tells the sphere that this device cannot draw an orb: the default one takes its place. */
export const OrbUnavailable = createContext<() => void>(() => {});

/** How long a context the browser took back has to come back. */
const RESTORE_MS = 3000;

/** Pixels per CSS pixel: a phone pays for every one of them on its battery. */
export function orbRatio(phone: boolean): number {
  return Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2);
}

export const onPhone = (): boolean => window.matchMedia('(pointer: coarse)').matches;

/**
 * Draws an orb in `host` for as long as someone can see it. Returns what stops
 * it and gives its context back.
 */
function run(host: HTMLElement, variant: OrbVariant, sphere: RefObject<CallSphereContext>, unavailable: () => void): () => void {
  const canvas = document.createElement('canvas');
  const gl = orbContext(canvas);
  let painter = gl && createOrbPainter(gl, variant);
  if (!gl || !painter) {
    if (gl) releaseContext(gl);
    unavailable();
    return () => {};
  }
  canvas.style.cssText = 'display:block;width:100%;height:100%';
  host.appendChild(canvas);

  const phone = onPhone();
  const stillness = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Thirty images a second are enough on a phone.
  const target = phone ? 1 / 30 : 1 / 60;
  let raf = 0;
  let last: number | null = null;
  let seconds = 0;
  let shown = true;
  let giveUp: ReturnType<typeof setTimeout> | null = null;
  /** The look the still image shows, under reduced motion. */
  let posed: OrbState | null = null;
  /** Share of the full resolution, stepped down when the GPU cannot keep up. */
  let scale = 1;
  let smoothed = target;

  const fit = () => {
    const ratio = orbRatio(phone) * scale;
    canvas.width = Math.max(1, Math.round(host.clientWidth * ratio));
    canvas.height = Math.max(1, Math.round(host.clientHeight * ratio));
    painter?.resize(canvas.width, canvas.height);
    // A resized canvas is empty.
    posed = null;
  };

  const tick = (now: number) => {
    raf = window.requestAnimationFrame(tick);
    if (!painter) return;
    const elapsed = last === null ? target : (now - last) / 1000;
    if (phone && last !== null && elapsed < target - 0.004) return;
    last = now;
    const { activity, levels } = sphere.current;
    const heard = { activity, ...levels() };
    if (stillness.matches) {
      canvas.style.opacity = stillLight(heard).toFixed(2);
      // One picture per look, with no sound in it and no time gone by.
      const frame = orbFrame({ activity, person: 0, voice: 0 }, 0);
      if (posed !== frame.state) painter.draw(frame, 0, true);
      posed = frame.state;
      return;
    }
    if (posed) canvas.style.opacity = '';
    posed = null;
    const dt = Math.min(elapsed, 0.1);
    seconds += dt;
    painter.draw(orbFrame(heard, seconds), dt);

    // A stalled page says nothing of the GPU. The gap between the two
    // thresholds keeps the resolution from hunting.
    if (elapsed < 0.1) smoothed += (elapsed - smoothed) * 0.08;
    if (seconds <= 1.5) return;
    const next = smoothed > target * 1.75 ? Math.max(0.5, scale * 0.8) : smoothed < target * 1.1 ? Math.min(1, scale / 0.8) : scale;
    if (next === scale) return;
    scale = next;
    smoothed = target;
    fit();
    painter.draw(orbFrame(heard, seconds), 0);
  };

  /** Runs only while there is someone to see it. */
  const sync = () => {
    const go = shown && !document.hidden && painter !== null;
    if (go === (raf !== 0)) return;
    if (go) { last = null; raf = window.requestAnimationFrame(tick); }
    else { window.cancelAnimationFrame(raf); raf = 0; }
  };
  // A page in the background may only get its context back once it is seen.
  const wait = () => {
    if (!painter && giveUp === null && !document.hidden) giveUp = setTimeout(unavailable, RESTORE_MS);
  };
  const onLost = (event: Event) => {
    // Without this the browser never gives the context back.
    event.preventDefault();
    painter = null;
    sync();
    wait();
  };
  const onRestored = () => {
    if (giveUp !== null) clearTimeout(giveUp);
    giveUp = null;
    painter = createOrbPainter(gl, variant);
    if (!painter) { unavailable(); return; }
    fit();
    sync();
  };
  const onVisibility = () => { wait(); sync(); };

  const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit);
  const sight = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((entries) => {
    shown = entries.at(-1)?.isIntersecting ?? true;
    sync();
  });
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);
  document.addEventListener('visibilitychange', onVisibility);
  sizes?.observe(host);
  sight?.observe(host);
  fit();
  sync();

  return () => {
    window.cancelAnimationFrame(raf);
    if (giveUp !== null) clearTimeout(giveUp);
    sizes?.disconnect();
    sight?.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
    // Before the release below, which is a loss too.
    canvas.removeEventListener('webglcontextlost', onLost);
    canvas.removeEventListener('webglcontextrestored', onRestored);
    painter?.dispose();
    releaseContext(gl);
    canvas.remove();
  };
}

/** One of Timon's orbs, moving with the call. */
export function Orb({ load }: { load: OrbLoader }): ReactElement {
  const host = useRef<HTMLDivElement>(null);
  const sphere = useCallSphere();
  const latest = useRef(sphere);
  latest.current = sphere;
  const unavailable = useContext(OrbUnavailable);

  useEffect(() => {
    let gone = false;
    let stop = () => {};
    load().then(
      (variant) => { if (!gone && host.current) stop = run(host.current, variant, latest, unavailable); },
      () => { if (!gone) unavailable(); },
    );
    return () => { gone = true; stop(); };
  }, [load, unavailable]);

  // Inside the square the person holds: the ball then ends about where the microphone mark sits.
  return <div ref={host} className="absolute inset-[5%]" />;
}
