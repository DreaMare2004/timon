/**
 * The styles of the call sphere: the default one until a person chooses, the
 * same choice wherever they sign in, and the default again when a style breaks,
 * goes away or cannot be drawn.
 */
import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import React from 'react';
import { JSDOM } from 'jsdom';
import { announceAccount } from '@/lib/account-change';
import { grantClientPermissions } from '@/lib/plugin-host/plugin-permissions';
import { declareSlot, register, resetSlotsForTests, slotKind } from '@/lib/plugin-host/slots';
import { fakeWebgl } from './sphere-styles/fake-webgl.test-helper';

type Daemon = { style: string | null; puts: unknown[]; refuse: boolean };

async function mount(t: TestContext, options: { stored?: string | null; reduced?: boolean; webgl?: boolean } = {}) {
  resetSlotsForTests();
  if (!slotKind('call.sphere.style')) declareSlot('call.sphere.style', 'keyed');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/', pretendToBeVisual: true });
  const daemon: Daemon = { style: options.stored ?? null, puts: [], refuse: false };
  const listeners: Array<() => void> = [];
  const frames = new Map<number, FrameRequestCallback>();
  let frame = 0;
  let clock = 0;
  const gpu = fakeWebgl();
  // One context a canvas, as a browser gives it; three.js asks for `webgl2` and gets none.
  const contexts = new WeakMap<object, unknown>();
  dom.window.HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string) {
    if (type === '2d') return { drawImage() {} };
    if (type !== 'webgl' || options.webgl === false) return null;
    if (!contexts.has(this)) contexts.set(this, gpu.context());
    return contexts.get(this);
  } as unknown as HTMLCanvasElement['getContext'];
  Object.assign(dom.window, {
    matchMedia: (query: string) => ({ matches: query.includes('reduced-motion') && (options.reduced ?? false), addEventListener() {}, removeEventListener() {} }),
    requestAnimationFrame: (run: FrameRequestCallback) => { frames.set(++frame, run); return frame; },
    cancelAnimationFrame: (id: number) => { frames.delete(id); },
  });
  const globals: Record<string, unknown> = {
    React, window: dom.window, document: dom.window.document, localStorage: dom.window.localStorage, IS_REACT_ACT_ENVIRONMENT: true,
    getComputedStyle: dom.window.getComputedStyle, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node,
    fetch: async (url: string, init?: RequestInit) => {
      assert.equal(url, '/api/ui/prefs/call-sphere');
      if (init?.method === 'PUT') {
        const body = JSON.parse(String(init.body)) as { style: string | null };
        daemon.puts.push(body.style);
        if (daemon.refuse) return Response.json({ error: 'no' }, { status: 500 });
        daemon.style = body.style;
      }
      return Response.json({ style: daemon.style });
    },
  };
  for (const [key, value] of Object.entries(globals)) {
    const saved = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
    listeners.push(() => { if (saved) Object.defineProperty(globalThis, key, saved); else Reflect.deleteProperty(globalThis, key); });
  }
  const { createRoot } = await import('react-dom/client');
  const { CallSphere } = await import('./call-sphere');
  const { CallSphereStyleSettings } = await import('./sphere-style-settings');
  const choice = await import('@/lib/voice/sphere-choice');
  const product = grantClientPermissions('product', ['call:bubble']);
  register({ slot: 'call.bubble', pluginId: 'product', official: true, fallback: true });
  t.mock.method(console, 'error', () => {});
  const root = createRoot(dom.window.document.getElementById('root')!, { onCaughtError() {} });
  const act = (run: () => unknown = () => {}) => React.act(async () => { await run(); await new Promise((r) => setTimeout(r, 5)); });
  const show = (what: 'call' | 'settings') => act(() => root.render(what === 'call'
    ? React.createElement(CallSphere, { working: false, speaking: true, className: 'box' })
    : React.createElement(CallSphereStyleSettings)));
  const play = (images: number) => {
    for (let i = 0; i < images; i += 1) {
      const due = [...frames.values()];
      frames.clear();
      clock += 16;
      for (const run of due) run(clock);
    }
  };
  /** A shader is fetched, then drawn over the next images. */
  const until = async (ready: () => boolean) => {
    for (let i = 0; i < 200 && !ready(); i += 1) await act(() => play(1));
    assert.ok(ready(), 'never happened');
  };
  t.after(async () => {
    await act(() => root.unmount());
    product();
    announceAccount(null);
    resetSlotsForTests();
    for (const restore of listeners) restore();
    dom.window.close();
  });
  const $ = (selector: string) => dom.window.document.querySelector<HTMLElement>(selector);
  return {
    dom, daemon, act, show, play, until, $, choice, gpu, root,
    all: (selector: string) => Array.from(dom.window.document.querySelectorAll<HTMLElement>(selector)),
    drawn: () => $('[data-call-sphere-style]')?.dataset.callSphereStyle ?? null,
    text: () => dom.window.document.body.textContent ?? '',
  };
}

test('nobody chose anything: the call paints the default sphere alone, in the box it was given', async (t) => {
  const page = await mount(t);
  announceAccount('rom');
  await page.show('call');
  assert.equal(page.drawn(), null);
  const root = page.$('#root')!;
  assert.equal(root.children.length, 1);
  assert.match(root.children[0]!.className, /opacity-95.*box/, 'the element the call always had');
});

test('the style of the account is the one of the call, moves with it and gives its context back', async (t) => {
  const page = await mount(t, { stored: 'quantum' });
  announceAccount('ada');
  await page.show('call');
  assert.equal(page.drawn(), 'quantum');
  await page.until(() => page.gpu.log.drawn > 0);
  const drawn = page.gpu.log.drawn;
  const anim = () => page.gpu.log.uniforms.get('uAnim')![0]!;
  const before = anim();
  page.play(40);
  assert.equal(page.gpu.log.drawn, drawn + 40);
  assert.ok(anim() > before);
  assert.ok(page.gpu.log.uniforms.get('uOutput')![0]! > 0.4, 'the voice is what is heard');
  assert.equal(page.gpu.live(), 1);
  // An id nothing answers to, and another account that chose nothing.
  await page.act(() => { page.daemon.style = 'gone:away'; announceAccount('bob'); });
  assert.equal(page.drawn(), null);
  assert.equal(page.gpu.live(), 0);
});

test('with reduced motion nothing travels, only the light answers', async (t) => {
  const page = await mount(t, { stored: 'storm', reduced: true });
  announceAccount('still');
  await page.show('call');
  await page.until(() => page.gpu.log.drawn > 0);
  const drawn = page.gpu.log.drawn;
  page.play(60);
  assert.equal(page.gpu.log.drawn, drawn);
  assert.ok(Number(page.$('canvas')!.style.opacity) >= 0.7);
});

test('a style that was removed is the default sphere, without a word', async (t) => {
  for (const stored of ['bars', 'liquid', 'dots']) {
    await t.test(stored, async (inner) => {
      const page = await mount(inner, { stored });
      announceAccount('ada');
      await page.show('call');
      assert.equal(page.drawn(), null);
      await page.show('settings');
      assert.doesNotMatch(page.text(), /not available/);
      assert.ok((page.$('input[type=radio]') as HTMLInputElement).checked);
    });
  }
});

test('without WebGL the default sphere takes the place of an orb', async (t) => {
  const page = await mount(t, { stored: 'bricks', webgl: false });
  announceAccount('old');
  await page.show('call');
  await page.until(() => page.drawn() === null);
  assert.match(page.$('#root')!.children[0]!.className, /opacity-95.*box/);
});

test('a context the browser takes back is waited for, then given up', async (t) => {
  const page = await mount(t, { stored: 'radar' });
  announceAccount('phone');
  await page.show('call');
  await page.until(() => page.gpu.log.drawn > 0);
  const canvas = page.$('canvas')!;
  const tell = (name: string) => canvas.dispatchEvent(new page.dom.window.Event(name, { cancelable: true }));
  t.mock.timers.enable({ apis: ['setTimeout'] });
  await React.act(async () => { tell('webglcontextlost'); });
  const drawn = page.gpu.log.drawn;
  page.play(5);
  assert.equal(page.gpu.log.drawn, drawn);
  await React.act(async () => { tell('webglcontextrestored'); t.mock.timers.tick(5000); });
  page.play(5);
  assert.ok(page.gpu.log.drawn > drawn);
  assert.equal(page.drawn(), 'radar');
  await React.act(async () => { tell('webglcontextlost'); t.mock.timers.tick(5000); });
  assert.equal(page.drawn(), null);
  t.mock.timers.reset();
});

test('the list of styles moves only the chosen orb and the one pointed at', async (t) => {
  const page = await mount(t, { stored: 'planet' });
  announceAccount('eve');
  await page.show('settings');
  /** The pictures share a context of their own, gone once the last one is taken. */
  const settle = async (live: number) => {
    await page.act(() => page.play(20));
    await page.until(() => page.gpu.live() === live);
  };
  await settle(1);
  // Collapsed: the default one, two orbs keeping still and the chosen one, moving.
  assert.equal(page.all('canvas[data-orb-still]').length, 2);
  await page.act(() => page.$('button')!.click());
  assert.equal(page.all('input[type=radio]').length, 12);
  await settle(1);
  assert.equal(page.all('canvas[data-orb-still]').length, 10);

  const card = page.all('label')[1]!;
  const point = (type: string) => page.act(() => { card.dispatchEvent(new page.dom.window.MouseEvent(type, { bubbles: true })); });
  await point('pointerover');
  await settle(2);
  assert.equal(page.all('canvas[data-orb-still]').length, 9);
  await point('pointerout');
  await settle(1);

  await page.act(() => page.$('button')!.click());
  await settle(1);
  assert.equal(page.all('canvas[data-orb-still]').length, 2);
  await page.act(() => page.root.render(null));
  assert.equal(page.gpu.live(), 0);
});

test('four styles show at once, the chosen one among them, and the others on demand', async (t) => {
  const page = await mount(t, { stored: 'acme:tide' });
  t.after(grantClientPermissions('acme', ['call:sphere']));
  register({ slot: 'call.sphere.style', pluginId: 'acme', key: 'tide', sphere: { label: 'Tide' } }, () => 'Tide');
  announceAccount('eve');
  await page.show('settings');
  const names = () => page.all('input[type=radio]').map((radio) => radio.nextElementSibling!.textContent);
  const more = () => page.$('button')!;
  const choose = (name: string) => page.act(async () => {
    page.all('input[type=radio]')[names().indexOf(name)]!.click();
    await page.choice.sphereChoiceSettled();
  });

  assert.deepEqual(names(), ['Sun', 'Quantum', 'Bricks', 'Tide'], 'a plugin style further down takes the last place');
  assert.equal(more().textContent, 'See more');
  assert.equal(more().getAttribute('aria-expanded'), 'false');

  await page.act(() => more().click());
  assert.equal(names().length, 13);
  assert.equal(names().at(-1), 'Tide');
  assert.equal(more().textContent, 'See less');
  assert.equal(more().getAttribute('aria-expanded'), 'true');

  await choose('Radar');
  await page.act(() => more().click());
  assert.deepEqual(names(), ['Sun', 'Quantum', 'Bricks', 'Radar']);
  await choose('Sun');
  assert.deepEqual(names(), ['Sun', 'Quantum', 'Bricks', 'Pixels']);
});

test('the settings show every style, store the choice, and take it back when the daemon refuses', async (t) => {
  const page = await mount(t);
  announceAccount('eve');
  await page.show('settings');
  assert.equal(page.all('input[type=radio]').length, 4);
  await page.act(() => page.$('button')!.click());
  const radios = () => page.all('input[type=radio]') as HTMLInputElement[];
  assert.deepEqual(radios().map((radio) => radio.checked), [true, ...new Array<boolean>(11).fill(false)]);

  await page.act(() => radios()[2]!.click());
  await page.choice.sphereChoiceSettled();
  assert.deepEqual(page.daemon.puts, ['bricks']);
  assert.equal(radios()[2]!.checked, true);
  assert.equal(page.dom.window.localStorage.length, 1, 'the next call opens in it at once');

  page.daemon.refuse = true;
  await page.act(async () => { radios()[3]!.click(); await page.choice.sphereChoiceSettled(); });
  assert.equal(radios()[2]!.checked, true);

  page.daemon.refuse = false;
  await page.act(async () => { radios()[0]!.click(); await page.choice.sphereChoiceSettled(); });
  assert.equal(page.daemon.style, null, 'the default is no choice at all');
});

test('a plugin adds a style: it gets who is heard and how loud, nothing else', async (t) => {
  const page = await mount(t, { stored: 'acme:tide' });
  const entry = { slot: 'call.sphere.style', pluginId: 'acme', key: 'tide', sphere: { label: 'Tide' } };
  assert.throws(() => register(entry), /call:sphere/);
  const grant = grantClientPermissions('acme', ['call:sphere']);
  assert.throws(() => register({ ...entry, key: undefined }), /key/);
  assert.throws(() => register({ ...entry, key: 'a:b' }), /key/);
  assert.throws(() => register({ ...entry, sphere: undefined }), /label/);
  assert.throws(() => register({ ...entry, sphere: { label: ' ' } }), /label/);
  assert.throws(() => register({ slot: 'call.bubble', pluginId: 'product', sphere: { label: 'x' } }), /Unexpected call sphere/);

  const { useCallSphere } = await import('@/lib/voice/sphere');
  const given: unknown[] = [];
  const Tide = () => { const sphere = useCallSphere(); given.push(sphere); return React.createElement('b', null, sphere.activity); };
  announceAccount('zoe');
  await page.show('call');
  assert.equal(page.drawn(), null, 'not there yet: the default one');
  let dispose = () => {};
  await page.act(() => { dispose = register(entry, Tide); });
  assert.equal(page.drawn(), 'acme:tide');
  assert.equal(page.text(), 'speaking');
  assert.ok(page.$('[data-call-sphere-style]')!.hasAttribute('inert'));
  assert.deepEqual(Object.keys(given[0] as object).sort(), ['activity', 'levels']);
  assert.ok(Object.isFrozen(given[0]));
  assert.deepEqual(Object.keys((given[0] as { levels(): object }).levels()).sort(), ['person', 'voice']);

  await page.act(() => dispose());
  assert.equal(page.drawn(), null, 'removed: the default one');
  await page.act(() => { register(entry, Tide); });
  assert.equal(page.drawn(), 'acme:tide');
  await page.act(() => grant());
  assert.equal(page.drawn(), null, 'its right taken back: the default one');

  await page.show('settings');
  assert.match(page.text(), /not available/);
  await page.act(async () => { page.$('input[type=radio]')!.click(); await page.choice.sphereChoiceSettled(); });
  assert.equal(page.daemon.style, null, 'the default can be chosen for good while the other is away');
});

test('a plugin style that throws leaves the default sphere, while painting or in its animation', async (t) => {
  const page = await mount(t, { stored: 'acme:tide' });
  const grant = grantClientPermissions('acme', ['call:sphere']);
  t.after(grant);
  const entry = { slot: 'call.sphere.style', pluginId: 'acme', key: 'tide', sphere: { label: 'Tide' } };
  const broken = register(entry, () => { throw new Error('tide'); });
  announceAccount('max');
  await page.show('call');
  assert.equal(page.drawn(), null);
  assert.equal(page.$('#root')!.children.length, 1);

  await page.act(() => { broken(); register(entry, () => 'Tide'); });
  assert.equal(page.drawn(), 'acme:tide', 'registered again, it gets another chance');
  const fail = (filename: string) => page.act(() => { page.dom.window.dispatchEvent(new page.dom.window.ErrorEvent('error', { filename })); });
  await fail('http://localhost/api/ui/plugin-bundles/other?rev=1');
  assert.equal(page.drawn(), 'acme:tide');
  await fail('http://localhost/api/ui/plugin-bundles/acme?rev=1');
  assert.equal(page.drawn(), null);
});
