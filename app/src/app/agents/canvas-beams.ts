/**
 * Beams: points of light that travel along the canvas's branches while two
 * agents talk — one has delegated a mission or a task to the other, or one
 * has just sent the other a message. A beam leaves the sender, follows the
 * tree (up to the two agents' common manager, then down), crosses the nodes
 * in between under their discs, and flares around the receiver's disc. The
 * branch it runs along brightens as it passes. Two agents the tree does not
 * join (two roots, a manager off the canvas) get a direct beam, light only,
 * with no track drawn; two agents folded into the same node make it flare.
 *
 * A beam keeps a readable size on screen however far the canvas is zoomed
 * out: drawn in graph units alone, it shrank to a pixel on a whole fleet.
 *
 * One `requestAnimationFrame` loop drives every beam, capped near 60 frames a
 * second, and stops when nothing is in flight, when the tab is hidden and
 * while a finger pans or carries a node (`.gesturing`). The glow is one SVG
 * filter on the whole layer, whose region is fitted to the beams each frame.
 * For those who ask the system for less motion, nothing travels: the branches
 * between the two agents stay lit instead.
 */

import { nodeId, type GraphLink } from './canvas-constellation';
import type { Point } from './canvas-elbow-links';

/** What the beams need of the graph's renderer (`constellationRenderer`). */
export type BeamGraph = {
  /** Every link on the canvas now, manager → report. */
  links(): readonly GraphLink[];
  /** The node that stands for an agent on screen (itself, or the folded node hiding it); null when not shown. */
  shownAs(agent: string): string | null;
  /** Centre of a node on screen. */
  centre(id: string): Point | null;
  /** Radius of a node's disc, in graph units. */
  radius(id: string): number;
  /** The canvas's zoom factor now (1 = graph units are pixels). */
  zoom(): number;
  linkPoints(link: GraphLink): Point[];
  linkTint(link: GraphLink): string;
  linkElement(link: GraphLink): SVGPathElement | undefined;
  /** A finger is panning, pinching or carrying a node. */
  gesturing(): boolean;
};

/** One leg of a route: a link, walked from report up to manager or the other way. */
export type RouteStep = { link: GraphLink; up: boolean };

/**
 * The way from one node to another along the tree: up from `from` to the
 * first manager the two share, then down to `to`. Null when they stand on
 * different trees, or are the same node.
 */
export function treeRoute(from: string, to: string, links: readonly GraphLink[]): RouteStep[] | null {
  if (from === to) return null;
  const parentLink = new Map<string, GraphLink>();
  for (const link of links) parentLink.set(nodeId(link.target), link);
  const chain = (start: string) => {
    const out = [start];
    const seen = new Set(out);
    for (let at = parentLink.get(start); at; at = parentLink.get(nodeId(at.source))) {
      const up = nodeId(at.source);
      if (seen.has(up)) break;
      seen.add(up);
      out.push(up);
    }
    return out;
  };
  const rising = chain(from);
  const falling = chain(to);
  const fallIndex = new Map(falling.map((id, i) => [id, i]));
  const meet = rising.findIndex((id) => fallIndex.has(id));
  if (meet < 0) return null;
  const steps: RouteStep[] = [];
  for (let i = 0; i < meet; i++) steps.push({ link: parentLink.get(rising[i]!)!, up: true });
  for (let i = fallIndex.get(rising[meet]!)! - 1; i >= 0; i--) steps.push({ link: parentLink.get(falling[i]!)!, up: false });
  return steps;
}

/**
 * How a beam goes from one node to another: along the tree when it joins
 * them, straight across when it does not, or nowhere when both agents stand
 * behind the same node (a fold): that node flares instead.
 */
export type BeamRoute =
  | { kind: 'tree'; steps: RouteStep[] }
  | { kind: 'direct' }
  | { kind: 'here' };

export function beamRoute(from: string, to: string, links: readonly GraphLink[]): BeamRoute {
  if (from === to) return { kind: 'here' };
  const steps = treeRoute(from, to, links);
  return steps?.length ? { kind: 'tree', steps } : { kind: 'direct' };
}

/**
 * The node on screen that stands for an agent named by a message or a
 * mission: the agent itself, or the fold hiding it. Names are matched
 * exactly first, then without regard to case (an agent addressed as
 * `timon.coder` while it is listed as `TIMON.coder`); the `_main` literal
 * some senders still use is the main agent, whatever it was renamed to.
 */
export function resolveShownNode(
  agent: string,
  shown: { has(id: string): boolean; keys(): Iterable<string> },
  hiddenOwner: ReadonlyMap<string, string>,
  mainName: string | null,
): string | null {
  const at = (name: string) => {
    const id = hiddenOwner.get(name) ?? name;
    return shown.has(id) ? id : null;
  };
  const exact = at(agent);
  if (exact) return exact;
  if (agent === '_main' && mainName) return at(mainName);
  const lower = agent.toLowerCase();
  for (const names of [shown.keys(), hiddenOwner.keys()]) {
    for (const name of names) if (name.toLowerCase() === lower) return at(name);
  }
  return null;
}

/**
 * How much bigger than its graph size a beam is drawn at a zoom factor: none
 * at a readable zoom, up to four times on a canvas zoomed out over a fleet,
 * so the light stays a few pixels wide on screen.
 */
export function beamReach(zoom: number): number {
  if (!Number.isFinite(zoom) || zoom <= 0) return 1;
  return Math.min(4, Math.max(1, 0.9 / zoom));
}

/** What a row of `GET /api/ui/missions` tells about a delegation. */
export type DelegatedMission = {
  id?: string | null;
  agent_name?: string | null;
  status?: string | null;
  /** The agent whose mission spawned this one, or created the Kanban task it runs. */
  parent_agent?: string | null;
  /** The mission that launched this one: its agent stands in for `parent_agent` when a daemon does not send it. */
  parent_mission_id?: string | null;
  turn_active?: boolean | null;
  liveness?: string | null;
};

/**
 * Delegations under way, launcher → executor: a mission another agent spawned,
 * or the mission of a task another agent's mission created, while it works.
 * A live process between two turns is not an exchange.
 */
export function delegationsUnderWay(missions: readonly DelegatedMission[]): { from: string; to: string }[] {
  const agentOf = new Map<string, string>();
  for (const m of missions) if (m.id && m.agent_name) agentOf.set(m.id, m.agent_name);
  const out = new Map<string, { from: string; to: string }>();
  for (const m of missions) {
    const from = m.parent_agent || (m.parent_mission_id ? agentOf.get(m.parent_mission_id) : undefined);
    const to = m.agent_name;
    if (m.status !== 'running' || !from || !to || from === to) continue;
    if (!m.turn_active && m.liveness !== 'working') continue;
    out.set(`${from}\u2192${to}`, { from, to });
  }
  return [...out.values()];
}

const routeKey = (steps: readonly RouteStep[]) =>
  steps.map((s) => `${nodeId(s.link.source)}>${nodeId(s.link.target)}${s.up ? '^' : 'v'}`).join('|');

/** A route laid out on screen: its points, their distance from the start, and the leg each point belongs to. */
type Line = { pts: Point[]; dist: number[]; leg: number[]; length: number };

function layLine(steps: readonly RouteStep[], graph: BeamGraph): Line | null {
  const pts: Point[] = [];
  const leg: number[] = [];
  steps.forEach((step, i) => {
    const start = nodeId(step.up ? step.link.target : step.link.source);
    const end = nodeId(step.up ? step.link.source : step.link.target);
    let own = graph.linkPoints(step.link);
    if (own.length < 2) {
      const a = graph.centre(start);
      const b = graph.centre(end);
      own = a && b ? (step.up ? [b, a] : [a, b]) : [];
    }
    if (step.up) own = [...own].reverse();
    // Between two legs the beam goes through the node they meet at, under its disc.
    if (i > 0) {
      const via = graph.centre(start);
      if (via) { pts.push(via); leg.push(i); }
    }
    for (const p of own) { pts.push(p); leg.push(i); }
  });
  if (pts.length < 2) return null;
  const dist = [0];
  for (let i = 1; i < pts.length; i++) dist.push(dist[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  const length = dist.at(-1)!;
  return length > 1 ? { pts, dist, leg, length } : null;
}

/** Points a direct beam's curve is drawn through. */
const DIRECT_SAMPLES = 24;

/**
 * A direct beam between two nodes the tree does not join: a light bow from
 * one disc's rim to the other's, always bent to the same side of its way so
 * the two directions of a pair do not run on top of each other.
 */
export function directLine(a: Point, b: Point, startGap: number, endGap: number): Point[] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const length = Math.hypot(dx, dy);
  if (length <= startGap + endGap + 1) return [];
  const ux = dx / length;
  const uy = dy / length;
  const p0: Point = [a[0] + ux * startGap, a[1] + uy * startGap];
  const p2: Point = [b[0] - ux * endGap, b[1] - uy * endGap];
  const bow = Math.min(length * 0.16, 140);
  const c: Point = [(p0[0] + p2[0]) / 2 - uy * bow, (p0[1] + p2[1]) / 2 + ux * bow];
  const out: Point[] = [];
  for (let i = 0; i <= DIRECT_SAMPLES; i++) {
    const t = i / DIRECT_SAMPLES;
    const u = 1 - t;
    out.push([u * u * p0[0] + 2 * u * t * c[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p2[1]]);
  }
  return out;
}

function layDirect(from: string, to: string, graph: BeamGraph): Line | null {
  const a = graph.centre(from);
  const b = graph.centre(to);
  if (!a || !b) return null;
  const pts = directLine(a, b, graph.radius(from) + 3, graph.radius(to) + 3);
  if (pts.length < 2) return null;
  const dist = [0];
  for (let i = 1; i < pts.length; i++) dist.push(dist[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  return { pts, dist, leg: pts.map(() => 0), length: dist.at(-1)! };
}

/** The point at `s` along the line, with the leg it is on. */
function pointAt(line: Line, s: number): { x: number; y: number; leg: number } {
  const at = Math.min(Math.max(s, 0), line.length);
  let lo = 0;
  let hi = line.dist.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (line.dist[mid]! <= at) lo = mid;
    else hi = mid;
  }
  const span = line.dist[hi]! - line.dist[lo]!;
  const t = span > 0 ? (at - line.dist[lo]!) / span : 0;
  const a = line.pts[lo]!;
  const b = line.pts[hi]!;
  return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, leg: line.leg[hi]! };
}

/* Graph units: the canvas zoom scales them like the rest of the drawing, and `beamReach` makes up for a far zoom. */
const SPEED_MIN = 250;
const SPEED_MAX = 400;
/** Beams in flight at once on one pair, and on the whole canvas. */
const PER_PAIR = 4;
const MAX_BEAMS = 40;
/** Pause between two beams of a delegation, drawn at random so the stream never ticks like a clock. */
const GAP_MIN_MS = 380;
const GAP_MAX_MS = 1300;
/** A message sends a short volley of beams, close together. */
const MESSAGE_BEAMS = 4;
const VOLLEY_GAP_MIN_MS = 170;
const VOLLEY_GAP_MAX_MS = 320;
/** How long, for those who ask for less motion, a message keeps its branches lit. */
const MESSAGE_HOLD_MS = 3200;
/** Two agents folded into one node: how often that node flares while they talk. */
const HERE_GAP_MS = 1500;
/** How long a branch stays lit after a beam has left it. */
const LIT_LINGER_MS = 420;
const FLARE_MS = 900;
/** Points the comet's tail is drawn through. */
const TAIL_SAMPLES = 9;
const FRAME_MS = 1000 / 62;
const SVG = 'http://www.w3.org/2000/svg';
/** Standard deviations of the glow's two blurs, in graph units at a readable zoom. */
const WIDE_BLUR = 4;
const TIGHT_BLUR = 1.4;

type Beam = {
  s: number;
  speed: number;
  /** Phase of the simulated depth, so beams in flight do not breathe in step. */
  phase: number;
  leg: number;
  tint: string;
  el: SVGGElement;
  gradient: SVGLinearGradientElement;
  trail: SVGPathElement;
  glow: SVGCircleElement;
  core: SVGCircleElement;
};

type Pair = {
  from: string;
  to: string;
  /** The nodes on screen that stand for the two agents, when both are shown. */
  fromNode: string | null;
  toNode: string | null;
  route: BeamRoute | null;
  key: string;
  tints: string[];
  line: Line | null;
  beams: Beam[];
  delegated: boolean;
  /** Beams of a message still to send. */
  volley: number;
  /** Reduced motion: until when a message keeps the branches lit. */
  messageUntil: number;
  nextAt: number;
};

type Flare = {
  /** Where the beam arrived, at the rim of the disc. */
  x: number;
  y: number;
  /** The receiver's disc. */
  cx: number;
  cy: number;
  r: number;
  reach: number;
  born: number;
  el: SVGGElement;
  bloom: SVGCircleElement;
  ring: SVGCircleElement;
  star: SVGGElement;
  core: SVGCircleElement;
};

const between = (min: number, max: number) => min + Math.random() * (max - min);
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const fmt = (n: number) => Math.round(n * 100) / 100;
const PRIMARY = 'hsl(var(--primary))';

export function beamLayer(layer: SVGGElement, graph: BeamGraph) {
  const doc = layer.ownerDocument;
  const make = <K extends keyof SVGElementTagNameMap>(tag: K, parent: Element, cls?: string): SVGElementTagNameMap[K] => {
    const el = doc.createElementNS(SVG, tag) as SVGElementTagNameMap[K];
    if (cls) el.setAttribute('class', cls);
    parent.appendChild(el);
    return el;
  };
  const uid = `beam-${Math.random().toString(36).slice(2, 8)}`;
  const defs = make('defs', layer);
  // Two blurs merged under the sharp drawing: a wide soft halo and a tight hot one.
  const filter = make('filter', defs);
  filter.id = `${uid}-glow`;
  filter.setAttribute('filterUnits', 'userSpaceOnUse');
  filter.setAttribute('color-interpolation-filters', 'sRGB');
  const wide = make('feGaussianBlur', filter);
  wide.setAttribute('in', 'SourceGraphic');
  wide.setAttribute('stdDeviation', String(WIDE_BLUR));
  wide.setAttribute('result', 'wide');
  const tight = make('feGaussianBlur', filter);
  tight.setAttribute('in', 'SourceGraphic');
  tight.setAttribute('stdDeviation', String(TIGHT_BLUR));
  tight.setAttribute('result', 'tight');
  const merge = make('feMerge', filter);
  for (const input of ['wide', 'wide', 'tight', 'SourceGraphic']) make('feMergeNode', merge).setAttribute('in', input);
  const glowGroup = make('g', layer, 'beams-lit');
  glowGroup.setAttribute('filter', `url(#${filter.id})`);

  const pairs = new Map<string, Pair>();
  const flares: Flare[] = [];
  /** Links lit by a beam, until when. */
  const litUntil = new Map<GraphLink, number>();
  const lit = new Set<SVGPathElement>();
  let beamCount = 0;
  let serial = 0;
  let raf = 0;
  let last = 0;
  let lastPaint = 0;
  let blurReach = 1;
  let staticTimer: ReturnType<typeof setTimeout> | null = null;
  let disposed = false;

  const motion = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const still = () => !!motion?.matches;

  function routePair(pair: Pair) {
    const from = graph.shownAs(pair.from);
    const to = graph.shownAs(pair.to);
    const route = from && to ? beamRoute(from, to, graph.links()) : null;
    const key = !route ? '' : route.kind === 'tree' ? routeKey(route.steps) : `${route.kind}:${from}>${to}`;
    if (key !== pair.key) {
      // The tree changed under the beams: they would jump, so they go.
      for (const beam of pair.beams) dropBeam(beam);
      pair.beams = [];
    }
    pair.fromNode = from;
    pair.toNode = to;
    pair.route = route;
    pair.key = key;
    pair.tints = route?.kind === 'tree' ? route.steps.map((s) => graph.linkTint(s.link)) : [PRIMARY];
  }

  function pairOf(from: string, to: string): Pair {
    const key = `${from}→${to}`;
    let pair = pairs.get(key);
    if (!pair) {
      pair = {
        from, to, fromNode: null, toNode: null, route: null, key: '', tints: [], line: null, beams: [],
        delegated: false, volley: 0, messageUntil: 0, nextAt: 0,
      };
      routePair(pair);
      pairs.set(key, pair);
    }
    return pair;
  }

  const sending = (pair: Pair) => pair.route !== null && (pair.delegated || pair.volley > 0);

  function spawn(pair: Pair) {
    const el = make('g', glowGroup, 'beam');
    const gradient = make('linearGradient', el);
    gradient.id = `${uid}-${serial++}`;
    gradient.setAttribute('gradientUnits', 'userSpaceOnUse');
    for (const [offset, cls] of [['0', 'beam-stop-tail'], ['0.62', 'beam-stop-mid'], ['1', 'beam-stop-head']] as const) {
      make('stop', gradient, cls).setAttribute('offset', offset);
    }
    const trail = make('path', el, 'beam-trail');
    trail.setAttribute('fill', `url(#${gradient.id})`);
    const glow = make('circle', el, 'beam-glow');
    const core = make('circle', el, 'beam-core');
    const tint = pair.tints[0] ?? PRIMARY;
    el.style.setProperty('--beam', tint);
    pair.beams.push({ s: 0, speed: between(SPEED_MIN, SPEED_MAX), phase: Math.random() * Math.PI * 2, leg: 0, tint, el, gradient, trail, glow, core });
    beamCount += 1;
  }

  function dropBeam(beam: Beam) {
    beam.el.remove();
    beamCount -= 1;
  }

  /** A beam arrived at `at`, on the rim of `node`'s disc: the disc flares. */
  function flare(at: Point, node: string | null, tint: string, now: number, reach: number) {
    const centre = node ? graph.centre(node) : null;
    const [cx, cy] = centre ?? at;
    const r = centre && node ? graph.radius(node) : 4;
    const el = make('g', glowGroup, 'beam-flare');
    el.style.setProperty('--beam', tint);
    // Under the node's disc (the layer is): what shows is a halo around it.
    const bloom = make('circle', el, 'beam-flare-bloom');
    const ring = make('circle', el, 'beam-flare-ring');
    const star = make('g', el, 'beam-flare-star');
    make('ellipse', star).setAttribute('rx', '13');
    const cross = make('ellipse', star);
    cross.setAttribute('rx', '13');
    cross.setAttribute('transform', 'rotate(90)');
    for (const e of Array.from(star.children)) e.setAttribute('ry', '1.1');
    const core = make('circle', el, 'beam-flare-core');
    flares.push({ x: at[0], y: at[1], cx, cy, r, reach, born: now, el, bloom, ring, star, core });
  }

  /** Draws one beam where it stands: a breathing hot head and a tapered comet tail behind it. */
  function paintBeam(beam: Beam, line: Line, now: number, box: number[], reach: number) {
    const head = pointAt(line, beam.s);
    // Simulated depth: the beam swells and brightens as if it came closer, then recedes.
    const depth = 0.5 + 0.5 * Math.sin(beam.phase + now / 420);
    const scale = (0.85 + 0.4 * depth) * reach;
    beam.glow.setAttribute('cx', String(fmt(head.x)));
    beam.glow.setAttribute('cy', String(fmt(head.y)));
    beam.glow.setAttribute('r', String(fmt(7.5 * scale)));
    beam.glow.style.opacity = String(fmt(0.6 + 0.35 * depth));
    beam.core.setAttribute('cx', String(fmt(head.x)));
    beam.core.setAttribute('cy', String(fmt(head.y)));
    beam.core.setAttribute('r', String(fmt(3 * scale)));
    const tailLength = Math.min(beam.s, beam.speed * 0.3 * (0.85 + 0.3 * depth) * Math.sqrt(reach));
    const samples: { x: number; y: number }[] = [];
    for (let i = 0; i <= TAIL_SAMPLES; i++) samples.push(pointAt(line, beam.s - (tailLength * i) / TAIL_SAMPLES));
    const width = 4.4 * scale;
    const left: string[] = [];
    const right: string[] = [];
    samples.forEach((p, i) => {
      const before = samples[Math.max(0, i - 1)]!;
      const after = samples[Math.min(samples.length - 1, i + 1)]!;
      const dx = before.x - after.x;
      const dy = before.y - after.y;
      const len = Math.hypot(dx, dy) || 1;
      const half = width * (1 - i / TAIL_SAMPLES) ** 1.4;
      const nx = (-dy / len) * half;
      const ny = (dx / len) * half;
      left.push(`${fmt(p.x + nx)} ${fmt(p.y + ny)}`);
      right.push(`${fmt(p.x - nx)} ${fmt(p.y - ny)}`);
      box[0] = Math.min(box[0]!, p.x);
      box[1] = Math.min(box[1]!, p.y);
      box[2] = Math.max(box[2]!, p.x);
      box[3] = Math.max(box[3]!, p.y);
    });
    beam.trail.setAttribute('d', tailLength > 0.5 ? `M ${left.join(' L ')} L ${right.reverse().join(' L ')} Z` : '');
    const tail = samples.at(-1)!;
    beam.gradient.setAttribute('x1', String(fmt(tail.x)));
    beam.gradient.setAttribute('y1', String(fmt(tail.y)));
    beam.gradient.setAttribute('x2', String(fmt(head.x)));
    beam.gradient.setAttribute('y2', String(fmt(head.y)));
    return head;
  }

  function paintFlare(f: Flare, now: number, box: number[]): boolean {
    const p = (now - f.born) / FLARE_MS;
    if (p >= 1) { f.el.remove(); return false; }
    const out = easeOut(p);
    const reach = f.reach;
    // A soft light swells around the disc, then a ring leaves it and fades.
    f.bloom.setAttribute('cx', String(fmt(f.cx)));
    f.bloom.setAttribute('cy', String(fmt(f.cy)));
    f.bloom.setAttribute('r', String(fmt(f.r + (3 + 8 * out) * reach)));
    f.bloom.style.opacity = String(fmt(0.4 * (1 - p) * Math.min(1, p * 6)));
    f.ring.setAttribute('cx', String(fmt(f.cx)));
    f.ring.setAttribute('cy', String(fmt(f.cy)));
    f.ring.setAttribute('r', String(fmt(f.r + (2 + 26 * out) * reach)));
    f.ring.style.strokeWidth = String(fmt(2.4 * reach * (1 - p)));
    f.ring.style.opacity = String(fmt(1 - p));
    f.star.setAttribute('transform', `translate(${fmt(f.x)} ${fmt(f.y)}) rotate(${fmt(45 * out)}) scale(${fmt((0.5 + 1.1 * out) * reach)})`);
    f.star.style.opacity = String(fmt(1 - p * p));
    f.core.setAttribute('cx', String(fmt(f.x)));
    f.core.setAttribute('cy', String(fmt(f.y)));
    f.core.setAttribute('r', String(fmt(5 * reach * (1 - out))));
    const pad = f.r + 32 * reach;
    box[0] = Math.min(box[0]!, f.cx - pad, f.x - 20 * reach);
    box[1] = Math.min(box[1]!, f.cy - pad, f.y - 20 * reach);
    box[2] = Math.max(box[2]!, f.cx + pad, f.x + 20 * reach);
    box[3] = Math.max(box[3]!, f.cy + pad, f.y + 20 * reach);
    return true;
  }

  function setLit(next: Set<SVGPathElement>) {
    for (const el of lit) if (!next.has(el)) el.classList.remove('active');
    for (const el of next) if (!lit.has(el)) el.classList.add('active');
    lit.clear();
    for (const el of next) lit.add(el);
  }

  function layPair(pair: Pair): Line | null {
    const route = pair.route;
    if (!route || route.kind === 'here') return null;
    if (route.kind === 'tree') return layLine(route.steps, graph);
    return pair.fromNode && pair.toNode ? layDirect(pair.fromNode, pair.toNode, graph) : null;
  }

  function step(now: number) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    const reach = beamReach(graph.zoom());
    if (Math.abs(reach - blurReach) > 0.05) {
      blurReach = reach;
      wide.setAttribute('stdDeviation', String(fmt(WIDE_BLUR * reach)));
      tight.setAttribute('stdDeviation', String(fmt(TIGHT_BLUR * reach)));
    }
    const box = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [key, pair] of pairs) {
      if (pair.route?.kind === 'here') {
        // Both agents behind one node: no way to travel, the node flares.
        if (sending(pair) && now >= pair.nextAt && pair.toNode) {
          const centre = graph.centre(pair.toNode);
          if (centre) flare([centre[0], centre[1] - graph.radius(pair.toNode)], pair.toNode, pair.tints[0] ?? PRIMARY, now, reach);
          if (pair.volley > 0) pair.volley = 0;
          pair.nextAt = now + HERE_GAP_MS;
        }
        if (!sending(pair)) pairs.delete(key);
        continue;
      }
      pair.line = layPair(pair);
      const line = pair.line;
      if (line && sending(pair) && now >= pair.nextAt && pair.beams.length < PER_PAIR && beamCount < MAX_BEAMS) {
        spawn(pair);
        if (pair.volley > 0) {
          pair.volley -= 1;
          pair.nextAt = now + between(VOLLEY_GAP_MIN_MS, VOLLEY_GAP_MAX_MS);
        } else {
          // Now and then two beams close together, as a burst of exchange.
          pair.nextAt = now + (Math.random() < 0.2 ? between(120, 220) : between(GAP_MIN_MS, GAP_MAX_MS));
        }
      }
      // A message whose agents are not on the canvas is not kept waiting for them.
      if (!line && !pair.delegated) pair.volley = 0;
      const route = pair.route;
      pair.beams = pair.beams.filter((beam) => {
        if (!line) { dropBeam(beam); return false; }
        beam.s += beam.speed * dt;
        if (beam.s >= line.length) {
          flare(line.pts.at(-1)!, pair.toNode, beam.tint, now, reach);
          dropBeam(beam);
          return false;
        }
        const head = paintBeam(beam, line, now, box, reach);
        if (head.leg !== beam.leg) {
          beam.leg = head.leg;
          const tint = pair.tints[head.leg] ?? beam.tint;
          if (tint !== beam.tint) { beam.tint = tint; beam.el.style.setProperty('--beam', tint); }
        }
        const link = route?.kind === 'tree' ? route.steps[head.leg]?.link : undefined;
        if (link) litUntil.set(link, now + LIT_LINGER_MS);
        return true;
      });
      if (!pair.beams.length && !sending(pair)) pairs.delete(key);
    }
    for (let i = flares.length - 1; i >= 0; i--) if (!paintFlare(flares[i]!, now, box)) flares.splice(i, 1);
    const next = new Set<SVGPathElement>();
    for (const [link, until] of litUntil) {
      const el = until > now ? graph.linkElement(link) : undefined;
      if (el) next.add(el);
      else litUntil.delete(link);
    }
    setLit(next);
    if (box[0]! <= box[2]!) {
      const pad = 26 * reach;
      filter.setAttribute('x', String(fmt(box[0]! - pad)));
      filter.setAttribute('y', String(fmt(box[1]! - pad)));
      filter.setAttribute('width', String(fmt(box[2]! - box[0]! + pad * 2)));
      filter.setAttribute('height', String(fmt(box[3]! - box[1]! + pad * 2)));
    }
  }

  /** Something moves or fades: a pair that cannot be routed (an agent off the canvas) waits without a loop. */
  const busy = () => flares.length > 0 || litUntil.size > 0
    || [...pairs.values()].some((pair) => pair.beams.length > 0 || sending(pair));

  function frame(now: number) {
    raf = 0;
    if (disposed || still() || doc.hidden || graph.gesturing() || !busy()) return;
    if (now - lastPaint >= FRAME_MS - 1) {
      lastPaint = now;
      step(now);
    }
    if (busy()) raf = requestAnimationFrame(frame);
  }

  function wake() {
    if (disposed) return;
    if (still()) { paintStill(); return; }
    if (raf || doc.hidden || graph.gesturing() || !busy()) return;
    // A pause (hidden tab, gesture) is not time the beams travelled.
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  /** Reduced motion: the branches between agents that talk stay lit, and nothing travels. */
  function paintStill() {
    if (staticTimer) { clearTimeout(staticTimer); staticTimer = null; }
    for (const pair of pairs.values()) for (const beam of pair.beams) dropBeam(beam);
    for (const f of flares) f.el.remove();
    flares.length = 0;
    litUntil.clear();
    const now = performance.now();
    const next = new Set<SVGPathElement>();
    let wakeAt = Infinity;
    for (const [key, pair] of pairs) {
      pair.beams = [];
      pair.volley = 0;
      if (!pair.route || !(pair.delegated || now < pair.messageUntil)) { pairs.delete(key); continue; }
      if (!pair.delegated) wakeAt = Math.min(wakeAt, pair.messageUntil);
      if (pair.route.kind !== 'tree') continue;
      for (const s of pair.route.steps) {
        const el = graph.linkElement(s.link);
        if (el) next.add(el);
      }
    }
    setLit(next);
    if (wakeAt < Infinity) staticTimer = setTimeout(paintStill, Math.max(50, wakeAt - now + 20));
  }

  /** The delegations under way, sender → receiver; any pair not listed stops once its beams land. */
  function setDelegations(list: readonly { from: string; to: string }[]) {
    const now = performance.now();
    const wanted = new Set<string>();
    for (const { from, to } of list) {
      if (!from || !to || from === to) continue;
      const pair = pairOf(from, to);
      wanted.add(`${from}→${to}`);
      if (!pair.delegated) { pair.delegated = true; pair.nextAt = now; }
    }
    for (const [key, pair] of pairs) if (!wanted.has(key)) pair.delegated = false;
    wake();
  }

  /** A message just went from one agent to another: a short volley of beams follows it at once. */
  function message(from: string, to: string) {
    if (!from || !to || from === to) return;
    const now = performance.now();
    const pair = pairOf(from, to);
    // The pair may have been laid out before the agents were on the canvas.
    if (!pair.route) routePair(pair);
    // An agent off the canvas (a system sender, another account's agent): nothing to draw, nothing kept.
    if (!pair.route) {
      if (!pair.delegated) pairs.delete(`${from}→${to}`);
      return;
    }
    pair.volley = Math.min(PER_PAIR * 2, pair.volley + MESSAGE_BEAMS);
    pair.messageUntil = Math.max(pair.messageUntil, now + MESSAGE_HOLD_MS);
    pair.nextAt = Math.min(pair.nextAt, now);
    wake();
  }

  /** The graph was redrawn (fold, reload, style): routes and colours are worked out again. */
  function refresh() {
    for (const pair of pairs.values()) routePair(pair);
    // A redraw rebuilt the link elements: whatever was lit is lit again on the new ones.
    for (const el of lit) el.classList.remove('active');
    lit.clear();
    if (still()) paintStill();
    else wake();
  }

  const onVisible = () => wake();
  doc.addEventListener('visibilitychange', onVisible);
  const onMotion = () => { if (still()) paintStill(); else { setLit(new Set()); wake(); } };
  motion?.addEventListener?.('change', onMotion);
  const host = layer.ownerSVGElement;
  const watchGesture = host && typeof MutationObserver !== 'undefined'
    ? new MutationObserver(() => { if (!graph.gesturing()) wake(); })
    : null;
  if (host) watchGesture?.observe(host, { attributes: true, attributeFilter: ['class'] });

  function dispose() {
    disposed = true;
    if (raf) cancelAnimationFrame(raf);
    if (staticTimer) clearTimeout(staticTimer);
    doc.removeEventListener('visibilitychange', onVisible);
    motion?.removeEventListener?.('change', onMotion);
    watchGesture?.disconnect();
    setLit(new Set());
    layer.replaceChildren();
  }

  return { setDelegations, message, refresh, dispose };
}

/**
 * The beams' look. The colour of a beam is its branch's (`--beam`), pulled
 * light enough to glow on a dark page and dark enough to read on a light one.
 * On a dark page the head is white hot and the layer adds its light to what
 * is under it, as light does; on a light page white would vanish into the
 * page, so the head is a white bead rimmed with the beam's colour and the
 * tail ends in that colour.
 */
export const BEAM_CSS = `
  #beams { pointer-events: none; }
  .dark #beams { mix-blend-mode: screen; }
  @supports (mix-blend-mode: plus-lighter) { .dark #beams { mix-blend-mode: plus-lighter; } }
  :is(.beam, .beam-flare) { --beam-hot: var(--beam, hsl(var(--primary))); }
  @supports (color: oklch(from red l c h)) {
    .dark :is(.beam, .beam-flare) { --beam-hot: oklch(from var(--beam, hsl(var(--primary))) clamp(.74, l, .9) c h); }
    :root:not(.dark) :is(.beam, .beam-flare) { --beam-hot: oklch(from var(--beam, hsl(var(--primary))) clamp(.48, l, .62) c h); }
  }
  .beam-stop-tail { stop-color: var(--beam-hot); stop-opacity: 0; }
  .beam-stop-mid { stop-color: var(--beam-hot); stop-opacity: .6; }
  .beam-stop-head { stop-color: #fff; stop-opacity: .95; }
  .beam-glow { fill: var(--beam-hot); }
  .beam-core { fill: #fff; }
  .beam-flare-bloom { fill: var(--beam-hot); }
  .beam-flare-ring { fill: none; stroke: var(--beam-hot); }
  .beam-flare-star ellipse { fill: var(--beam-hot); }
  .beam-flare-core { fill: #fff; }
  :root:not(.dark) .beam-stop-head { stop-color: var(--beam-hot); }
  :root:not(.dark) :is(.beam-core, .beam-flare-core) { stroke: var(--beam-hot); stroke-width: 1.4px; }
`;
