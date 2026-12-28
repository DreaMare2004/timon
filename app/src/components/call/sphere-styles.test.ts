/**
 * The styles of the call sphere: the default one until a person chooses, the
 * same choice wherever they sign in, and the default again when the style of a
 * plugin breaks or goes away.
 */
import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import React from 'react';
import { JSDOM } from 'jsdom';
import { announceAccount } from '@/lib/account-change';
import { grantClientPermissions } from '@/lib/plugin-host/plugin-permissions';
import { declareSlot, register, resetSlotsForTests, slotKind } from '@/lib/plugin-host/slots';

type Daemon = { style: string | null; puts: unknown[]; refuse: boolean };

async function mount(t: TestContext, options: { stored?: string | null; reduced?: boolean } = {}) {
  resetSlotsForTests();
  if (!slotKind('call.sphere.style')) declareSlot('call.sphere.style', 'keyed');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/', pretendToBeVisual: true });
  const daemon: Daemon = { style: options.stored ?? null, puts: [], refuse: false };
  const listeners: Array<() => void> = [];
  const frames = new Map<number, FrameRequestCallback>();
  let frame = 0;
  Object.assign(dom.window, {
    matchMedia: () => ({ matches: options.reduced ?? false, addEventListener() {}, removeEventListener() {} }),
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
      for (const run of due) run((i + 1) * 16);
    }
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
    dom, daemon, act, show, play, $, choice,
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

test('the style of the account is the one of the call, and moves with the sound', async (t) => {
  const page = await mount(t, { stored: 'bars' });
  announceAccount('ada');
  await page.show('call');
  assert.equal(page.drawn(), 'bars');
  const heights = () => page.all('rect').map((bar) => bar.getAttribute('height'));
  const rest = heights();
  page.play(40);
  assert.notDeepEqual(heights(), rest);
  // An id nothing answers to, and another account that chose nothing.
  await page.act(() => { page.daemon.style = 'gone:away'; announceAccount('bob'); });
  assert.equal(page.drawn(), null);
});

test('with reduced motion nothing travels, only the light answers', async (t) => {
  const page = await mount(t, { stored: 'liquid', reduced: true });
  announceAccount('still');
  await page.show('call');
  const shapes = () => page.all('path').map((path) => path.getAttribute('d'));
  const rest = shapes();
  page.play(60);
  assert.deepEqual(shapes(), rest);
  assert.ok(Number(page.$('svg')!.style.opacity) >= 0.7);
});

test('the settings show every style, store the choice, and take it back when the daemon refuses', async (t) => {
  const page = await mount(t);
  announceAccount('eve');
  await page.show('settings');
  assert.equal(page.all('input[type=radio]').length, 0, 'one row until asked for more');
  await page.act(() => page.$('button')!.click());
  const radios = () => page.all('input[type=radio]') as HTMLInputElement[];
  assert.deepEqual(radios().map((radio) => radio.checked), [true, false, false, false]);

  await page.act(() => radios()[2]!.click());
  await page.choice.sphereChoiceSettled();
  assert.deepEqual(page.daemon.puts, ['liquid']);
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
  await page.act(() => page.$('button')!.click());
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
