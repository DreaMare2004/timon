'use client';

import type { ReactElement } from 'react';
import type { Beat } from './beat';
import { DISC, VIEW_BOX } from './geometry';
import { useBeat } from './use-beat';

const RINGS = 4;
const GAP = 8.4;
const REST = 1.5;

/** One dot in the middle and rings of 6, 12, 18 and 24 around it. */
export const DOTS = Array.from({ length: RINGS + 1 }, (_, ring) => {
  const count = Math.max(1, ring * 6);
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * 2 * Math.PI + ring * 0.26;
    return { ring, angle, x: Math.cos(angle) * ring * GAP, y: Math.sin(angle) * ring * GAP };
  });
}).flat();

/** Size of a dot: rings of sound that leave the centre for the voice, and come to it for the person. */
export function dotRadius({ ring, angle }: { ring: number; angle: number }, beat: Beat): number {
  const wave = 0.5 + 0.5 * Math.cos(ring * 1.35 - beat.drift * 6);
  const sweep = Math.max(0, Math.cos(angle - beat.seconds * 3.2)) ** 3 * (ring > 0 ? 1 : 0);
  const middle = 1 - (ring / RINGS) * 0.35;
  const breath = 0.35 * wave * (beat.seconds > 0 ? 1 : 0);
  return Math.min(GAP / 2 - 0.2, REST + breath + 2.4 * beat.swell * middle * (0.25 + 0.75 * wave) + 1.7 * beat.work * sweep);
}

function draw(svg: SVGSVGElement, beat: Beat): void {
  svg.querySelectorAll<SVGCircleElement>('[data-dot]').forEach((dot, index) => {
    dot.setAttribute('r', dotRadius(DOTS[index]!, beat).toFixed(2));
  });
}

/** A field of dots on a quiet disc. */
export function Dots(): ReactElement {
  const ref = useBeat(draw);
  return (
    <svg ref={ref} viewBox={VIEW_BOX} className="size-full">
      <circle r={DISC + 1} fill="hsl(var(--muted))" />
      {DOTS.map(({ x, y }, index) => <circle key={index} data-dot="" cx={x.toFixed(2)} cy={y.toFixed(2)} r={REST} fill="hsl(var(--primary))" />)}
    </svg>
  );
}
