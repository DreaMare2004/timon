/**
 * The beams between agents that talk: the routes they take (the tree, or a
 * direct bow when the tree does not join the two), the node a message's name
 * lands on, the delegations read off the missions list, and the layer itself
 * driven frame by frame in a DOM, with the light kept readable when the
 * canvas is zoomed out.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { GraphLink } from './canvas-constellation';
import {
  beamReach, beamRoute, delegationsUnderWay, directLine, resolveShownNode, treeRoute, type BeamGraph,
} from './canvas-beams';

const link = (source: string, target: string): GraphLink => ({ source, target });

test('treeRoute climbs to the common manager, then goes down', () => {
  const links = [link('main', 'lead'), link('lead', 'coder'), link('lead', 'reviewer'), link('main', 'other')];
  const steps = treeRoute('coder', 'reviewer', links)!;
  assert.deepEqual(steps.map((s) => `${s.link.source}>${s.link.target}${s.up ? '^' : 'v'}`), ['lead>coder^', 'lead>reviewerv']);
  assert.equal(treeRoute('coder', 'other', links)!.length, 3);
});

test('two agents the tree does not join get a direct beam, not none', () => {
  // Two project leads of one workspace whose manager is not drawn: two roots.
  const links = [link('site.main', 'site.coder'), link('mail.main', 'mail.coder')];
  assert.equal(treeRoute('site.main', 'mail.main', links), null);
  assert.deepEqual(beamRoute('site.main', 'mail.main', links), { kind: 'direct' });
  assert.deepEqual(beamRoute('site.coder', 'mail.coder', []), { kind: 'direct' });
  assert.equal(beamRoute('site.coder', 'site.main', links).kind, 'tree');
  // Both agents behind one fold: the node itself flares.
  assert.deepEqual(beamRoute('site.main', 'site.main', links), { kind: 'here' });
});

test('a message names an agent: its node, its fold, its name in another case, or the main agent', () => {
  const shown = new Map([['timon.main', 1], ['TIMON.librarian', 1], ['telos.main', 1]]);
  const hidden = new Map([['timon.coder', 'timon.main']]);
  assert.equal(resolveShownNode('TIMON.librarian', shown, hidden, 'telos.main'), 'TIMON.librarian');
  assert.equal(resolveShownNode('timon.librarian', shown, hidden, 'telos.main'), 'TIMON.librarian');
  assert.equal(resolveShownNode('timon.coder', shown, hidden, 'telos.main'), 'timon.main', 'a folded agent lands on its fold');
  assert.equal(resolveShownNode('Timon.Coder', shown, hidden, 'telos.main'), 'timon.main');
  assert.equal(resolveShownNode('_main', shown, hidden, 'telos.main'), 'telos.main');
  assert.equal(resolveShownNode('orchestrator-wake', shown, hidden, 'telos.main'), null, 'a system sender is no node');
  assert.equal(resolveShownNode('_main', shown, hidden, null), null);
});

test('a delegation is read from parent_agent, or from the launching mission when the daemon does not send it', () => {
  const missions = [
    { id: 'pilot', agent_name: 'timon.main', status: 'running', turn_active: false },
    { id: 'a', agent_name: 'timon.coder', status: 'running', parent_agent: 'timon.main', turn_active: true },
    { id: 'b', agent_name: 'timon.reviewer', status: 'running', parent_mission_id: 'pilot', liveness: 'working' },
    // Between two turns, finished, or launched by itself: no exchange.
    { id: 'c', agent_name: 'timon.merger', status: 'running', parent_agent: 'timon.main', turn_active: false, liveness: 'idle' },
    { id: 'd', agent_name: 'timon.ops', status: 'completed', parent_agent: 'timon.main', turn_active: true },
    { id: 'e', agent_name: 'timon.main', status: 'running', parent_mission_id: 'pilot', turn_active: true },
    { id: 'f', agent_name: 'timon.release', status: 'running', parent_mission_id: 'gone', turn_active: true },
  ];
  assert.deepEqual(delegationsUnderWay(missions), [
    { from: 'timon.main', to: 'timon.coder' },
    { from: 'timon.main', to: 'timon.reviewer' },
  ]);
});

test('beamReach grows the light as the canvas zooms out, within bounds', () => {
  assert.equal(beamReach(1), 1);
  assert.equal(beamReach(2), 1);
  assert.ok(Math.abs(beamReach(0.3) - 3) < 1e-9);
  assert.equal(beamReach(0.05), 4);
  assert.equal(beamReach(0), 1);
  assert.equal(beamReach(Number.NaN), 1);
});

test('a direct beam runs from rim to rim, bowed off the straight line', () => {
  const pts = directLine([0, 0], [200, 0], 20, 30);
  assert.deepEqual(pts[0], [20, 0]);
  assert.deepEqual(pts.at(-1), [170, 0]);
  assert.ok(pts.some(([, y]) => Math.abs(y) > 10), 'the bow leaves the axis');
  assert.deepEqual(directLine([0, 0], [30, 0], 20, 20), [], 'two discs that touch: no room for a beam');
});

/* ─── the layer, frame by frame ─── */

async function setup() {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<svg id="graph"><g id="viewport"><path id="l1"/><path id="l2"/><g id="beams"/></g></svg>', { pretendToBeVisual: true });
  const queue: FrameRequestCallback[] = [];
  const install = (key: string, value: unknown) => Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  install('window', dom.window);
  install('MutationObserver', dom.window.MutationObserver);
  install('requestAnimationFrame', (cb: FrameRequestCallback) => { queue.push(cb); return queue.length; });
  install('cancelAnimationFrame', () => {});
  const doc = dom.window.document;
  const layer = doc.getElementById('beams') as unknown as SVGGElement;
  const paths = { l1: doc.getElementById('l1') as unknown as SVGPathElement, l2: doc.getElementById('l2') as unknown as SVGPathElement };
  const nodes = new Map<string, [number, number]>([
    ['lead', [0, 0]], ['coder', [-300, 300]], ['reviewer', [300, 300]], ['other', [900, 0]],
  ]);
  const links = [link('lead', 'coder'), link('lead', 'reviewer')];
  let zoom = 1;
  const graph: BeamGraph = {
    links: () => links,
    shownAs: (agent) => (nodes.has(agent) ? agent : null),
    centre: (id) => nodes.get(id) ?? null,
    radius: () => 22,
    zoom: () => zoom,
    linkPoints: (l) => [nodes.get(String(l.source))!, nodes.get(String(l.target))!],
    linkTint: () => 'hsl(var(--primary))',
    linkElement: (l) => (l === links[0] ? paths.l1 : paths.l2),
    gesturing: () => false,
  };
  let clock = performance.now();
  /** Runs the pending frame `n` times, 20 ms apart. */
  const frames = (n: number) => {
    for (let i = 0; i < n; i++) {
      clock += 20;
      const cb = queue.shift();
      if (!cb) return i;
      cb(clock);
    }
    return n;
  };
  const { beamLayer } = await import('./canvas-beams');
  const beams = beamLayer(layer, graph);
  return {
    beams, layer, paths, frames, setZoom: (k: number) => { zoom = k; }, pending: () => queue.length,
    done: () => { beams.dispose(); dom.window.close(); },
  };
}

test('a message along the tree sends a volley of beams, lights the branches and flares on the receiver', async () => {
  const t = await setup();
  try {
    t.beams.message('coder', 'reviewer');
    assert.equal(t.pending(), 1, 'the loop wakes at once');
    t.frames(30);
    const flying = t.layer.querySelectorAll('.beam').length;
    assert.ok(flying >= 2, `several beams in flight, got ${flying}`);
    assert.ok(t.paths.l1.classList.contains('active') || t.paths.l2.classList.contains('active'), 'the branch brightens');
    // About 850 graph units at 250 to 400 a second: the first beam lands within 3.5 s.
    let bloom: Element | null = null;
    for (let i = 0; i < 160 && !bloom; i++) { t.frames(1); bloom = t.layer.querySelector('.beam-flare-bloom'); }
    assert.ok(bloom, 'the receiver flares');
    assert.equal(bloom.getAttribute('cx'), '300');
    assert.equal(bloom.getAttribute('cy'), '300');
    assert.ok(Number(bloom.getAttribute('r')) > 22, 'the light stands out of the disc, not under it');
    t.frames(400);
    assert.equal(t.layer.querySelectorAll('.beam, .beam-flare').length, 0, 'it all lands and fades');
    assert.equal(t.pending(), 0, 'then the loop stops');
  } finally {
    t.done();
  }
});

test('a message between two agents the tree does not join still travels, straight across', async () => {
  const t = await setup();
  try {
    t.beams.message('reviewer', 'other');
    t.frames(12);
    assert.ok(t.layer.querySelectorAll('.beam').length >= 1, 'a direct beam leaves');
    assert.ok(!t.paths.l1.classList.contains('active') && !t.paths.l2.classList.contains('active'), 'no track is lit');
  } finally {
    t.done();
  }
});

test('a message from an agent off the canvas draws nothing and wakes nothing', async () => {
  const t = await setup();
  try {
    t.beams.message('orchestrator-wake', 'lead');
    assert.equal(t.pending(), 0);
    assert.equal(t.layer.querySelectorAll('.beam').length, 0);
  } finally {
    t.done();
  }
});

test('zoomed out, a beam is drawn larger in graph units so it keeps its size on screen', async () => {
  const radiusAt = async (zoom: number) => {
    const t = await setup();
    try {
      t.setZoom(zoom);
      t.beams.message('coder', 'reviewer');
      t.frames(3);
      return Number(t.layer.querySelector('.beam-core')!.getAttribute('r'));
    } finally {
      t.done();
    }
  };
  const near = await radiusAt(1);
  const far = await radiusAt(0.3);
  // The head breathes between 0.85 and 1.25 of its size: compare the smallest far one with the largest near one.
  assert.ok(near <= 3 * 1.25 && far >= 3 * 0.85 * 3 - 0.01, `core radius ${far} at 0.3 against ${near} at 1`);
  assert.ok(far * 0.3 >= 2.25, 'still a few pixels wide on screen');
});

test('a delegation keeps beams flowing until it ends', async () => {
  const t = await setup();
  try {
    t.beams.setDelegations([{ from: 'lead', to: 'coder' }]);
    t.frames(200);
    assert.ok(t.layer.querySelectorAll('.beam').length >= 1, 'still sending after four seconds');
    t.beams.setDelegations([]);
    t.frames(400);
    assert.equal(t.layer.querySelectorAll('.beam').length, 0);
  } finally {
    t.done();
  }
});
