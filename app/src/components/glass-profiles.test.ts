/**
 * The glass profiles card, mounted in a real DOM: one row per saved profile
 * (its values, or "In use" for the one the glass matches) with "Apply" at the
 * right, then the current glass with "Save as profile"; no name field until
 * that gesture, which asks the name in a dialog and stores the new profile.
 */
import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import React from 'react';
import type { GlassSettings } from '@/lib/glass-profiles';

// The test runner compiles JSX to `React.createElement`; the app's build does not need this.
Object.defineProperty(globalThis, 'React', { value: React, configurable: true, writable: true });

async function mount(ctx: TestContext, stored: unknown) {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/settings', pretendToBeVisual: true });
  const saved = new Map<string, PropertyDescriptor | undefined>();
  const install = (key: string, value: unknown) => {
    if (!saved.has(key)) saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  };
  for (const key of ['document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'Element', 'Node', 'Event', 'CustomEvent', 'MouseEvent', 'KeyboardEvent', 'FocusEvent', 'MutationObserver', 'getComputedStyle']) {
    install(key, Reflect.get(dom.window, key));
  }
  install('window', dom.window);
  install('IS_REACT_ACT_ENVIRONMENT', true);
  install('requestAnimationFrame', (fn: FrameRequestCallback) => setTimeout(() => fn(0), 0));
  install('cancelAnimationFrame', (id: number) => clearTimeout(id));
  const requests: { method: string; url: string; body: unknown }[] = [];
  install('fetch', async (url: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET';
    requests.push({ method, url, body: init?.body ? JSON.parse(String(init.body)) as unknown : null });
    return method === 'GET' ? Response.json({ layout: stored }) : Response.json({ ok: true });
  });
  const { DEFAULT_APPEARANCE } = await import('@/plugins-client/ui-theme-variants');
  const { GlassProfilesSection } = await import('./glass-profiles');
  const { createRoot } = await import('react-dom/client');
  const root = createRoot(dom.window.document.getElementById('root')!);
  const act = (fn: () => void | Promise<void>) => React.act(async () => { await fn(); });
  const settle = () => act(async () => { for (let i = 0; i < 8; i += 1) await new Promise((r) => setTimeout(r, 0)); });
  ctx.after(async () => {
    await act(() => root.unmount());
    dom.window.close();
    for (const [key, d] of saved) { if (d) Object.defineProperty(globalThis, key, d); else Reflect.deleteProperty(globalThis, key); }
  });
  const applied: GlassSettings[] = [];
  await act(() => {
    root.render(React.createElement(GlassProfilesSection, { native: DEFAULT_APPEARANCE, onApply: (settings: GlassSettings) => { applied.push(settings); } }));
  });
  await settle();
  return { document: dom.window.document, window: dom.window, act, settle, requests, applied, DEFAULT_APPEARANCE };
}

async function profilesRow() {
  const { DEFAULT_APPEARANCE } = await import('@/plugins-client/ui-theme-variants');
  const { glassSettingsOf } = await import('@/lib/glass-profiles');
  const current = glassSettingsOf(DEFAULT_APPEARANCE);
  return {
    current,
    frosted: { ...current, glassBlur: 30, glassTransparency: 70 },
  };
}

test('one row per profile with its values, the matching one in use, and no name field by default', async (ctx) => {
  const { current, frosted } = await profilesRow();
  const w = await mount(ctx, { profiles: [{ id: 'a', name: 'Frosted', settings: frosted }, { id: 'b', name: 'Daily', settings: current }] });
  const frostedRow = w.document.querySelector<HTMLElement>('[data-glass-profile="a"]');
  const dailyRow = w.document.querySelector<HTMLElement>('[data-glass-profile="b"]');
  assert.ok(frostedRow && dailyRow);
  assert.match(frostedRow.textContent ?? '', /Frosted.*30 px.*70 %/);
  assert.ok(dailyRow.hasAttribute('data-glass-profile-active'), 'the glass matches this one');
  assert.match(dailyRow.textContent ?? '', /In use/);
  assert.ok(!w.document.querySelector('[data-glass-profile-apply="b"]'), 'nothing to apply on the profile in use');
  assert.ok(w.document.querySelector('[data-glass-profile-current]'), 'the current glass closes the card');
  assert.equal(w.document.querySelectorAll('input').length, 0, 'no permanent name field');
  assert.equal(w.document.querySelectorAll('p').length, 0, 'no help paragraph');
  assert.ok(frostedRow.querySelector('[data-row-menu]'), 'rename, overwrite and delete live in the row menu');

  await w.act(() => { w.document.querySelector<HTMLButtonElement>('[data-glass-profile-apply="a"]')!.click(); });
  assert.deepEqual(w.applied, [frosted]);
});

test('"Save as profile" asks the name in a dialog, then stores the current glass under it', async (ctx) => {
  const { frosted } = await profilesRow();
  const w = await mount(ctx, { profiles: [{ id: 'a', name: 'Frosted', settings: frosted }] });
  await w.act(() => { w.document.querySelector<HTMLButtonElement>('[data-glass-profile-save]')!.click(); });
  await w.settle();
  const dialog = w.document.querySelector<HTMLElement>('[data-glass-profile-dialog="add"]');
  assert.ok(dialog, 'the dialog opens on the gesture');
  const input = dialog.querySelector<HTMLInputElement>('input')!;
  await w.act(() => {
    const setter = Object.getOwnPropertyDescriptor(w.window.HTMLInputElement.prototype, 'value')!.set!;
    setter.call(input, 'Evening');
    input.dispatchEvent(new w.window.Event('input', { bubbles: true }));
  });
  w.requests.length = 0;
  await w.act(() => { dialog.querySelector('form')!.dispatchEvent(new w.window.Event('submit', { bubbles: true, cancelable: true })); });
  await w.settle();
  const put = w.requests.find((r) => r.method === 'PUT');
  assert.ok(put, 'the profiles row is written');
  const names = ((put.body as { layout: { profiles: { name: string }[] } }).layout.profiles).map((p) => p.name);
  assert.deepEqual(names, ['Frosted', 'Evening']);
  assert.ok(!w.document.querySelector('[data-glass-profile-dialog="add"]'), 'the dialog closes once saved');
});
