/**
 * The settings of a messaging plugin (`packages/messaging-kit/src/client`) in
 * jsdom, against an in-memory daemon: choose a mode, link a chat with its
 * digits, become the owner, allow people and places, disconnect.
 */
import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import type { FunctionComponent } from 'react';
import type { MessagingScreens } from '../../../packages/messaging-kit/src/client/api.js';
import { FakeSettings } from '../../../packages/messaging-kit/testing/fake-settings.js';
import { packagePart, packageSurfaces } from './package-client-test-dom';
import { waitUntil } from './test-wait';

const SCREENS: MessagingScreens = { pluginId: 'chat', name: 'Telegram', own: { fields: [{ name: 'token', label: 'Bot token' }], help: { label: 'Create a bot', url: 'https://chat.example.test/bots' } } };

/** `plugin`: a plugin as it ships, instead of the kit with the words of a test. */
async function open(t: TestContext, prepare: (daemon: FakeSettings) => void = () => undefined, plugin?: string) {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/', pretendToBeVisual: true });
  const win = dom.window as unknown as Record<string, unknown>;
  const saved = new Map<string, PropertyDescriptor | undefined>();
  const install = (key: string, value: unknown): void => {
    if (!saved.has(key)) saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  };
  install('window', dom.window);
  for (const key of ['document', 'navigator', 'HTMLElement', 'HTMLButtonElement', 'Element', 'Node', 'DocumentFragment', 'MutationObserver', 'NodeFilter',
    'HTMLInputElement', 'SVGElement', 'Event', 'CustomEvent', 'FocusEvent', 'MouseEvent', 'KeyboardEvent', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame']) install(key, win[key]);
  install('IS_REACT_ACT_ENVIRONMENT', true);
  install('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  const daemon = new FakeSettings(plugin ?? 'chat');
  prepare(daemon);
  install('fetch', daemon.fetch);

  const React = await import('react');
  install('React', React);
  const { createRoot } = await import('react-dom/client');
  const { setLocale, getLocale } = await import('@/lib/i18n');
  const previous = getLocale();
  setLocale('en');
  const confirm = await import('@/components/confirm-dialog/confirm-dialog-context');
  const confirmed: string[] = [];
  confirm.answerConfirmsForTests((request) => { confirmed.push(request.title); return true; });
  const shipped = plugin === undefined ? undefined : await packageSurfaces(plugin);
  const { MessagingSettings } = await packagePart<{ MessagingSettings: FunctionComponent<MessagingScreens> }>('packages/messaging-kit', ['client/settings.tsx']);
  assert.deepEqual(shipped?.surfaces.map(({ slot }) => slot) ?? ['settings.section'], ['settings.section']);
  const root = createRoot(document.getElementById('root')!);
  t.after(async () => {
    await React.act(async () => { root.unmount(); });
    shipped?.dispose();
    confirm.answerConfirmsForTests(null);
    setLocale(previous);
    dom.window.close();
    for (const [key, descriptor] of saved) { if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete (globalThis as Record<string, unknown>)[key]; }
  });
  await React.act(async () => { root.render(shipped ? React.createElement(shipped.surfaces[0]!.Component) : React.createElement(MessagingSettings, SCREENS)); });

  const text = (): string => document.body.textContent ?? '';
  const until = (condition: () => boolean, what: string) => waitUntil(React.act, condition, what);
  const button = (label: string): HTMLElement | undefined => Array.from(document.querySelectorAll<HTMLElement>('button, a'))
    .filter((one) => (one.getAttribute('aria-label') ?? one.textContent) === label).at(-1);
  const press = async (label: string): Promise<void> => {
    await until(() => button(label) !== undefined && !(button(label) as HTMLButtonElement).disabled, `"${label}"`);
    await React.act(async () => { button(label)!.click(); });
  };
  const type = async (label: string, value: string): Promise<void> => {
    const id = Array.from(document.querySelectorAll('label')).find((one) => one.textContent === label)?.getAttribute('for');
    const input = document.getElementById(id ?? '') as HTMLInputElement;
    assert.equal(input.type, 'password', 'a credential is not shown while it is typed');
    await React.act(async () => {
      Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value')!.set!.call(input, value);
      input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    });
  };
  return { daemon, text, until, button, press, type, confirmed };
}

test('the Timon app that is not there is one sentence, without a button', async (t) => {
  const { text, until, daemon } = await open(t, (fake) => { fake.availability = 'off'; });
  await until(() => text().includes('The Timon app is not available for Telegram yet.'), 'the sentence');
  assert.deepEqual(Array.from(document.querySelectorAll('[data-connect]')).map((one) => one.getAttribute('data-connect')), ['own']);
  assert.deepEqual(daemon.calls, []);
  assert.equal(document.querySelectorAll('p').length, 0, 'one line per setting, no paragraph');
});

test('the own bot: a refused credential, then connected, its code, its owner', async (t) => {
  const { daemon, text, until, press, type, button } = await open(t, (fake) => { fake.agents = fake.agents.slice(0, 1); });
  await until(() => document.querySelector('[data-connect="own"]') !== null, 'the modes');
  await (async () => { const { act } = await import('react'); await act(async () => { document.querySelector<HTMLElement>('[data-connect="own"]')!.click(); }); })();
  await until(() => document.querySelector('[role="dialog"]') !== null, 'the window');
  await type('Bot token', ' secret-token ');
  daemon.refusal = { status: 422, reason: 'bot_refused' };
  await press('Connect');
  await until(() => daemon.calls.length === 1, 'the refusal');
  assert.ok(document.querySelector('[role="dialog"]'), 'what was typed is still there');
  await press('Connect');
  await until(() => text().includes('Send this code to Tim'), 'the code');
  assert.deepEqual(daemon.calls[1], { method: 'POST', path: '/connections', body: { mode: 'own', agent: 'timon.tim', secrets: { token: ' secret-token ' }, language: 'en' } });
  assert.ok(!document.documentElement.outerHTML.includes('secret-token'), 'shown nowhere again');
  const code = document.querySelector<HTMLInputElement>('[role="dialog"] input')!;
  assert.equal(code.value, 'TIMON-7K2M-9QXD-4HWN');
  assert.ok(code.parentElement!.querySelector('button[aria-label="Copy"]'), 'the copy picto is in the field');
  assert.equal(button('Open Telegram')!.getAttribute('href'), 'https://chat.example.test/bot?start=TIMON-7K2M-9QXD-4HWN');
  daemon.claimed('c1');
  await until(() => text().includes('Ada is the owner'), 'the owner');
  await press('Close');
});

test('the Timon app: the digits beside the link, wait for the confirmation, and the code when the owner is not known', async (t) => {
  const { daemon, text, until, press, button } = await open(t, (fake) => { fake.agents = fake.agents.slice(0, 1); fake.link = { ...fake.link, groupUrl: 'https://chat.example.test/group', directUrl: 'https://chat.example.test/direct', code: 'one-use-code' }; });
  await until(() => document.querySelector('[data-connect="official"]') !== null, 'the relay to answer');
  const { act } = await import('react');
  await act(async () => { document.querySelector<HTMLElement>('[data-connect="official"]')!.click(); });
  await press('Connect');
  await until(() => document.querySelector('[data-link-check]') !== null, 'the link');
  assert.match(document.querySelector('[data-link-check]')!.textContent!, /^042 917Confirm only if Telegram shows these same digitsOnly open a link you asked for\.$/);
  assert.ok(text().includes('Waiting for you to confirm in Telegram…'));
  assert.deepEqual(['Open Telegram', 'Link a group', 'Open the direct chat'].map((label) => button(label)?.getAttribute('href')), ['https://chat.example.test/link', 'https://chat.example.test/group', 'https://chat.example.test/direct']);
  // Waited for before the link is shown: whoever opens it may become the owner.
  assert.deepEqual(daemon.calls.map(({ path }) => path), ['/connections', 'timon:/c1/claim', '/connections/c1/link']);
  const view = await (await daemon.fetch('/api/ui/plugins/chat/connections')).json() as { connections: { relay: { routes: { id: string; label: string }[] } }[] };
  assert.deepEqual(view.connections[0]!.relay.routes, [], 'nothing is linked before the person confirms');
  daemon.linked('c1', { id: 'r1', label: 'Family' });
  await until(() => text().includes('Linked: Family'), 'the route');
  await until(() => text().includes('Become the owner'), 'the code step');
  daemon.claimed('c1');
  await until(() => text().includes('Ada is the owner'), 'the owner');
});

test('a bot carried over: why it waits is said, and its groups show before it has an owner', async (t) => {
  const { text, until } = await open(t, (fake) => {
    const { timon } = fake.add('own');
    timon.status = { ...timon.status, state: 'connecting', reason: 'Another program reads this bot' };
    timon.access.places = [{ id: 'family', name: 'Family', kind: 'group', members: 'everyone', post: false }];
  });
  await until(() => text().includes('Another program reads this bot'), 'the reason');
  assert.ok(text().includes('Family'));
  assert.ok(text().includes('Nobody yet'));
});

test('a connection: one line per setting, people and places decided in Timon, disconnect behind its question', async (t) => {
  const { daemon, text, until, press, confirmed } = await open(t, (fake) => {
    const { timon, view } = fake.add('official');
    view.relay!.routes = [{ id: 'r1', label: 'Ada' }];
    timon.access.owner = { id: 'ada', name: 'Ada' };
    timon.access.requests = [{ id: 'eve', name: 'Eve', place: { id: 'eve', kind: 'direct' }, at: 1 }];
    timon.access.people = [{ id: 'bob', name: 'Bob', place: { id: 'general', name: 'General', kind: 'group' }, at: 1 }];
  });
  await until(() => text().includes('Requests'), 'the connection');
  for (const line of ['Connected', 'Agent that answers', 'Owner', 'Linked to', 'EveDirect chat', 'BobGeneral', 'None opened']) assert.ok(text().includes(line), line);
  assert.equal(document.querySelectorAll('[data-messaging-settings] p, [data-messaging-settings] input:not([type="checkbox"])').length, 0, 'no field and no paragraph on the page');
  await press('Allow Eve');
  await until(() => !text().includes('Requests'), 'the request answered');
  assert.deepEqual(daemon.calls.at(-1), { method: 'PUT', path: 'timon:/c1/people', body: { place: 'eve', sender: 'eve', decision: 'allow' } });

  await press('Add');
  await press('Newsroom');
  await press('Add');
  await until(() => text().includes('NewsroomPeople you allow'), 'the place');
  await press('Unlink Ada');
  await until(() => text().includes('Nothing yet'), 'the chat gone');
  await press('Disconnect');
  await until(() => text().includes('Connect Telegram'), 'the modes again');
  assert.deepEqual(confirmed, ['Disconnect Telegram?']);
  assert.equal(daemon.calls.at(-1)!.method, 'DELETE');
});

test('Discord as it ships: the bot token, then the code beside the invitation of the bot', async (t) => {
  const { daemon, until, press, type, button, text } = await open(t, (fake) => { fake.agents = fake.agents.slice(0, 1); }, 'discord');
  await until(() => document.querySelector('[data-connect="own"]') !== null, 'the modes');
  assert.ok(text().includes('Connect Discord'));
  const { act } = await import('react');
  await act(async () => { document.querySelector<HTMLElement>('[data-connect="own"]')!.click(); });
  await until(() => button('Create a bot on Discord') !== undefined, 'the window');
  assert.equal(button('Create a bot on Discord')!.getAttribute('href'), 'https://discord.com/developers/applications');
  await type('Bot token', 'dummy-credential');
  await press('Connect');
  await until(() => text().includes('Send this code to Tim'), 'the code');
  assert.ok(button('Invite the bot')?.getAttribute('href'), 'a bot of Discord cannot be written to before it shares a server');
  assert.equal(button('Open Discord'), undefined);
  daemon.claimed('c1');
  await until(() => text().includes('Ada is the owner'), 'the owner');
  await press('Close');
});

const whatsapp = (daemon: FakeSettings): void => {
  daemon.modes = { own: false, official: true };
  daemon.agents = daemon.agents.slice(0, 1);
  daemon.link = { ...daemon.link, url: 'https://wa.me/15550100123?text=AbCdEfGhIjKlMnOpQr_-01' };
};

test('WhatsApp that cannot be connected says why, and offers nothing to press', async (t) => {
  for (const [availability, sentence] of [['off', 'The Timon app is not available for WhatsApp yet.'], ['unreachable', "Timon's relay cannot be reached right now."]] as const) {
    await t.test(availability, async (inner) => {
      const { text, until } = await open(inner, (daemon) => { whatsapp(daemon); daemon.availability = availability; }, 'whatsapp');
      await until(() => text().includes(sentence), 'the sentence');
      assert.equal(document.querySelectorAll('button, a').length, 0);
      assert.ok(!text().includes('Connect WhatsApp'));
    });
  }
});

test('WhatsApp: the way of the messages before connecting, then the link as a code to scan', async (t) => {
  const { daemon, text, until, press, button } = await open(t, whatsapp, 'whatsapp');
  await press('Connect');
  const notice = await (async () => { await until(() => document.querySelector('[data-official-notice]') !== null, 'the notice'); return document.querySelector('[data-official-notice]')!.textContent!; })();
  assert.match(notice, /through WhatsApp, then through Timon's relay, which does not store them/);
  assert.match(notice, /phone numbers of the European Economic Area/);
  assert.deepEqual(daemon.calls, [], 'nothing is made before the person agrees');
  await press('Connect');
  await until(() => document.querySelector('[data-qr] path') !== null, 'the code');
  assert.equal(button('Open WhatsApp')!.getAttribute('href'), daemon.link.url);
  assert.ok(text().includes('Your country may not be supported yet.'));
  assert.doesNotMatch(document.body.innerHTML, /end-to-end|encrypt/i);
  daemon.linked('c1', { id: 'r1', label: 'WhatsApp' });
  daemon.claimed('c1', { id: 'FR.ada', name: 'WhatsApp' });
  await until(() => document.querySelector('[role="dialog"]') === null, 'the window closed by itself');
  assert.ok(!text().includes('Channels and groups'), 'there is none in WhatsApp');
  await press('The agent may write there on its own');
  await until(() => daemon.calls.some(({ path }) => path === 'timon:/c1/places'), 'the permission');
  assert.deepEqual(daemon.calls.at(-1), { method: 'PUT', path: 'timon:/c1/places', body: { id: 'FR.ada', name: 'WhatsApp', kind: 'direct', members: 'listed', post: true } });
});

test('WhatsApp switched off at the relay after the connection was made: one sentence, no code nor link to press', async (t) => {
  const { text, until, button } = await open(t, (daemon) => {
    whatsapp(daemon);
    const { view, timon } = daemon.add('official');
    view.relay = { online: false, off: true, routes: [{ id: 'r1', label: 'WhatsApp' }] };
    timon.status = { ...timon.status, state: 'connecting', reason: 'The Timon app is switched off for this platform' };
  }, 'whatsapp');
  await until(() => text().includes('The Timon app is not available for WhatsApp yet.'), 'the sentence');
  assert.ok(!text().includes('Connecting…'), 'it is not on its way');
  for (const label of ['Link', 'Show the code']) assert.equal(button(label), undefined, label);
});

test('the QR code of a link: codes a separate reader has read, and a text that is too long', async () => {
  const { qrCode } = await import('../../../plugins/whatsapp/src/qr.js');
  const drawn = (text: string): string => createHash('sha256').update(qrCode(text).map((row) => row.map(Number).join('')).join('\n')).digest('hex').slice(0, 16);
  // One block, two blocks, four: read back with zxing-cpp when they were written.
  assert.deepEqual(['a', 'https://wa.me/15550100123?text=AbCdEfGhIjKlMnOpQr_-01', 'x'.repeat(106)].map((text) => [qrCode(text).length, drawn(text)]), [[21, 'e8ab680854e4019c'], [33, 'db2e574e368939e1'], [41, '536f804ac066bd50']]);
  assert.throws(() => qrCode('x'.repeat(107)), /Too long/);
});
