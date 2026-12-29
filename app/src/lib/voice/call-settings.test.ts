/**
 * Settings › Interface › Voice, as the shipped call package paints it: the
 * engine of the calls, a refusal that can be taken back, and nothing at all
 * once the package is gone.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { test, type TestContext } from 'node:test';
import { waitUntil } from '../test-wait';
import type { VoiceAccount } from './contract';

const engineRef = (engineId: string) => ({ pluginId: 'acme', engineId });

async function pane(t: TestContext, engines: string[], accounts: Record<string, VoiceAccount[]> = {}, accountProvider?: string) {
  const { JSDOM } = await import('jsdom');
  const { window } = new JSDOM('<div id="root"></div>', { url: 'http://localhost/', pretendToBeVisual: true });
  const browser = window as unknown as Record<string, unknown>;
  const globals: Record<string, unknown> = {
    window, self: window, IS_REACT_ACT_ENVIRONMENT: true, getComputedStyle: window.getComputedStyle.bind(window),
    fetch: async () => Response.json({ engine: null }),
  };
  for (const key of ['document', 'navigator', 'HTMLElement', 'Element', 'Node', 'NodeFilter', 'Event', 'CustomEvent', 'MouseEvent', 'KeyboardEvent',
    'FocusEvent', 'MutationObserver', 'DocumentFragment', 'localStorage', 'sessionStorage', 'requestAnimationFrame', 'cancelAnimationFrame']) globals[key] = browser[key];
  // Radix Select scrolls its items into view and reads pointer capture, which jsdom lacks.
  Object.assign(window.Element.prototype, { scrollIntoView() {}, hasPointerCapture: () => false, releasePointerCapture() {} });
  const undo = Object.entries(globals).map(([key, value]) => {
    const was = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
    return () => { if (was) Object.defineProperty(globalThis, key, was); else Reflect.deleteProperty(globalThis, key); };
  });
  t.after(() => { for (const leave of undo) leave(); });

  const React = await import('react');
  const { createRoot } = await import('react-dom/client');
  (await import('../i18n')).setLocale('en');
  const { announceAccount } = await import('../account-change');
  const slots = await import('../plugin-host/slots');
  const { declareLayoutSlots } = await import('../plugin-host/client-plugin-host');
  const { grantClientPermissions } = await import('../plugin-host/plugin-permissions');
  const { NativeCategoryGraft } = await import('../plugin-host/settings-graft');
  const { packageClient } = await import('../package-client-test-dom');
  const { clientContext } = await import('../plugin-host/loader');
  const { recordCallDeclarations } = await import('./destination');
  slots.resetSlotsForTests();
  declareLayoutSlots();
  recordCallDeclarations([{ id: 'acme', label: 'Acme', state: 'active', client: {}, voice: { engines: engines.map((id) => ({ id, runtime: 'page' as const, egress: 'daemon' as const })) } }]);
  const leave = [grantClientPermissions('acme', ['voice:engine'])];
  for (const id of engines) {
    leave.push(slots.register({ slot: 'voice.engine', pluginId: 'acme', key: id, voice: {
      id, label: `Acme ${id}`, languages: { codes: [], mode: 'auto' }, capabilities: { bargeIn: true, verbatim: true },
      availability: async () => ({ state: 'ready' }), start: async () => ({ say: async () => 'said', interrupt() {}, stop() {} }),
      ...(accounts[id] ? { accountProvider, accounts: async () => accounts[id]! } : {}),
    } }, () => React.createElement('p', null, `Settings of ${id}`)));
  }
  announceAccount('rom');
  // Through the context a package of the release gets, with what its manifest declares and nothing more.
  const { timon } = JSON.parse(readFileSync(resolve(process.cwd(), '..', 'plugins', 'call', 'package.json'), 'utf8')) as { timon: { permissions: string[]; client: { slots: string[] } } };
  const ctx = clientContext('call', timon.client.slots, () => () => {}, timon.permissions, false, true);
  (await packageClient('call')).apply({ register: ctx.slots.register, realtime: ctx.realtime, onDispose: (off: () => void) => { ctx.effect(() => off); } } as never);
  const root = createRoot(window.document.getElementById('root')!);
  await React.act(async () => { root.render(React.createElement(NativeCategoryGraft, { group: 'Voice' })); });
  let gone = false;
  const remove = async () => { if (!gone) { gone = true; await React.act(async () => { ctx.dispose(); }); } };
  const text = () => window.document.getElementById('root')!.textContent ?? '';
  const until = (condition: () => boolean, what: string) => waitUntil(React.act, condition, what);
  const press = async (element: Element, key: string) => {
    await React.act(async () => { element.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true })); });
  };
  const close = async () => {
    await React.act(async () => { root.unmount(); });
    // An open list's focus scope dispatches its unmount event on a zero timeout: let it land in this DOM.
    await React.act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
    await remove();
    for (const off of leave.reverse()) off();
    announceAccount(null);
    recordCallDeclarations([]);
    slots.resetSlotsForTests();
  };
  return { React, document: window.document, text, until, press, remove, close };
}

test('a refused engine is said, and asking again is one click away', async (t) => {
  const { consentRequest } = await import('./consent');
  const screen = await pane(t, ['one']);
  try {
    assert.match(screen.text(), /Settings of one/, 'the engine paints its own settings');
    assert.doesNotMatch(screen.text(), /allowed in your calls/, 'nothing was asked yet');
    assert.equal(screen.document.querySelectorAll('[role="combobox"]').length, 0, 'one engine is no choice');

    await screen.React.act(async () => { consentRequest('rom', 'voice', engineRef('one'))!.decide('refused'); });
    await screen.until(() => /Acme one is not allowed in your calls/.test(screen.text()), 'the refusal');
    const again = Array.from(screen.document.querySelectorAll('button')).find((button) => button.textContent === 'Ask again');
    assert.ok(again);
    await screen.React.act(async () => { again.click(); });
    assert.equal(consentRequest('rom', 'voice', engineRef('one'))!.decision, 'ask');
    assert.doesNotMatch(screen.text(), /allowed in your calls/);
  } finally { await screen.close(); }
});

test('with several engines the person chooses, and choosing is not allowing', async (t) => {
  const { chosenEngine } = await import('./choice');
  const { consentRequest } = await import('./consent');
  const screen = await pane(t, ['one', 'two']);
  try {
    const list = screen.document.querySelector('[role="combobox"]');
    assert.ok(list);
    assert.match(list.textContent ?? '', /Automatic/);
    await screen.press(list, 'ArrowDown');
    await screen.until(() => screen.document.querySelectorAll('[role="option"]').length === 3, 'the engines');
    const second = Array.from(screen.document.querySelectorAll('[role="option"]')).find((option) => /Acme two/.test(option.textContent ?? ''));
    assert.ok(second);
    await screen.press(second, 'Enter');
    assert.equal(chosenEngine('rom', 'voice')?.engineId, 'two');
    assert.equal(consentRequest('rom', 'voice', engineRef('two'))!.decision, 'ask');
  } finally { await screen.close(); }
});

const home = { id: 'home', label: 'Home', usable: true };
const work = { id: 'work', label: 'Work', usable: true };

test('the account row shows only with a choice to make, and the choice is this person’s for this engine', async (t) => {
  const { chooseAccount, chosenAccount } = await import('./choice');
  const screen = await pane(t, ['one', 'two', 'three'], { one: [home, work], two: [home] });
  try {
    const rows = () => Array.from(screen.document.querySelectorAll('[role="combobox"][aria-label="Account"]'));
    await screen.until(() => rows().length > 0, 'the row');
    assert.equal(rows().length, 1, 'one account, or an engine without accounts, is no choice');
    assert.match(rows()[0]!.textContent ?? '', /Automatic/);
    assert.match(screen.text(), /Uses Home · Switches accounts at the limit/);
    assert.match(screen.text(), /Your usual account\. If it has reached its limit, the next one takes over\./);

    await screen.press(rows()[0]!, 'ArrowDown');
    const options = () => Array.from(screen.document.querySelectorAll('[role="option"]'));
    await screen.until(() => options().length === 3, 'the accounts');
    assert.deepEqual(options().map((option) => option.textContent), ['Automatic', 'Home', 'Work']);
    await screen.press(options()[2]!, 'Enter');
    assert.deepEqual(chosenAccount('rom', engineRef('one')), { id: 'work', label: 'Work' });
    assert.equal(chosenAccount('rom', engineRef('two')), null);
    assert.equal(chosenAccount('ana', engineRef('one')), null);
    assert.match(screen.text(), /If it has reached its limit, another of your accounts takes over\./);
  } finally {
    chooseAccount('rom', engineRef('one'), null);
    await screen.close();
  }
});

test('the picker names the provider, skips a limited account and keeps the sign-in detail out of storage', async (t) => {
  const { chooseAccount, chosenAccount } = await import('./choice');
  const screen = await pane(t, ['one'], {
    one: [{ ...home, usable: false }, { ...work, detail: 'work@example.org' }],
  }, 'Acme');
  try {
    await screen.until(() => screen.text().includes('Uses Work'), 'the first usable account');
    const picker = screen.document.querySelector('[role="combobox"][aria-label="Acme account for calls"]');
    assert.ok(picker);
    await screen.press(picker, 'ArrowDown');
    const options = () => Array.from(screen.document.querySelectorAll('[role="option"]'));
    await screen.until(() => options().length === 3, 'the accounts');
    assert.equal(options()[2]!.textContent, 'Work · work@example.org');
    await screen.press(options()[2]!, 'Enter');
    assert.deepEqual(chosenAccount('rom', engineRef('one')), { id: 'work', label: 'Work' });
    assert.doesNotMatch(JSON.stringify(localStorage), /work@example/);
  } finally {
    chooseAccount('rom', engineRef('one'), null);
    await screen.close();
  }
});

for (const [name, choice, listed, said] of [
  ['reopens at a known time', work, [home, { ...work, usable: false, reopensAt: Date.now() + 3_600_000 }], /Limit reached until .+\. Another of your accounts takes over until then\./],
  ['cannot answer now', work, [home, { ...work, usable: false }], /Not available right now\. Another of your accounts takes over\./],
  ['is gone', { id: 'old', label: 'Old one' }, [home, work], /Old one can no longer be used for calls\. The account is now chosen automatically\./],
] as const) {
  test(`the account row says so when the chosen account ${name}`, async (t) => {
    const { chooseAccount } = await import('./choice');
    const screen = await pane(t, ['one'], { one: [...listed] });
    try {
      // `pane` brings the storage the choice is kept in: it is made once the pane is there.
      await screen.React.act(async () => { chooseAccount('rom', engineRef('one'), { id: choice.id, label: choice.label }); });
      await screen.React.act(async () => { window.dispatchEvent(new window.CustomEvent('timon:call-settings-changed')); });
      await screen.until(() => said.test(screen.text()), String(said));
    } finally {
      chooseAccount('rom', engineRef('one'), null);
      await screen.close();
    }
  });
}

test('without an engine the pane says so, and without the package it is empty', async (t) => {
  const screen = await pane(t, []);
  try {
    assert.match(screen.text(), /No voice engine is installed\./);
    await screen.remove();
    assert.equal(screen.text(), '');
  } finally { await screen.close(); }
});
