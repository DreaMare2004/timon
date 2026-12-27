/**
 * What enters the browser's top layer after the guard does not cover it, nor
 * makes it inert. jsdom has no top layer: a double keeps the order of entry
 * and the inertness of a modal dialog. The same rules are checked in a real
 * Chromium by `desktop/src/call-guard-top-layer-smoke.test.ts`.
 */
import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { stayOnTop } from './stay-on-top';

const pause = (ms = 5) => new Promise((r) => setTimeout(r, ms));
/** Past the regular look at the page. */
const LOOKED = 560;

async function page(t: TestContext) {
  const { JSDOM } = await import('jsdom');
  const { window } = new JSDOM('<main></main>', { url: 'http://localhost/', pretendToBeVisual: true });
  let leaveTop = () => {};
  // First in line: it still needs the page taken away below.
  t.after(() => leaveTop());
  for (const key of ['document','Element', 'ShadowRoot', 'MutationObserver'] as const) {
    const saved = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value: window[key], configurable: true, writable: true });
    t.after(() => { if (saved) Object.defineProperty(globalThis, key, saved); else Reflect.deleteProperty(globalThis, key); });
  }
  const layer: Element[] = [];
  const modals = new Set<Element>();
  let entries = 0;
  const enter = (node: Element) => { layer.push(node); entries += 1; };
  const leave = (node: Element) => { const at = layer.indexOf(node); if (at >= 0) layer.splice(at, 1); };
  /** Out of the page, or in a dialog that closed: the browser takes the element out of the layer, or does not draw it. */
  const drawn = () => {
    for (const node of [...layer]) if (!node.isConnected) { leave(node); modals.delete(node); }
    return layer.filter((node) => !node.parentElement?.closest('dialog:not([open])'));
  };
  const toggled = (node: Element) => setTimeout(() => node.dispatchEvent(new window.Event('toggle')), 0);
  const proto = window.HTMLElement.prototype as unknown as Record<string, unknown>;
  proto.showPopover = function (this: HTMLElement) {
    drawn();
    if (!this.isConnected || layer.includes(this)) throw new Error('InvalidStateError');
    enter(this);
    toggled(this);
  };
  proto.hidePopover = function (this: HTMLElement) { leave(this); toggled(this); };
  const matches = window.Element.prototype.matches;
  window.Element.prototype.matches = function (selector) {
    drawn();
    if (selector === ':popover-open') return layer.includes(this) && !modals.has(this);
    if (selector === 'dialog:modal') return modals.has(this);
    return matches.call(this, selector);
  };
  // Everything of the layer covers the whole window. A modal dialog leaves only itself and what it holds to the pointer.
  const topmost = (): Element | null => {
    const shown = drawn();
    const modal = shown.filter((node) => modals.has(node)).at(-1);
    return shown.filter((node) => !modal || modal.contains(node)).at(-1) ?? window.document.body;
  };
  window.document.elementFromPoint = () => {
    let found = topmost();
    for (let root = found?.getRootNode(); root instanceof window.ShadowRoot; root = found.getRootNode()) found = root.host;
    return found;
  };
  window.ShadowRoot.prototype.elementFromPoint = () => topmost();
  window.Element.prototype.getBoundingClientRect = () => new window.DOMRect(0, 0, 10, 10);

  const add = (tag: string, into: Node = window.document.body) => into.appendChild(window.document.createElement(tag));
  const host = window.document.createElement('div');
  leaveTop = stayOnTop(host, () => host);
  return {
    host, add, window,
    modal(node: Element) { node.setAttribute('open', ''); modals.add(node); enter(node); },
    close(node: Element) { node.removeAttribute('open'); modals.delete(node); leave(node); },
    popover: (node: Element) => (node as HTMLElement).showPopover(),
    reached: () => topmost() === host,
    entries: () => entries,
  };
}

test('a modal dialog opened after the guard neither covers it nor makes it inert, and gives it back as it closes', async (t) => {
  const top = await page(t);
  assert.equal(top.reached(), true);
  const first = top.add('dialog');
  top.modal(first);
  assert.equal(top.reached(), false, 'the double does cover what came before');
  await pause();
  assert.equal(top.reached(), true);
  const second = top.add('dialog');
  top.modal(second);
  await pause();
  assert.equal(top.reached(), true);
  top.close(second);
  await pause();
  assert.equal(top.reached(), true);
  assert.equal(top.host.parentElement, first);
  top.close(first);
  await pause();
  assert.equal(top.reached(), true);
  assert.equal(top.host.parentElement, document.body);
});

test('a dialog removed from the page without being closed does not take the guard with it', async (t) => {
  const top = await page(t);
  const dialog = top.add('dialog');
  top.modal(dialog);
  await pause();
  assert.equal(top.host.parentElement, dialog);
  dialog.remove();
  await pause();
  assert.equal(top.host.isConnected, true);
  assert.equal(top.reached(), true);
});

test('a popover shown after the guard goes under it', async (t) => {
  const top = await page(t);
  top.popover(top.add('section'));
  assert.equal(top.reached(), false);
  await pause();
  assert.equal(top.reached(), true);
});

test('a dialog opened inside a shadow root is found by looking', async (t) => {
  const top = await page(t);
  const dialog = top.add('dialog', top.add('acme-panel').attachShadow({ mode: 'open' }));
  top.modal(dialog);
  await pause();
  assert.equal(top.reached(), false);
  await pause(LOOKED);
  assert.equal(top.reached(), true);
  top.close(dialog);
  await pause();
  assert.equal(top.host.parentElement, document.body);
  assert.equal(top.reached(), true);
});

test('rising does not call for rising, and a page that changes leaves the guard where it is', async (t) => {
  const top = await page(t);
  top.popover(top.add('section'));
  await pause();
  const before = top.entries();
  const details = top.add('details');
  details.setAttribute('open', '');
  for (let i = 0; i < 20; i += 1) top.add('p');
  await pause(LOOKED);
  assert.equal(top.entries(), before);
});
