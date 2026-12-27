/**
 * The cards of the chat that ship as packages without a daemon half, from the
 * `lib/client.js` each ships: the place a card had as a module, `ui.hidden`,
 * and what it shows of the chat it is mounted in.
 */
import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import type { ChatInfoValue, ChatRailValue } from '@/components/chat/chat-rails';
import type { Agent } from '@/components/chat/chat-types';
import type { Capabilities } from '@/lib/capabilities';
import { packageSurfaces } from '@/lib/package-client-test-dom';

const CARDS = [
  { pkg: 'files-widget', key: 'Files', slot: 'chat.left.widget', zone: 'chat.panel.files', title: 'Files', formerIds: ['plugin:@timon/files-widget:Files', 'plugin:@timon/kanban-code:Files', 'plugin:@timon/agents:Files'] },
  { pkg: 'skills-widget', key: 'skills', slot: 'chat.right.widget', zone: 'chat.panel.skills', title: 'Agent skills', formerIds: ['plugin:@timon/skills-widget:skills', 'plugin:@timon/agents:skills'] },
  { pkg: 'mcp-widget', key: 'mcp', slot: 'chat.right.widget', zone: 'chat.panel.mcp', title: 'MCP servers', formerIds: ['plugin:@timon/mcp-widget:mcp', 'plugin:@timon/agents:mcp'] },
] as const;

async function browser(t: TestContext) {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/chat', pretendToBeVisual: true });
  // Last in, first out: a card unmounts while the page it is on still stands.
  const leave: Array<() => void | Promise<void>> = [];
  t.after(async () => { for (const undo of leave.reverse()) await undo(); });
  const install = (key: string, value: unknown) => {
    const before = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
    leave.push(() => { if (before) Object.defineProperty(globalThis, key, before); else Reflect.deleteProperty(globalThis, key); });
  };
  for (const key of ['document', 'navigator', 'HTMLElement', 'Element', 'Node', 'Event', 'MouseEvent', 'CustomEvent', 'MutationObserver', 'getComputedStyle', 'localStorage']) {
    install(key, (dom.window as unknown as Record<string, unknown>)[key]);
  }
  install('window', dom.window);
  install('self', dom.window);
  install('IS_REACT_ACT_ENVIRONMENT', true);
  const hidden: string[] = [];
  install('fetch', async (url: string) => Response.json(url === '/api/ui/capabilities'
    ? { edition: 'free', profile: 'default', capabilities: [], kernel: true, developer: { unsignedPlugins: false }, ui: { hidden, home: '/' }, modules: [] }
    : {}));
  const { setLocale } = await import('@/lib/i18n');
  setLocale('en');
  const { fetchCapabilities, resetCapabilitiesCacheForTests } = await import('@/lib/capabilities');
  resetCapabilitiesCacheForTests();
  return { dom, leave, hide: async (...zones: string[]) => { hidden.splice(0, hidden.length, ...zones); await fetchCapabilities(true); } };
}

for (const card of CARDS) {
  test(`${card.pkg}: the card keeps the places it had, and follows \`ui.hidden\``, async (t) => {
    const { hide } = await browser(t);
    const slots = await import('@/lib/plugin-host/slots');
    slots.resetSlotsForTests();
    slots.declareSlot(card.slot, 'list');
    const { packageClient } = await import('@/lib/package-client-test-dom');
    const { mountBundledClients } = await import('@/plugins-client/mount');
    const unmount = mountBundledClients(null, [await packageClient(card.pkg)]);
    const shown = () => slots.slotEntries(card.slot);
    await hide();
    assert.deepEqual(shown().map((e) => `${e.pluginId}:${e.key}`), [`${card.pkg}:${card.key}`]);
    assert.equal(shown()[0]!.widget?.title, card.title);
    assert.deepEqual(shown()[0]!.widget?.formerIds, card.formerIds);
    await hide(card.zone);
    assert.equal(shown().length, 0, 'hidden by the configuration');
    await hide();
    assert.equal(shown().length, 1);
    unmount();
    assert.equal(shown().length, 0);
  });
}

/** The card of a package beside a chat described by `agent` and `info`. */
async function paint(t: TestContext, pkg: string, agent: Partial<Agent>, info: Partial<ChatInfoValue>) {
  const { dom, leave } = await browser(t);
  const React = await import('react');
  const { createRoot } = await import('react-dom/client');
  const { ChatRailProvider } = await import('@/components/chat/chat-rails');
  const { surfaces, dispose } = await packageSurfaces(pkg);
  const Card = surfaces.find((s) => s.widget)!.Component;
  const value = { agentId: 'sable', slug: null, agent: { name: 'sable', ...agent } } as unknown as ChatRailValue;
  const root = createRoot(dom.window.document.getElementById('root')!);
  await React.act(async () => {
    root.render(React.createElement(React.Fragment, null,
      React.createElement(ChatRailProvider, { value, info: { onSkillsShown() {}, onMcpShown() {}, ...info } as ChatInfoValue, children: React.createElement('section', { id: 'chat' }, React.createElement(Card)) }),
      React.createElement('section', { id: 'elsewhere' }, React.createElement(Card))));
  });
  leave.push(async () => { await React.act(async () => root.unmount()); dispose(); });
  const host = dom.window.document.querySelector('#chat')!;
  assert.equal(dom.window.document.querySelector('#elsewhere')!.textContent, '', 'outside a chat, nothing');
  const button = (name: string) => {
    const found = Array.from(host.querySelectorAll('button')).find((b) => b.textContent?.includes(name));
    assert.ok(found, name);
    return found;
  };
  return { host, button, click: async (name: string) => { await React.act(async () => { button(name).click(); }); } };
}

test('mcp-widget: which servers the agent is given, and a click switches one', async (t) => {
  const toggled: string[] = [];
  const { host, button, click } = await paint(t, 'mcp-widget', { mcp_servers: ['kettle'], excluded_mcp_servers: ['drive'] }, {
    allMcp: [
      { id: 'kettle', transport_type: 'stdio', tools_count: 2 },
      { id: 'oven', transport_type: 'http', tools_count: 1 },
      { id: 'mail', transport_type: 'external', source: 'claude_ai', tools_count: 3 },
      { id: 'drive', transport_type: 'external', source: 'claude_ai', tools_count: 3 },
    ],
    mcpRead: true, onToggleMcp: (id) => { toggled.push(id); }, onToggleNoAccountConnectors: () => {},
  });
  const on = (name: string) => button(name).className.includes('text-primary');
  assert.deepEqual(['kettle', 'oven', 'mail', 'drive'].map(on), [true, false, true, false]);
  assert.match(button('kettle').title, /2 tools/);
  await click('oven');
  assert.deepEqual(toggled, ['oven']);
  assert.equal(host.querySelector('a')?.getAttribute('href'), '/plugins/connectors');
});

test('mcp-widget: account connectors blocked for everyone are off, and their switch is held', async (t) => {
  const { host, button } = await paint(t, 'mcp-widget', {}, {
    allMcp: [{ id: 'mail', transport_type: 'external', source: 'claude_ai', tools_count: 3 }],
    accountConnectors: { policy: 'blocked', locked: false, notes_connector: null },
    mcpRead: true, onToggleMcp: () => {}, onToggleNoAccountConnectors: () => {},
  });
  assert.equal(button('mail').disabled, true);
  assert.ok(!button('mail').className.includes('text-primary'));
  const held = host.querySelector<HTMLButtonElement>('[role=switch]')!;
  assert.deepEqual([held.disabled, held.getAttribute('aria-checked')], [true, 'true']);
  assert.match(host.textContent ?? '', /blocked for every agent/);
});

test('skills-widget: the skills by source, a click attaches one, and what the agent has is marked', async (t) => {
  const toggled: string[] = [];
  const skill = (id: string, source: string, over = {}) => ({ id, title: id, source, ...over });
  const { host, button, click } = await paint(t, 'skills-widget', { skills: ['brew-0', 'sweep'] }, {
    allSkills: [
      ...Array.from({ length: 8 }, (_, i) => skill(`brew-${i}`, 'timon')),
      skill('sweep', 'project'), skill('hidden', 'project', { shadowed: true }), skill('nap', 'claude-user'),
    ] as ChatInfoValue['allSkills'],
    skillsRead: true, onToggleSkill: (id) => { toggled.push(id); },
  });
  const on = (name: string) => button(name).className.includes('text-primary');
  assert.deepEqual([on('/brew-0'), on('/brew-1'), on('/sweep')], [true, false, false], 'only a skill of Timon is attached');
  assert.equal(host.textContent!.includes('/hidden'), false);
  assert.match(button('/sweep').title, /Claude Code/);
  assert.match(button('/nap').title, /import it into Timon/);
  assert.equal(host.textContent!.includes('/brew-7'), false);
  await click('+2');
  assert.ok(button('/brew-7'));
  await click('/brew-1');
  assert.deepEqual(toggled, ['brew-1']);
  assert.equal(host.querySelector('a')?.getAttribute('href'), '/plugins/skills');
});

test('files-widget: the tree of the agent\'s folder, once the conversation is shown', async (t) => {
  const { markConversationShown } = await import('@/lib/load-priority');
  const { host } = await paint(t, 'files-widget', {}, {});
  const asked: string[] = [];
  const React = await import('react');
  globalThis.fetch = (async (url: string) => {
    asked.push(url);
    return Response.json({ kind: 'dir', path: '', abs: '/home/me/tea', entries: [{ name: 'brew.md', kind: 'file', size: 12 }] });
  }) as typeof fetch;
  assert.equal(host.textContent, '');
  await React.act(async () => { markConversationShown(); });
  for (let i = 0; i < 100 && !host.textContent!.includes('brew.md'); i++) await React.act(async () => { await new Promise((r) => setTimeout(r, 20)); });
  assert.match(host.textContent ?? '', /brew\.md/);
  assert.match(asked.find((url) => url.includes('/files')) ?? '', /^\/api\/ui\/agents\/[^/]+\/files/);
});

test('files-widget: the viewer files open in goes with the package, under the same grant', async () => {
  const slots = await import('@/lib/plugin-host/slots');
  const { mountBundledClients } = await import('@/plugins-client/mount');
  const { filesWidgetClient } = await import('@/plugins-client/files-widget');
  const types = (over: Partial<Capabilities>) => {
    slots.resetSlotsForTests();
    slots.declareSlot('island.content', 'list');
    const unmount = mountBundledClients({
      edition: 'expert', profile: 'host', capabilities: [], modules: [], ui: { hidden: [], home: '/' }, kernel: true, developer: { unsignedPlugins: false }, ...over,
    }, [filesWidgetClient]);
    const found = slots.slotEntries('island.content').map((e) => `${e.pluginId}:${e.key}`);
    unmount();
    return found;
  };
  const only = (widgets: string[]): Partial<Capabilities> => ({ surfaces: { pages: ['/chat'], widgets, nav: [], plugins: [], themes: [], layouts: [] } });
  assert.deepEqual(types({}), ['@timon/files-widget:file'], 'the type stored workspaces name');
  // What the daemon says of a package that is off, or removed, under the id it had as a module.
  assert.deepEqual(types({ modules: [{ id: '@timon/files-widget', tier: 'std', active: false, reason: 'not installed', missing: [] }] }), []);
  assert.deepEqual(types(only(['files-widget'])), ['@timon/files-widget:file']);
  assert.deepEqual(types(only(['agents'])), []);
});
