'use client';

/**
 * Pictures of the spheres the picker does not move. Browsers cap the live
 * WebGL contexts, so pictures are taken one per frame and no context is kept
 * once the last one is taken.
 */
import { useContext, useEffect, useRef, useState, type ReactElement } from 'react';
import { VoiceSphereInline } from '@/components/cockpit/voice-sphere-inline';
import { restingMotion } from '@/lib/voice-sphere-motion';
import { derivePalettes, isLightSurface } from '@/lib/voice-sphere-palette';
import { onPhone, orbRatio, OrbUnavailable, type OrbLoader } from './orb';
import { createOrbPainter, orbContext, releaseContext } from './orbkit/engine';
import type { OrbVariant } from './orbkit/types';

/** The one context the pictures of the orbs share. */
let studio: { canvas: HTMLCanvasElement; gl: WebGLRenderingContext } | null = null;
const waiting = new Set<() => void>();
let raf = 0;

function close(): void {
  window.cancelAnimationFrame(raf);
  raf = 0;
  if (studio) releaseContext(studio.gl);
  studio = null;
}

function next(): void {
  const [job] = waiting;
  try {
    if (job) { waiting.delete(job); job(); }
  } finally {
    if (waiting.size) raf = window.requestAnimationFrame(next);
    else close();
  }
}

/** Returns what takes the job back. */
function queue(job: () => void): () => void {
  waiting.add(job);
  if (!raf) raf = window.requestAnimationFrame(next);
  return () => {
    if (waiting.delete(job) && !waiting.size) close();
  };
}

/** Side of the picture in pixels, set on the canvas that shows it. */
function size(target: HTMLCanvasElement): number {
  target.width = target.height = Math.max(1, Math.round(target.clientWidth * orbRatio(onPhone())));
  return target.width;
}

/** `false` when this device cannot draw the orb. */
function photograph(target: HTMLCanvasElement, variant: OrbVariant): boolean {
  if (!studio || studio.gl.isContextLost()) {
    const canvas = document.createElement('canvas');
    const gl = orbContext(canvas);
    if (!gl) return false;
    studio = { canvas, gl };
  }
  const { canvas, gl } = studio;
  canvas.width = canvas.height = size(target);
  const painter = createOrbPainter(gl, variant);
  if (!painter) return false;
  painter.resize(canvas.width, canvas.height);
  painter.draw({ state: 'idle', input: 0, output: 0.3 }, 1, true);
  target.getContext('2d')?.drawImage(canvas, 0, 0);
  painter.dispose();
  return true;
}

/** An orb that keeps still, where the live one would be. */
export function OrbStill({ load }: { load: OrbLoader }): ReactElement {
  const ref = useRef<HTMLCanvasElement>(null);
  const unavailable = useContext(OrbUnavailable);
  useEffect(() => {
    let gone = false;
    let cancel = () => {};
    load().then(
      (variant) => {
        if (gone) return;
        cancel = queue(() => { if (ref.current && !photograph(ref.current, variant)) unavailable(); });
      },
      () => { if (!gone) unavailable(); },
    );
    return () => { gone = true; cancel(); };
  }, [load, unavailable]);
  return <canvas ref={ref} data-orb-still="" className="absolute left-[5%] top-[5%] size-[90%]" />;
}

/**
 * The default sphere keeping still. Its own component draws it; this is one
 * image of the same scene, on a context given back at once.
 */
export function SunStill({ className }: { className: string }): ReactElement {
  const ref = useRef<HTMLCanvasElement>(null);
  /** No WebGL: the sphere's own component then shows its plain sun. */
  const [plain, setPlain] = useState(false);
  useEffect(() => {
    let gone = false;
    let cancel = () => {};
    import('@/lib/voice-sphere-scene').then(({ createSphereScene }) => {
      if (gone) return;
      cancel = queue(() => {
        const target = ref.current;
        if (!target) return;
        const tokens = getComputedStyle(document.documentElement);
        const palette = derivePalettes(tokens.getPropertyValue('--primary')).listening;
        const side = size(target);
        try {
          const scene = createSphereScene(palette);
          scene.setPaper(isLightSurface(tokens.getPropertyValue('--background')));
          scene.resize(side, side, 1);
          scene.draw(restingMotion('listening'), palette, 1000);
          target.getContext('2d')?.drawImage(scene.canvas, 0, 0, side, side);
          scene.dispose();
        } catch { setPlain(true); }
      });
    }, () => { if (!gone) setPlain(true); });
    return () => { gone = true; cancel(); };
  }, []);
  if (plain) return <VoiceSphereInline state="listening" analyser={null} sample className={className} />;
  return (
    <div className={`${className} opacity-95 [mask-image:radial-gradient(closest-side,black_72%,transparent)]`} aria-hidden>
      <canvas ref={ref} className="size-full" />
    </div>
  );
}
