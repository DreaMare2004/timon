/**
 * What says a microphone is open stays usable while a modal dialog holds the
 * page, in each of its forms: clickable, exposed to assistive technology, and
 * hanging up does not close the dialog the person was working in.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

type Form = 'window bar' | 'sphere';

async function mount(t: { after(fn: () => void): void }, form: Form) {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/', pretendToBeVisual: true });
  const win = dom.window as unknown as Record<string, unknown>;
  const install = (key: string, value: unknown) => {
    const saved = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
    t.after(() => { if (saved) Object.defineProperty(globalThis, key, saved); else Reflect.deleteProperty(globalThis, key); });
  };
  for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'Element', 'Node', 'NodeFilter', 'Event', 'CustomEvent',
    'MouseEvent', 'KeyboardEvent', 'MutationObserver', 'getComputedStyle', 'HTMLInputElement', 'DocumentFragment', 'ShadowRoot',
    'requestAnimationFrame', 'cancelAnimationFrame']) install(key, win[key]);
  install('IS_REACT_ACT_ENVIRONMENT', true);
  // The root is closed on purpose: only the test is let in.
  const roots: ShadowRoot[] = [];
  const attach = dom.window.Element.prototype.attachShadow;
  dom.window.Element.prototype.attachShadow = function (init) {
    assert.equal(init.mode, 'closed');
    const root = attach.call(this, init);
    roots.push(root);
    return root;
  };

  const React = await import('react');
  install('React', React);
  const { createRoot } = await import('react-dom/client');
  const { Dialog, DialogContent, DialogTitle, DialogDescription } = await import('@/components/ui/dialog');
  const { CallGuard } = await import('./call-guard');
  const { CallGuardSphere } = await import('./call-guard-sphere');
  const { CallGuardStrip } = await import('./call-guard-strip');
  const calls = { ended: 0, heard: 0, dialog: [] as boolean[] };
  const h = React.createElement;
  const hostRef = { current: null as HTMLElement | null };
  const common = { state: 'open' as const, service: 'Acme Voice', silent: form === 'sphere', onHear() { calls.heard += 1; }, onEnd: () => { calls.ended += 1; } };
  const nothing = () => {};
  const guard = form === 'sphere'
    ? h(CallGuardSphere, {
      ...common, name: 'Ada', line: null, problem: false, shown: true, arrange: nothing, onMute: nothing, onOpen: nothing, onRestart: null,
      grab: nothing, onPress: nothing, stay: { onPointerOver: nothing, onPointerOut: nothing, onFocus: nothing, onBlur: nothing },
    })
    : h(CallGuardStrip, { ...common, move: { onPointerDown: nothing, onKeyDown: nothing } });
  const App = ({ dialog }: { dialog: boolean }) => h(React.Fragment, null,
    h('button', { id: 'page' }, 'Page'),
    h(CallGuard, { box: { left: 0, top: 0, width: 320, height: 36 }, through: form !== 'window bar', hostRef, children: guard }),
    h(Dialog, { open: dialog, onOpenChange: (open: boolean) => { calls.dialog.push(open); } },
      h(DialogContent, null, h(DialogTitle, null, 'Modal'), h(DialogDescription, null, 'Body'), h('input', { id: 'field' }))));
  const root = createRoot(document.getElementById('root')!);
  const show = (dialog: boolean) => React.act(async () => { root.render(h(App, { dialog })); await new Promise((r) => setTimeout(r, 5)); });
  // The dialog gives the focus back on a timer: it must find this window, not the next test's.
  const unmount = () => React.act(async () => { root.unmount(); await new Promise((r) => setTimeout(r, 5)); });
  await show(false);
  return { React, dom, calls, show, shadow: roots[0]!, unmount };
}

/** Whether assistive technology loses the node, by an ancestor or by itself. */
function hidden(node: Element | null): boolean {
  for (let at = node; at; at = at.parentElement) if (at.getAttribute('aria-hidden') === 'true' || at.hasAttribute('inert')) return true;
  return false;
}

for (const form of ['window bar', 'sphere'] as const) test(`under a modal dialog the ${form} stays exposed, clickable, and does not close the dialog`, async (t) => {
  const page = await mount(t, form);
  await page.show(true);
  const host = document.querySelector<HTMLElement>('[data-timon-call-guard]')!;
  // The dialog did hold the rest of the page: without this the test proves nothing.
  assert.equal(document.body.style.pointerEvents, 'none');
  assert.equal(hidden(document.getElementById('page')), true);

  assert.equal(hidden(host), false);
  // Around the sphere, the pointer is the page's: what is drawn there takes it for itself.
  assert.equal(host.style.pointerEvents, form === 'window bar' ? 'auto' : 'none');
  assert.equal(host.shadowRoot, null);
  assert.match(page.shadow.textContent ?? '', /Microphone on/);
  assert.match(form === 'sphere' ? page.shadow.querySelector('.mic')!.getAttribute('aria-label')! : page.shadow.textContent ?? '', /Acme Voice/);

  const field = document.getElementById('field')!;
  field.focus();
  const button = page.shadow.querySelector<HTMLButtonElement>('[data-action="end"]')!;
  assert.equal(button.getAttribute('aria-label'), 'Hang up');
  await page.React.act(async () => {
    const down = new page.dom.window.MouseEvent('mousedown', { bubbles: true, composed: true, cancelable: true });
    button.dispatchEvent(new page.dom.window.Event('pointerdown', { bubbles: true, composed: true }));
    button.dispatchEvent(down);
    assert.equal(down.defaultPrevented, true);
    button.dispatchEvent(new page.dom.window.MouseEvent('click', { bubbles: true, composed: true }));
    await new Promise((r) => setTimeout(r, 5));
  });
  assert.equal(page.calls.ended, 1);
  if (form === 'sphere') {
    const hear = page.shadow.querySelector<HTMLButtonElement>('[data-action="hear"]')!;
    assert.equal(hear.title, 'Turn on sound');
    await page.React.act(async () => { hear.click(); });
    assert.equal(page.calls.heard, 1);
  }
  assert.deepEqual(page.calls.dialog, []);
  assert.equal(document.activeElement, field);

  // The same gesture anywhere else does close it: the guard is what stopped it.
  await page.React.act(async () => {
    document.body.dispatchEvent(new page.dom.window.Event('pointerdown', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 5));
  });
  assert.deepEqual(page.calls.dialog, [false]);
  await page.show(false);
  assert.equal(host.hasAttribute('aria-hidden'), false);
  await page.unmount();
  assert.ok(!document.querySelector('[data-timon-call-guard]'));
});
