/**
 * A project's window, split as a replaceable dialog: the host
 * (`ProjectEditDialog`, opened by the agents grid, a project's card, the
 * canvas and the chat's project menu) reads the record and keeps the calls to
 * the daemon; the product's window, the project's side panel, paints from
 * `useProjectEditDialog()`. The slot name `project.edit.dialog` is reserved,
 * not declared: no plugin can claim it before the client API that publishes it.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

type Call = { url: string; method: string; body: unknown };

const ACME = { slug: 'acme', name: 'Acme', color: '#112233', icon: '', workspace: 'work', cwd: '/srv/acme', speech: '' };
/** The colour the daemon draws from the name "Acme": the same formula as `autoColor`. */
const AUTO_ACME = '#d742b4';

async function mount(slug: string | null, opts: { agentsLeft?: string[]; agents?: unknown[] } = {}) {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/', pretendToBeVisual: true });
  const saved = new Map<string, PropertyDescriptor | undefined>();
  const install = (key: string, value: unknown) => {
    saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  };
  install('window', dom.window);
  install('self', dom.window);
  for (const key of ['document', 'navigator', 'HTMLElement', 'HTMLButtonElement', 'HTMLSelectElement', 'Element', 'Node',
    'DocumentFragment', 'MutationObserver', 'NodeFilter', 'HTMLInputElement', 'HTMLTextAreaElement', 'SVGElement', 'Event',
    'CustomEvent', 'FocusEvent', 'MouseEvent', 'PointerEvent', 'KeyboardEvent', 'getComputedStyle', 'localStorage']) {
    install(key, (dom.window as unknown as Record<string, unknown>)[key]);
  }
  install('requestAnimationFrame', dom.window.requestAnimationFrame.bind(dom.window));
  install('cancelAnimationFrame', dom.window.cancelAnimationFrame.bind(dom.window));
  install('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  install('IS_REACT_ACT_ENVIRONMENT', true);

  const calls: Call[] = [];
  let agentsLeft = opts.agentsLeft ?? [];
  install('fetch', async (input: string, init: RequestInit = {}) => {
    const url = String(input);
    const method = init.method ?? 'GET';
    calls.push({ url, method, body: init.body ? JSON.parse(String(init.body)) as unknown : null });
    if (url === '/api/ui/projects' && method === 'GET') {
      return Response.json({ projects: [ACME, { slug: 'beta', name: 'Beta' }] });
    }
    if (url === '/api/ui/projects' && method === 'POST') return Response.json({ ok: true });
    if (url === '/api/ui/agents' && method === 'GET') return Response.json({ agents: opts.agents ?? [] });
    if (url === '/api/ui/projects/acme/meta' && method === 'PUT') {
      // The daemon answers with what it stored: an emptied colour comes back drawn from the name.
      const sent = JSON.parse(String(init.body)) as { color?: string };
      return Response.json({ meta: { color: sent.color === '' ? AUTO_ACME : sent.color ?? ACME.color } });
    }
    if (url.startsWith('/api/ui/projects/acme') && method === 'DELETE') {
      if (agentsLeft.length && !url.includes('?agents=')) return Response.json({ agents: agentsLeft }, { status: 409 });
      agentsLeft = [];
      return Response.json({ ok: true });
    }
    return Response.json({ error: 'not_found' }, { status: 404 });
  });

  const React = await import('react');
  install('React', React);
  const { createRoot } = await import('react-dom/client');
  const { setLocale, getLocale } = await import('@/lib/i18n');
  const previousLocale = getLocale();
  setLocale('en');
  const { answerConfirmsForTests } = await import('./confirm-dialog/confirm-dialog-context');
  answerConfirmsForTests(() => true);
  const { ProjectEditDialog } = await import('./project-edit-dialog');
  const events: string[] = [];
  const root = createRoot(document.getElementById('root')!);
  const settle = async () => {
    for (let i = 0; i < 8; i += 1) await React.act(async () => { await new Promise((r) => setTimeout(r, 0)); });
  };
  await React.act(async () => {
    root.render(React.createElement(ProjectEditDialog, {
      slug, onSaved: () => events.push('saved'), onClose: () => events.push('closed'),
    }));
  });
  await settle();
  const byText = (text: string) => Array.from(dom.window.document.querySelectorAll('button')).find((b) => b.textContent?.trim() === text) ?? null;
  const click = async (el: Element | null) => {
    assert.ok(el);
    await React.act(async () => { (el as HTMLElement).dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true })); });
    await settle();
  };
  const named = (label: string) => dom.window.document.querySelector(`[aria-label="${label}"]`);
  /** A tab answers the press, a menu's trigger the pointer: both, as a mouse gives them. */
  const press = async (el: Element | null) => {
    assert.ok(el);
    await React.act(async () => {
      el.dispatchEvent(new dom.window.PointerEvent('pointerdown', { bubbles: true, button: 0, ctrlKey: false, pointerType: 'mouse' }));
      el.dispatchEvent(new dom.window.MouseEvent('mousedown', { bubbles: true, button: 0 }));
    });
    await settle();
  };
  const type = async (el: Element | null, value: string) => {
    assert.ok(el instanceof dom.window.HTMLInputElement);
    const setter = Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value')?.set;
    await React.act(async () => {
      setter?.call(el, value);
      el.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    });
    await settle();
  };
  const unmount = async () => {
    await React.act(async () => { root.unmount(); });
    // The dialog's focus scope hands the focus back on a timer after unmounting:
    // let it run while the window's globals are still installed.
    await new Promise((r) => setTimeout(r, 10));
    answerConfirmsForTests(null);
    setLocale(previousLocale);
    dom.window.close();
    for (const [k, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, k, descriptor);
      else delete (globalThis as Record<string, unknown>)[k];
    }
  };
  return { document: dom.window.document, calls, events, byText, click, named, press, type, unmount };
}

test('project.edit.dialog is reserved, not declared: no plugin claims it before its client API', async () => {
  const { PROJECT_EDIT_DIALOG_SLOT, resetSlotsForTests, slotKind } = await import('@/lib/plugin-host/slots');
  const { clientContext } = await import('@/lib/plugin-host/loader');
  assert.equal(PROJECT_EDIT_DIALOG_SLOT, 'project.edit.dialog');
  resetSlotsForTests();
  assert.equal(slotKind(PROJECT_EDIT_DIALOG_SLOT), null);
  const plugin = clientContext('acme-window', [PROJECT_EDIT_DIALOG_SLOT]);
  assert.throws(() => plugin.slots.register({ slot: PROJECT_EDIT_DIALOG_SLOT }, () => null), /not declared/);
});

test('the host reads the record and the panel paints it, its path folded behind its row', async () => {
  const view = await mount('acme');
  try {
    assert.ok(view.document.querySelector('[data-project-panel]'), 'the side panel, not a centred popup');
    assert.equal(view.document.querySelector('[data-project-panel] h2')?.textContent, 'Acme', 'the name, from the record the host read');
    assert.equal(view.document.querySelector('[data-project-panel-workspace]')?.textContent, 'work');
    const tabs = Array.from(view.document.querySelectorAll('[role="tab"]')).map((tab) => tab.textContent);
    assert.deepEqual(tabs, ['Overview', 'Agents', 'Settings'], 'no state line paints: no Git, no Services');
    await view.press(view.document.querySelector('[data-project-tab="settings"]'));
    const cwd = view.document.querySelector('[data-project-field="cwd"]');
    assert.match(cwd?.textContent ?? '', /Folder acme/);
    assert.ok(!(view.document.body.textContent ?? '').includes('/srv/acme'), 'no path stays on screen');
    assert.ok(!view.document.querySelector('input'), 'no field stays open');
  } finally {
    await view.unmount();
  }
});

test('Git and Services are the project\'s state lines, and a tab none of its lines paints is hidden', async () => {
  const { clientContext } = await import('@/lib/plugin-host/loader');
  const { useProjectSignal } = await import('./project-signal/project-signal');
  const React = await import('react');
  // The git line has nothing to say (not a repository); a plugin's CI line has.
  const quiet = () => null;
  const ci = () => {
    const signal = useProjectSignal();
    return React.createElement('div', { 'data-ci-line': `${signal?.project}:${signal?.mode}` }, 'CI passed');
  };
  const disposers = [
    clientContext('@timon/git', ['project.signal']).slots.register({ slot: 'project.signal', order: 10 }, quiet),
    clientContext('acme-ci', ['project.signal']).slots.register({ slot: 'project.signal', order: 40 }, ci),
  ];
  const view = await mount('acme');
  try {
    const tabs = Array.from(view.document.querySelectorAll('[role="tab"]')).map((tab) => tab.textContent);
    assert.deepEqual(tabs, ['Overview', 'Agents', 'Services', 'Settings'], 'Git hidden, Services shown');
    await view.press(view.document.querySelector('[data-project-tab="services"]'));
    const services = view.document.querySelector('[role="tabpanel"][data-state="active"]');
    assert.ok(services?.querySelector('[data-ci-line="acme:panel"]'), 'the plugin\'s line, in the panel\'s mode');
    assert.ok(!(services?.textContent ?? '').includes('Containers'), 'no container row of the panel\'s own');
  } finally {
    await view.unmount();
    for (const dispose of disposers) dispose();
  }
});

test('a click on an agent opens its conversation, and its chat icon names the gesture in a tooltip', async () => {
  const view = await mount('acme', { agents: [{ name: 'acme.coder', project: 'acme', role: 'coder' }, { name: 'other.coder', project: 'beta' }] });
  try {
    await view.press(view.document.querySelector('[data-project-tab="agents"]'));
    const rows = Array.from(view.document.querySelectorAll('[data-project-agent]')).map((row) => row.getAttribute('data-project-agent'));
    assert.deepEqual(rows, ['acme.coder'], 'the project\'s agents only');
    const open = view.document.querySelector('[data-project-agent="acme.coder"] [data-project-agent-open]');
    assert.equal(open?.tagName, 'A', 'the agent itself is the link');
    assert.equal(open?.getAttribute('href'), '/chat?agent=acme.coder');
    const icon = view.document.querySelector('[data-project-agent="acme.coder"] a:not([data-project-agent-open])');
    assert.equal(icon?.getAttribute('aria-label'), open?.getAttribute('aria-label'));
    assert.equal(icon?.getAttribute('title'), null, 'a real tooltip, not the browser\'s title');
    await view.click(open);
    assert.ok(view.events.includes('closed'), 'the panel leaves for the conversation');
  } finally {
    await view.unmount();
  }
});

test('a field opens in place of its row and saves through the host, the panel staying open', async () => {
  const view = await mount('acme');
  try {
    await view.press(view.document.querySelector('[data-project-tab="settings"]'));
    await view.click(view.named('Change: Name'));
    await view.type(view.document.querySelector('[data-project-field-editor="name"] input'), 'Acme Corp');
    await view.click(view.byText('Save'));
    const put = view.calls.filter((c) => c.method === 'PUT');
    assert.equal(put.length, 1);
    assert.equal(put[0]?.url, '/api/ui/projects/acme/meta');
    assert.deepEqual(put[0]?.body, { slug: 'acme', name: 'Acme Corp', color: '#112233', workspace: 'work', cwd: '/srv/acme' });
    assert.deepEqual(view.events, ['saved'], 'the caller reloads, the panel stays');
    assert.ok(!view.document.querySelector('[data-project-field-editor]'), 'the field folds back');
    assert.equal(view.document.querySelector('[data-project-panel] h2')?.textContent, 'Acme Corp');
  } finally {
    await view.unmount();
  }
});

test('the head menu deletes; refused for the agents left, it asks their fate, then deletes with it', async () => {
  const view = await mount('acme', { agentsLeft: ['acme.coder', 'acme.reviewer'] });
  try {
    await view.press(view.document.querySelector('[data-project-panel-menu]'));
    const item = Array.from(view.document.querySelectorAll('[role="menuitem"]')).find((el) => el.textContent?.trim() === 'Delete');
    assert.ok(item, 'Delete is in the head menu');
    await view.click(item);
    assert.deepEqual(view.events, [], 'nothing closes on the refusal');
    assert.match(view.document.body.textContent ?? '', /acme\.coder, acme\.reviewer/);
    const select = view.document.querySelector('select');
    assert.ok(select, 'move is preselected, towards another project');
    assert.equal((select as HTMLSelectElement).value, 'beta');
    await view.click(view.byText('Delete the project'));
    const deletes = view.calls.filter((c) => c.method === 'DELETE').map((c) => c.url);
    assert.deepEqual(deletes, ['/api/ui/projects/acme', '/api/ui/projects/acme?agents=move&to=beta']);
    assert.deepEqual(view.events, ['saved', 'closed']);
  } finally {
    await view.unmount();
  }
});

test('creation: one step of rows, no deletion; once created the panel stays on the new project', async () => {
  const view = await mount(null);
  try {
    assert.ok(!view.document.querySelector('[data-project-panel-menu]'), 'nothing to delete yet');
    assert.ok(!view.calls.some((c) => c.url === '/api/ui/projects' && c.method === 'GET'));
    // The name field takes the focus a beat after opening: let it, before typing.
    await new Promise((r) => setTimeout(r, 100));
    const name = view.document.querySelector('[data-project-field-editor="name"] input');
    assert.equal(view.document.activeElement, name);
    await view.type(name, 'Acme Labs');
    await view.click(view.byText('Done'));
    assert.match(view.document.querySelector('[data-project-field="slug"]')?.textContent ?? '', /acme-labs/, 'the slug follows the name');
    await view.click(view.document.querySelector('[data-project-create]'));
    const post = view.calls.filter((c) => c.method === 'POST' && c.url === '/api/ui/projects');
    assert.deepEqual(post.map((c) => c.body), [{ slug: 'acme-labs', name: 'Acme Labs' }]);
    assert.deepEqual(view.events, ['saved'], 'the panel stays open');
    assert.equal(view.document.querySelector('[data-project-tab="overview"]')?.getAttribute('data-state'), 'active', 'on the new project\'s overview');
  } finally {
    await view.unmount();
  }
});

test('"Auto" really clears the colour: the save sends it empty and the row reads Automatic', async () => {
  const { autoColor } = await import('@/lib/project-visual');
  assert.equal(autoColor('Acme'), AUTO_ACME, 'the stand-in daemon draws the same colour as the app');
  const view = await mount('acme');
  try {
    await view.press(view.document.querySelector('[data-project-tab="settings"]'));
    assert.match(view.document.querySelector('[data-project-field="color"]')?.textContent ?? '', /#112233/);
    await view.click(view.named('Change: Color'));
    await view.click(view.byText('auto'));
    await view.click(view.byText('Save'));
    const put = view.calls.filter((c) => c.method === 'PUT');
    assert.equal(put.length, 1);
    assert.equal((put[0]?.body as { color?: string }).color, '', 'the emptied colour is sent, not left out');
    assert.match(view.document.querySelector('[data-project-field="color"]')?.textContent ?? '', /Automatic/);

    // Saving another field afterwards does not send the colour again.
    await view.click(view.named('Change: Name'));
    await view.type(view.document.querySelector('[data-project-field-editor="name"] input'), 'Acme');
    await view.click(view.byText('Save'));
    const second = view.calls.filter((c) => c.method === 'PUT')[1]?.body as { color?: string };
    assert.equal(second.color, AUTO_ACME, 'the stored auto colour goes back as it is');
    assert.match(view.document.querySelector('[data-project-field="color"]')?.textContent ?? '', /Automatic/);
  } finally {
    await view.unmount();
  }
});
