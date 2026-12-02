import type * as d3 from 'd3';
import type { CircleRing } from './canvas-arrangements';

type RingLayer = d3.Selection<SVGGElement, unknown, null, undefined>;

/** Points of the closed curve: enough for a smooth lasso, few enough to rebuild at every frame. */
const POINTS = 80;
/** Frames are drawn at most this often: the lasso trembles, it does not need 60 frames a second. */
const FRAME_MS = 1000 / 30;
/** Length the spark's dashes are measured in (`pathLength`), whatever the ring's size. */
const SPARK_SPAN = 1000;
const SPARK_LENGTH = 55;
/** Seconds the spark takes to run once round the ring. */
const SPARK_TURN_S = 11;

/**
 * One wave of the lasso's radius. Its harmonic is a whole number, so the
 * curve closes on itself; its speed and phase are drawn at random once, so
 * the lasso never repeats a visible cycle.
 */
type Wave = { harmonic: number; amplitude: number; speed: number; phase: number };

const between = (min: number, max: number) => min + Math.random() * (max - min);
const sign = () => (Math.random() < 0.5 ? -1 : 1);

// Slow, wide swells and a fine, quicker shiver; amplitudes are shares of the lasso's sway.
function drawWaves(): Wave[] {
  const spec: Array<[number, number, number]> = [
    [2, 0.34, 0.35], [3, 0.26, 0.5], [5, 0.18, 0.8], [7, 0.1, 1.3], [11, 0.07, 2.4], [17, 0.05, 3.6],
  ];
  return spec.map(([harmonic, amplitude, speed]) => ({
    harmonic,
    amplitude,
    speed: sign() * speed * between(0.8, 1.25),
    phase: between(0, 2 * Math.PI),
  }));
}

/** The lasso's sway in canvas units: a few pixels, more on a wide ring, never enough to bend it out of shape. */
const swayOf = (r: number) => Math.min(12, Math.max(3, r * 0.025));

/**
 * The closed curve through the ring's points, as a path: a Catmull-Rom
 * spline turned into cubic Beziers, so the lasso bends without corners.
 */
function lassoPath(ring: CircleRing, waves: readonly Wave[] | null, t: number): string {
  const sway = swayOf(ring.r);
  const xs = new Array<number>(POINTS);
  const ys = new Array<number>(POINTS);
  for (let i = 0; i < POINTS; i++) {
    const angle = (2 * Math.PI * i) / POINTS;
    let r = ring.r;
    if (waves) {
      for (const w of waves) r += sway * w.amplitude * Math.sin(w.harmonic * angle + w.speed * t + w.phase);
    }
    xs[i] = ring.x + Math.cos(angle) * r;
    ys[i] = ring.y + Math.sin(angle) * r;
  }
  const at = (i: number) => (i + POINTS) % POINTS;
  let d = `M${xs[0]!.toFixed(1)},${ys[0]!.toFixed(1)}`;
  for (let i = 0; i < POINTS; i++) {
    const p0 = at(i - 1);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    const c1x = xs[i]! + (xs[p2]! - xs[p0]!) / 6;
    const c1y = ys[i]! + (ys[p2]! - ys[p0]!) / 6;
    const c2x = xs[p2]! - (xs[p3]! - xs[i]!) / 6;
    const c2y = ys[p2]! - (ys[p3]! - ys[i]!) / 6;
    d += `C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${xs[p2]!.toFixed(1)},${ys[p2]!.toFixed(1)}`;
  }
  return `${d}Z`;
}

/** The glow's intensity, between 0.78 and 1: an irregular flicker made of three slow beats. */
function flickerOf(t: number, phase: number): number {
  const beat = Math.sin(t * 2.3 + phase) * 0.5 + Math.sin(t * 5.1 + phase * 2) * 0.3 + Math.sin(t * 11.7 + phase * 3) * 0.2;
  return 0.89 + 0.11 * beat;
}

/**
 * The ring the Circle arrangement lays its groups on, under the links and
 * the avatars: a lasso of light in the theme's primary colour, a near-white
 * core inside stacked glows, whose radius sways a few pixels and whose glow
 * flickers, with a spark running slowly round it.
 *
 * Only the path's `d`, the glow's opacity and the spark's offset change, at
 * most 30 times a second, and only while the ring is shown, the tab is
 * visible and no finger pans or pinches the canvas (`.gesturing`). For those
 * who ask the system for less motion it is a still, perfect circle. The
 * canvas moves it with its nodes when the ring grows, so the two never part.
 */
export function circleRingLayer(layer: RingLayer) {
  const waves = drawWaves();
  const flickerPhase = between(0, 2 * Math.PI);
  const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null;
  let shown: CircleRing | null = null;
  let lasso: d3.Selection<SVGGElement, unknown, null, undefined> | null = null;
  let frame = 0;
  let last = 0;

  const still = () => motion?.matches ?? false;
  const gesturing = () => layer.node()?.ownerSVGElement?.classList.contains('gesturing') ?? false;

  function build() {
    if (lasso) return lasso;
    const g = layer.append('g').attr('class', 'circle-ring-lasso');
    const glow = g.append('g').attr('class', 'circle-ring-glow');
    glow.append('path').attr('class', 'circle-ring-glow-wide');
    glow.append('path').attr('class', 'circle-ring-glow-near');
    g.append('path').attr('class', 'circle-ring-beam');
    g.append('path').attr('class', 'circle-ring-core');
    g.append('path').attr('class', 'circle-ring-spark-glow').attr('pathLength', SPARK_SPAN);
    g.append('path').attr('class', 'circle-ring-spark').attr('pathLength', SPARK_SPAN);
    g.selectAll<SVGPathElement, unknown>('.circle-ring-spark-glow, .circle-ring-spark')
      .attr('stroke-dasharray', `${SPARK_LENGTH} ${SPARK_SPAN - SPARK_LENGTH}`);
    lasso = g;
    return g;
  }

  function paint(now: number) {
    if (!shown) return;
    const g = build();
    const calm = still();
    const t = now / 1000;
    g.selectAll<SVGPathElement, unknown>('path').attr('d', lassoPath(shown, calm ? null : waves, t));
    // Function values: d3 reads a null from one as "remove", which a plain null argument does not type.
    const glow = calm ? null : flickerOf(t, flickerPhase).toFixed(3);
    const offset = calm ? null : (-((t / SPARK_TURN_S) * SPARK_SPAN) % SPARK_SPAN).toFixed(1);
    g.select('.circle-ring-glow').style('opacity', () => glow);
    g.selectAll<SVGPathElement, unknown>('.circle-ring-spark-glow, .circle-ring-spark')
      .style('display', () => (calm ? 'none' : null))
      .attr('stroke-dashoffset', () => offset);
  }

  function tick(now: number) {
    frame = 0;
    if (!shown || still() || document.hidden) return;
    frame = requestAnimationFrame(tick);
    if (now - last < FRAME_MS || gesturing()) return;
    last = now;
    paint(now);
  }

  function run() {
    if (frame || !shown || still() || document.hidden) return;
    frame = requestAnimationFrame(tick);
  }

  function halt() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  }

  // A hidden tab or a request for less motion stops the frames; coming back starts them again.
  const onVisibility = () => (document.hidden ? halt() : run());
  const onMotion = () => {
    if (still()) halt();
    paint(performance.now());
    run();
  };
  document.addEventListener('visibilitychange', onVisibility);
  motion?.addEventListener?.('change', onMotion);

  function draw(ring: CircleRing | null) {
    shown = ring && ring.r > 0 ? ring : null;
    if (!shown) {
      halt();
      lasso?.remove();
      lasso = null;
      return;
    }
    // Drawn at once: a growing ring follows its gliding nodes frame by frame.
    paint(performance.now());
    run();
  }

  return {
    draw,
    /** The ring on screen, where a growing one starts from. */
    get shown() { return shown; },
    dispose() {
      halt();
      document.removeEventListener('visibilitychange', onVisibility);
      motion?.removeEventListener?.('change', onMotion);
    },
  };
}
