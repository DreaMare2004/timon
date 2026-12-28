'use client';

import type { ReactElement } from 'react';
import { RESTING_BEAT, type Beat } from './beat';
import { VIEW_BOX } from './geometry';
import { useBeat } from './use-beat';

/** From the back to the front: each one turns its own way, and the one in front is whole. */
const LAYERS = [
  { radius: 40, opacity: 0.28, turn: 0.55, phase: 0 },
  { radius: 36.5, opacity: 0.5, turn: -0.75, phase: 2.1 },
  { radius: 32, opacity: 1, turn: 0.4, phase: 4.4 },
] as const;
const POINTS = 10;

/** A closed curve through points set around the centre, each pulled in or out. */
export function liquidPath(layer: number, beat: Beat): string {
  const { radius, turn, phase } = LAYERS[layer]!;
  const wave = 1.1 + 4.2 * beat.swell + 1.8 * beat.work;
  const spin = beat.drift * turn * 2.4 + beat.seconds * turn * (0.35 + 2 * beat.work);
  const size = radius + 3.5 * beat.swell * beat.push - 3 * beat.work;
  const points = Array.from({ length: POINTS }, (_, i) => {
    const angle = (i / POINTS) * 2 * Math.PI;
    const pull = 0.62 * Math.sin(2 * angle + phase + beat.seconds * 1.3) + 0.38 * Math.sin(3 * angle - phase - beat.seconds * 1.9);
    // Its own box is the end of it: a loud voice must not be cut square.
    const r = Math.min(48, size + wave * pull);
    return [Math.cos(angle + spin) * r, Math.sin(angle + spin) * r] as const;
  });
  const at = (i: number) => points[(i + POINTS) % POINTS]!;
  const n = (value: number) => value.toFixed(2);
  // Catmull-Rom through the points, written as cubic curves.
  const curves = points.map((_, i) => {
    const [before, from, to, after] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    return `C${n(from[0] + (to[0] - before[0]) / 6)} ${n(from[1] + (to[1] - before[1]) / 6)} `
      + `${n(to[0] - (after[0] - from[0]) / 6)} ${n(to[1] - (after[1] - from[1]) / 6)} ${n(to[0])} ${n(to[1])}`;
  });
  return `M${n(at(0)[0])} ${n(at(0)[1])}${curves.join('')}Z`;
}

function draw(svg: SVGSVGElement, beat: Beat): void {
  svg.querySelectorAll('path').forEach((path, layer) => { path.setAttribute('d', liquidPath(layer, beat)); });
}

/** Three sheets of the theme's colour that ripple over one another. */
export function Liquid(): ReactElement {
  const ref = useBeat(draw);
  return (
    <svg ref={ref} viewBox={VIEW_BOX} className="size-full">
      {LAYERS.map(({ opacity }, layer) => (
        <path key={layer} d={liquidPath(layer, RESTING_BEAT)} fill="hsl(var(--primary))" fillOpacity={opacity} />
      ))}
    </svg>
  );
}
