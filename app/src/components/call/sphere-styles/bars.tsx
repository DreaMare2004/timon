'use client';

import type { ReactElement } from 'react';
import type { Beat } from './beat';
import { DISC, VIEW_BOX } from './geometry';
import { useBeat } from './use-beat';

const WIDTH = 6;
const STEP = 10.5;
const REST = 7;
/** Height a full sound adds to each bar: the middle one carries the voice. */
const REACH = [20, 34, 45, 34, 20];

/** Height of a bar. Out of step with its neighbours, or the five would read as one. */
export function barHeight(index: number, beat: Beat): number {
  const sway = 0.72 + 0.28 * Math.sin(beat.seconds * (7.5 + index * 1.7) + index * 2.1);
  const wave = 0.5 + 0.5 * Math.sin(beat.seconds * 5 - index * 0.95);
  const breath = 0.5 + 0.5 * Math.sin(beat.seconds * 1.6 - index * 0.5);
  return REST + REACH[index]! * beat.level * sway + 14 * beat.work * wave ** 2 + 2 * breath * (beat.seconds > 0 ? 1 : 0);
}

function draw(svg: SVGSVGElement, beat: Beat): void {
  svg.querySelector('circle')!.setAttribute('r', (DISC + 4 * beat.swell * beat.push).toFixed(2));
  svg.querySelectorAll('rect').forEach((bar, index) => {
    const height = barHeight(index, beat);
    bar.setAttribute('height', height.toFixed(2));
    bar.setAttribute('y', (-height / 2).toFixed(2));
  });
}

/** Five bars on a disc of the theme's colour. */
export function Bars(): ReactElement {
  const ref = useBeat(draw);
  return (
    <svg ref={ref} viewBox={VIEW_BOX} className="size-full">
      <circle r={DISC} fill="hsl(var(--primary))" />
      {REACH.map((_, index) => (
        <rect key={index} x={(index - 2) * STEP - WIDTH / 2} y={-REST / 2} width={WIDTH} height={REST} rx={WIDTH / 2} fill="hsl(var(--primary-foreground))" />
      ))}
    </svg>
  );
}
