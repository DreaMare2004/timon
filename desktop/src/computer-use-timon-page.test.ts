import assert from 'node:assert/strict';
import test from 'node:test';
import { ComputerCommandError, parseComputerCommand } from './computer-use-protocol.js';
import { ComputerUseService } from './computer-use-service.js';
import { createFakeA11yBackend } from './computer-use-a11y-fake.js';
import type { SystemCommand } from './computer-use-input.js';
import { isTimonPage, originMarkers } from './computer-use-timon-page.js';
import { readForegroundWindow } from './computer-use-windows.js';

const ORIGINS = ['http://127.0.0.1:3110', 'http://127.0.0.1:3010'];
const TIMON_TITLE = 'Timon beta - Agentic Workstation';

test('a title starting with the product name is a Timon page, in every browser and in the desktop app', () => {
  for (const title of [
    'Timon',
    'Timon DEV',
    `${TIMON_TITLE}`,
    `${TIMON_TITLE} DEV`,
    `${TIMON_TITLE} - Google Chrome`,
    `${TIMON_TITLE} - Brave`,
    `${TIMON_TITLE} — Mozilla Firefox`,
    `${TIMON_TITLE} and 2 more pages - Personal - Microsoft​ Edge`,
    `(3) ${TIMON_TITLE} - Google Chrome`,
    `  ● ${TIMON_TITLE}`,
  ]) assert.equal(isTimonPage(title), true, title);
});

test('other windows are not Timon pages, a folder or a word that merely contains the name included', () => {
  for (const title of [
    '',
    'timon — Visual Studio Code',
    'AGENTS.md — timon — Visual Studio Code',
    'riderfx3@host: ~/webdev/projects/timon',
    'Timonerie - Wikipedia - Mozilla Firefox',
    'timon e2e',
    'Docs - Firefox',
    'About Timon - Google Search - Google Chrome',
  ]) assert.equal(isTimonPage(title, ORIGINS), false, title);
});

test('a title carrying the host and port of an app of this home is a Timon page, whatever the loopback spelling', () => {
  assert.equal(isTimonPage('127.0.0.1:3110/chat - Google Chrome', ORIGINS), true);
  assert.equal(isTimonPage('localhost:3110/agents — Mozilla Firefox', ORIGINS), true);
  assert.equal(isTimonPage('http://[::1]:3010/api/health', ORIGINS), true);
  assert.equal(isTimonPage('127.0.0.1:31100/x - Google Chrome', ORIGINS), false, 'another port that starts the same');
  assert.equal(isTimonPage('10.127.0.0.1:3110', ORIGINS), false, 'another host that ends the same');
  assert.equal(isTimonPage('localhost:3000 - Google Chrome', ORIGINS), false, 'another local app');
  assert.equal(isTimonPage('127.0.0.1:3110/chat - Google Chrome'), false, 'without origins only the name decides');
});

test('origin markers: loopback aliases, a remote host, nothing too broad and nothing invalid', () => {
  assert.deepEqual(originMarkers(['http://127.0.0.1:3110']), ['localhost:3110', '127.0.0.1:3110', '[::1]:3110']);
  assert.deepEqual(originMarkers(['https://timon.example.com:8443', 'https://timon.example.com']), ['timon.example.com:8443', 'timon.example.com']);
  assert.deepEqual(originMarkers(['http://localhost', 'file:///tmp/x', 'not a url']), [], 'a bare localhost would match any local page');
});

// ── The service, on each system's own way of reading the window in front ────────

const display = { width: 1440, height: 900, scaleFactor: 1 };
const isMacForeground = (command: SystemCommand): boolean => command.file === 'osascript' && command.args.some((arg) => arg.includes('frontmostApplication') && !arg.includes('CGWindowList'));

/** A simulated machine whose window in front is a browser titled `title`. */
function machine(platform: 'darwin' | 'win32' | 'linux', title: string) {
  const inputs: SystemCommand[] = [];
  const exec = async (command: SystemCommand): Promise<{ stdout: string }> => {
    if (platform === 'darwin') {
      if (isMacForeground(command)) return { stdout: JSON.stringify({ bundle: 'com.google.Chrome', name: 'Google Chrome', exe: 'Google Chrome', title }) };
      if (command.args.length > 4) inputs.push(command);
      return { stdout: 'true\n' };
    }
    if (platform === 'win32') {
      const query = command.env?.TIMON_CU_QUERY;
      if (query && (JSON.parse(query) as { q: string }).q === 'foreground') return { stdout: JSON.stringify({ name: 'Google Chrome', exe: 'chrome', title }) };
      if (command.env?.TIMON_CU_STEPS) inputs.push(command);
      return { stdout: '' };
    }
    const [verb] = command.args;
    if (command.file === 'xdotool' && verb === 'getactivewindow') return { stdout: '4242\n' };
    if (command.file === 'xdotool' && verb === 'getwindowpid') return { stdout: '77\n' };
    if (command.file === 'xdotool' && verb === 'getwindowname') return { stdout: `${title}\n` };
    if (command.file === 'xprop') return { stdout: 'WM_CLASS(STRING) = "Navigator", "firefox"\n' };
    if (command.file === 'ps') return { stdout: 'firefox\n' };
    if (command.file === 'xdotool' && verb !== 'version') inputs.push(command);
    return { stdout: '' };
  };
  const service = new ComputerUseService({
    platform, env: platform === 'linux' ? { DISPLAY: ':0', XDG_SESSION_TYPE: 'x11' } : {},
    exec, display: () => display, cursor: () => ({ x: 0, y: 0 }),
    capture: async () => Buffer.from([0xff, 0xd8]), screenPermission: () => 'granted', sleep: async () => {}, activeMs: 30,
    a11y: createFakeA11yBackend({}, 'unsupported'),
    timonOrigins: () => ORIGINS,
  });
  const browser = platform === 'darwin' ? 'Google Chrome' : platform === 'win32' ? 'chrome' : 'firefox';
  const run = (command: string, args?: unknown, actor: 'agent' | 'human' = 'agent') => service.handle(actor, parseComputerCommand(command, args), [browser]);
  return { run, inputs, exec };
}

const ACTIONS: Array<[string, unknown]> = [
  ['click', { x: 10, y: 10 }], ['double_click', { x: 10, y: 10 }], ['move', { x: 10, y: 10 }],
  ['drag', { fromX: 1, fromY: 1, toX: 9, toY: 9 }], ['type', { text: 'yes' }], ['key', { keys: 'Return' }],
  ['scroll', { x: 10, y: 10, deltaY: 3 }],
];

for (const platform of ['darwin', 'win32', 'linux'] as const) {
  test(`${platform}: the window in front is read with its title`, async () => {
    const { exec } = machine(platform, `${TIMON_TITLE} - Google Chrome`);
    const front = await readForegroundWindow(platform, exec);
    assert.equal(front.title, `${TIMON_TITLE} - Google Chrome`);
    assert.ok(front.app, 'the application is read too');
  });

  test(`${platform}: every mouse and keyboard action of an agent is refused on a Timon page in an allowed browser`, async () => {
    for (const title of [`${TIMON_TITLE} - Google Chrome`, '127.0.0.1:3110/chat - Google Chrome']) {
      const { run, inputs } = machine(platform, title);
      for (const [command, args] of ACTIONS) {
        await assert.rejects(run(command, args), (e: ComputerCommandError) => e.code === 'computer_timon_page' && e.statusCode === 403
          && /shows a Timon page/.test(e.message) && !e.message.includes(title), `${command} on "${title}"`);
      }
      assert.equal(inputs.length, 0, 'nothing reached the mouse or the keyboard');
    }
  });

  test(`${platform}: the same browser on another page, a screenshot of a Timon page, and a person stay allowed`, async () => {
    const other = machine(platform, 'Docs - Google Chrome');
    for (const [command, args] of ACTIONS) await other.run(command, args);
    assert.equal(other.inputs.length, ACTIONS.length);
    const timon = machine(platform, `${TIMON_TITLE} - Google Chrome`);
    await timon.run('screenshot');
    await timon.run('click', { x: 10, y: 10 }, 'human');
    assert.equal(timon.inputs.length, 1, 'a person\'s click is never judged');
  });
}

test('an accessibility action on a Timon window is refused like a click', async () => {
  const tree = [{ path: '0', role: 'button', name: 'Allow', enabled: true, actions: ['press'] }];
  const windows = [
    { id: '10:1', title: `${TIMON_TITLE} - Google Chrome`, app: 'Google Chrome', bundle: 'com.google.Chrome', focused: true },
    { id: '20:1', title: 'Docs - Google Chrome', app: 'Google Chrome', bundle: 'com.google.Chrome', focused: false },
  ];
  const backend = createFakeA11yBackend({ '10:1': tree, '20:1': tree });
  const service = new ComputerUseService({
    platform: 'darwin', env: {}, display: () => display, cursor: () => ({ x: 0, y: 0 }),
    capture: async () => Buffer.from([0xff, 0xd8]), screenPermission: () => 'granted', sleep: async () => {}, activeMs: 30,
    a11y: backend,
    exec: async (command) => (command.args.some((arg) => arg.includes('kCGWindowListOptionOnScreenOnly')) ? { stdout: JSON.stringify(windows) } : { stdout: 'true' }),
  });
  const press = (id: string) => service.handle('agent', parseComputerCommand('a11y_action', { id, action: 'press' }), ['Google Chrome']);
  await assert.rejects(press('10:1#0'), (e: ComputerCommandError) => e.code === 'computer_timon_page' && /That window shows a Timon page/.test(e.message));
  assert.equal(backend.acts.length, 0);
  await press('20:1#0');
  assert.equal(backend.acts.length, 1);
});
