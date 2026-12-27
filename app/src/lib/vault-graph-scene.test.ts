import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3, type PerspectiveCamera } from 'three';
import { packagePart } from '@/lib/package-client-test-dom';

type SceneNode = { id: string; title: string; folder: string; degree: number; x?: number; y?: number; z?: number };
type SceneRenderer = {
  domElement: HTMLCanvasElement;
  setPixelRatio(value: number): void;
  setSize(width: number, height: number, updateStyle?: boolean): void;
  setClearColor(...args: unknown[]): void;
  render(scene: unknown, camera: unknown): void;
  dispose(): void;
  forceContextLoss(): void;
};
type Scene = { setRotation(on: boolean): void; render(): void; resize(width: number, height: number): void; destroy(): void; readonly isMoving: boolean };

/** A HiDPI screen: the drawing buffer is twice the panel it is shown in. */
const PIXEL_RATIO = 2;

/** The scene on a fake renderer that sizes its canvas as three's does, and
 *  keeps the camera it was asked to draw with. */
async function harness(width: number, height: number) {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<!doctype html><body><div></div></body>');
  Object.assign(globalThis, { window: dom.window, document: dom.window.document });
  Object.defineProperty(dom.window, 'devicePixelRatio', { value: PIXEL_RATIO });
  const { VaultGraphScene } = await packagePart<{ VaultGraphScene: new (options: object) => Scene }>('vault', ['vault-graph-scene.ts']);

  const canvas = dom.window.document.createElement('canvas');
  let camera: PerspectiveCamera | null = null;
  let ratio = 1;
  const renderer: SceneRenderer = {
    domElement: canvas,
    setPixelRatio: (value) => { ratio = value; },
    setSize: (w, h, updateStyle) => {
      canvas.width = w * ratio;
      canvas.height = h * ratio;
      if (updateStyle !== false) Object.assign(canvas.style, { width: `${w}px`, height: `${h}px` });
    },
    setClearColor: () => undefined,
    render: (_scene, drawn) => { camera = drawn as PerspectiveCamera; },
    dispose: () => undefined,
    forceContextLoss: () => undefined,
  };

  const nodes: SceneNode[] = Array.from({ length: 40 }, (_, i) => (
    { id: `n${i}`, title: `n${i}`, folder: 'wiki', degree: 1 }
  ));
  const scene = new VaultGraphScene({
    container: dom.window.document.querySelector('div')!,
    width,
    height,
    nodes,
    // The last four notes stay unlinked, as in a real vault.
    links: nodes.slice(1, 36).map((n, i) => ({ source: `n${Math.floor(i / 3)}`, target: n.id })),
    nodeColor: () => '#ff6633',
    nodeRadius: () => 4,
    linkColor: '#888888',
    linkOpacity: 0.2,
    baseFrameRate: 12,
    onClick: () => undefined,
    onInteract: () => undefined,
    createRenderer: () => renderer,
  });
  scene.setRotation(false);

  /** Draws one frame and returns how far from the centre the graph reaches,
   *  1 being the edge of the panel. */
  const reach = () => {
    scene.render();
    camera!.updateMatrixWorld();
    return Math.max(...nodes.map((n) => {
      const p = new Vector3(n.x, n.y, n.z).project(camera!);
      return Math.max(Math.abs(p.x), Math.abs(p.y));
    }));
  };
  const settle = () => {
    for (let i = 0; i < 1000 && scene.isMoving; i++) scene.render();
    assert.equal(scene.isMoving, false, 'the layout settles');
  };
  return { scene, canvas, reach, settle };
}

const assertFitted = (reach: number) => {
  assert.ok(reach < 1, `every node is inside the panel (reach ${reach})`);
  assert.ok(reach > 0.4, `the graph fills the panel (reach ${reach})`);
};

test('the canvas is laid out at the size of its panel, not of its drawing buffer', async () => {
  const h = await harness(500, 360);
  assert.equal(h.canvas.width, 500 * PIXEL_RATIO);
  assert.equal(h.canvas.style.width, '100%');
  assert.equal(h.canvas.style.height, '100%');
  h.scene.resize(1200, 800);
  assert.equal(h.canvas.style.width, '100%');
  assert.equal(h.canvas.style.height, '100%');
  h.scene.destroy();
});

test('the camera fits the graph once the layout settles, and again on resize', async () => {
  const h = await harness(500, 360);
  h.settle();
  assertFitted(h.reach());
  // Taller than wide, then the expanded view.
  for (const [width, height] of [[300, 700], [1600, 900]] as const) {
    h.scene.resize(width, height);
    assertFitted(h.reach());
  }
  h.scene.destroy();
});
