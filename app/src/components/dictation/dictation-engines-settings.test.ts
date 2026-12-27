/**
 * The engines of the Voice pane: the choice of engine (TODO #492) — choosing
 * is not consenting, a chosen engine gone or unavailable is said — then the selected
 * engine's destination and consent (C3), and its own panel, contained when it
 * throws.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { ComponentType } from 'react';

const Panel = () => null;

type Options = {
  /** Panels of the three engines, in order. */
  panels?: [ComponentType, ComponentType, ComponentType];
  pageTitle?: string;
  requested?: string;
  /** Run once the engines are registered, before the pane renders. */
  before?: () => Promise<void> | void;
};

async function mount(options: Options = {}) {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/', pretendToBeVisual: true });
  const install = (key: string, v: unknown) => Object.defineProperty(globalThis, key, { value: v, configurable: true, writable: true });
  for (const key of [
    'window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'HTMLButtonElement', 'Element', 'Node', 'DocumentFragment',
    'Event', 'MouseEvent', 'KeyboardEvent', 'NodeFilter', 'MutationObserver', 'CustomEvent', 'FocusEvent', 'localStorage', 'getComputedStyle',
    'requestAnimationFrame', 'cancelAnimationFrame', 'DOMRect', 'SVGElement', 'ShadowRoot',
  ] as const) {
    install(key, (dom.window as unknown as Record<string, unknown>)[key]);
  }
  install('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  dom.window.Element.prototype.scrollIntoView = () => {};
  install('IS_REACT_ACT_ENVIRONMENT', true);

  const React = await import('react');
  install('React', React);
  const { createRoot } = await import('react-dom/client');
  const { setLocale } = await import('@/lib/i18n');
  setLocale('en');
  const { grantClientPermissions, resetClientPermissionsForTests } = await import('@/lib/plugin-host/plugin-permissions');
  const { register, resetSlotsForTests } = await import('@/lib/plugin-host/slots');
  const { recordDictationDeclarations } = await import('@/lib/dictation/destination');
  const { resetDictationChoiceForTests } = await import('@/lib/dictation/choice');
  resetSlotsForTests();
  resetClientPermissionsForTests();
  resetDictationChoiceForTests();
  const engine = (id: string, label: string) => ({
    id, label, languages: { codes: [], mode: 'auto' as const }, interim: 'live' as const,
    availability: async () => ({ state: 'ready' as const }),
    start: async () => ({ feed: () => {}, stop: async () => {}, cancel: () => {} }),
  });
  recordDictationDeclarations([
    { id: 'acme-dictation', label: 'Acme Dictation', dictation: { engines: [{ id: 'acme-cloud', runtime: 'page', egress: ['api.acme.com'] }], models: null } },
  ]);
  grantClientPermissions('@timon/settings', ['dictation:engine']);
  grantClientPermissions('acme-dictation', ['dictation:engine']);
  grantClientPermissions('rogue', ['dictation:engine']);
  const [localPanel, cloudPanel, roguePanel] = options.panels ?? [Panel, Panel, Panel];
  register({ slot: 'dictation.engine', pluginId: '@timon/settings', key: 'local', dictation: engine('local', 'Timon (on this computer)') }, localPanel);
  register({ slot: 'dictation.engine', pluginId: 'acme-dictation', key: 'cloud', dictation: {
    ...engine('acme-cloud', 'Acme Cloud'), settingsPageTitle: options.pageTitle,
  } }, cloudPanel);
  register({ slot: 'dictation.engine', pluginId: 'rogue', key: 'rogue', dictation: engine('rogue-engine', 'Rogue') }, roguePanel);
  await options.before?.();

  const { DictationEnginesSettings } = await import('./dictation-engines-settings');
  const root = createRoot(document.getElementById('root')!);
  const errors: unknown[] = [];
  const consoleError = console.error;
  console.error = (...args: unknown[]) => { errors.push(args); };
  function Voice() {
    const [requested, setRequested] = React.useState(options.requested);
    return React.createElement(DictationEnginesSettings, {
      navigation: { requested, open: setRequested, back: () => setRequested(undefined) },
      overview: (controls) => React.createElement('section', null, 'Voice overview', controls),
    });
  }
  await React.act(async () => { root.render(React.createElement(Voice)); });
  await React.act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });

  const select = () => document.querySelector<HTMLButtonElement>('[role="combobox"]')!;
  const optionsList = async () => {
    if (select().getAttribute('aria-expanded') !== 'true') await React.act(async () => { select().click(); });
    return Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'));
  };
  const text = () => document.body.textContent ?? '';
  const click = async (label: string) => {
    const button = Array.from(document.querySelectorAll('button')).find((b) => b.textContent === label);
    assert.ok(button, `no "${label}" in ${text()}`);
    await React.act(async () => { button.click(); });
  };
  const choose = async (index: number) => {
    const item = (await optionsList())[index]!;
    await React.act(async () => { item.click(); });
  };
  const unmount = async () => {
    await React.act(async () => { root.unmount(); });
    console.error = consoleError;
    recordDictationDeclarations([]);
    resetSlotsForTests();
    resetClientPermissionsForTests();
    resetDictationChoiceForTests();
    dom.window.close();
  };
  return { text, select, optionsList, click, choose, unmount, errors, React };
}

// ── The choice ───────────────────────────────────────────────────────────

test('choosing a third-party engine is not consenting to it: the card opens, the consent stays to give', async () => {
  const pane = await mount();
  try {
    const { dictationChoice } = await import('@/lib/dictation/choice');
    const { engineConsent } = await import('@/lib/dictation/consent');
    assert.equal(pane.select().textContent, 'Automatic');
    await pane.choose(2);
    assert.deepEqual(dictationChoice(), { kind: 'engine', pluginId: 'acme-dictation', engineId: 'acme-cloud', label: 'Acme Cloud' });
    assert.match(pane.select().textContent ?? '', /Acme Cloud/);
    assert.equal(engineConsent('acme-dictation', 'acme-cloud'), 'ask', 'choosing gave no consent');
    assert.match(pane.text(), /Not allowed yet/);
    await pane.choose(0);
    assert.deepEqual(dictationChoice(), { kind: 'auto' });
  } finally { await pane.unmount(); }
});

test('an engine with no declared destination cannot be chosen', async () => {
  const pane = await mount();
  try {
    const rogue = (await pane.optionsList())[3]!;
    assert.match(rogue.textContent ?? '', /Rogue/);
    assert.equal(rogue.getAttribute('aria-disabled'), 'true');
  } finally { await pane.unmount(); }
});

test('a chosen engine that is not registered stays chosen and is said unavailable', async () => {
  const pane = await mount({
    before: async () => {
      const { setDictationChoice } = await import('@/lib/dictation/choice');
      setDictationChoice({ kind: 'engine', pluginId: 'acme-dictation', engineId: 'acme-eu', label: 'Acme EU' });
    },
  });
  try {
    assert.equal(pane.select().textContent, 'Acme EU (not available)');
    assert.match(pane.text(), /dictation stays off until it is back/);
  } finally { await pane.unmount(); }
});

test('a choice reset because its plugin is gone is said once, until read', async () => {
  const pane = await mount({
    before: async () => {
      const { resetDictationChoice } = await import('@/lib/dictation/choice');
      resetDictationChoice('Acme Cloud');
    },
  });
  try {
    const status = () => document.querySelector('[role="status"]')?.textContent ?? '';
    assert.match(status(), /Acme Cloud is no longer installed: dictation went back to Automatic\./);
    assert.equal(pane.select().textContent, 'Automatic');
    const ok = Array.from(document.querySelectorAll('[role="status"] button')).find((b) => b.textContent === 'OK')!;
    await pane.React.act(async () => { ok.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); });
    assert.equal(status(), '');
  } finally { await pane.unmount(); }
});

// ── Destinations and consent (C3) ────────────────────────────────────────

test('each engine says where the voice goes; a plugin\'s engine is allowed and withdrawn here', async () => {
  const pane = await mount();
  try {
    assert.equal(pane.select().textContent, 'Automatic');
    assert.match(pane.text(), /Timon \(on this computer\)/);
    assert.match(pane.text(), /Your voice stays on this computer\./);
    assert.doesNotMatch(pane.text(), /Allow|Withdraw|api\.acme\.com/);
    await pane.choose(2);
    assert.match(pane.text(), /Dictation engine of the plugin Acme Dictation/);
    assert.match(pane.text(), /Your voice is sent to api\.acme\.com\./);
    assert.doesNotMatch(pane.text(), /Your voice stays on this computer/);
    assert.match(pane.text(), /Not allowed yet/);
    await pane.click('Allow');
    assert.match(pane.text(), /Allowed on this computer\./);
    await pane.click('Withdraw');
    assert.match(pane.text(), /Not allowed yet/);
  } finally { await pane.unmount(); }
});

// ── The engine's panel ───────────────────────────────────────────────────

test('only the current panel is painted and a failure stays contained', async () => {
  const React = await import('react');
  const LocalPanel = () => React.createElement('p', null, 'Speech model pane');
  const Broken = (): never => { throw new Error('panel bug'); };
  const CloudPanel = () => React.createElement('p', null, 'Acme settings');
  const pane = await mount({ panels: [LocalPanel, Broken, CloudPanel] });
  try {
    assert.match(pane.text(), /Speech model pane/);
    assert.doesNotMatch(pane.text(), /failed to render|Acme settings/);
    await pane.choose(2);
    assert.match(pane.text(), /The plugin acme-dictation failed to render/);
    assert.match(pane.text(), /Not allowed yet/);
    assert.doesNotMatch(pane.text(), /Speech model pane|Acme settings/);
    await pane.choose(0);
    assert.match(pane.text(), /Speech model pane/);
    assert.equal((await pane.optionsList()).length, 4, 'the pane lives on');
  } finally { await pane.unmount(); }
});

test('a third-party detail link leaves the choice alone and replaces the whole Voice overview', async () => {
  const React = await import('react');
  const { useDictationSettingsPage } = await import('@timon/ui');
  function CloudPanel() {
    const page = useDictationSettingsPage();
    return page?.isOpen ? React.createElement('p', null, 'Acme catalog')
      : React.createElement('button', { onClick: page?.open }, 'Manage Acme');
  }
  const pane = await mount({ panels: [Panel, CloudPanel, Panel], requested: 'acme-cloud', pageTitle: 'Cloud models' });
  try {
    assert.match(pane.text(), /Cloud models/);
    assert.match(pane.text(), /Acme catalog/);
    assert.doesNotMatch(pane.text(), /Voice overview/);
    assert.ok(!document.querySelector('[role="dialog"]'));
    await pane.click('Voice');
    assert.equal(pane.select().textContent, 'Automatic');
    assert.match(pane.text(), /Voice overview/);
    await pane.choose(2);
    await pane.click('Manage Acme');
    assert.match(pane.text(), /Acme catalog/);
    await pane.click('Voice');
    assert.match(pane.text(), /Manage Acme/);
  } finally { await pane.unmount(); }
});

test('a panel the plugin also grafted in settings.voice is painted once, in the graft', async () => {
  const React = await import('react');
  const CloudPanel = () => React.createElement('p', null, 'Acme settings');
  const pane = await mount({
    panels: [Panel, CloudPanel, Panel],
    before: async () => {
      const { declareSlot, register } = await import('@/lib/plugin-host/slots');
      // Declared by the settings layout in the app; not by the test registry.
      declareSlot('settings.voice', 'list');
      register({ slot: 'settings.voice', pluginId: 'acme-dictation', key: 'cloud' }, CloudPanel);
    },
  });
  try {
    await pane.choose(2);
    assert.doesNotMatch(pane.text(), /Acme settings/);
  } finally { await pane.unmount(); }
});
