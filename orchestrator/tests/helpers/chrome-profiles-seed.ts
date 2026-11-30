/**
 * Preload for the REAL daemon, used by extensions/chrome/e2e/capture-app-settings.mjs (`node --import tsx --import <this> src/index.ts`
 * with a throwaway TIMON_HOME and a free PORT): the app needs the whole daemon (plugin list, settings) to render, so the screen is
 * photographed against it, with a FICTIONAL set of browser profiles injected through the profile-host test seam and one demo account.
 * No real browser or e-mail address is read. No Web Store id is set, so "Add to all my profiles" stays off, with its mention.
 * Once the daemon answers, prints one JSON line {ready, cookie}; the capture script waits for it.
 */
const home = process.env.TIMON_HOME;
const port = Number(process.env.PORT);
if (!home || !port) throw new Error('TIMON_HOME and PORT must be set (a throwaway home and a free port)');

const auto = await import('../../src/chrome-extension/autonomous.js');
const EXT = 'a'.repeat(32);
const chrome = { key: 'chrome' as const, name: 'Google Chrome', userDataDir: '/demo/Chrome', launcher: 'Google Chrome' };
const brave = { key: 'brave' as const, name: 'Brave', userDataDir: '/demo/Brave', launcher: 'Brave Browser' };
const DISK = [
  { browser: chrome, dir: 'Default', name: 'Work', email: 'ada@example.com' },
  { browser: chrome, dir: 'Profile 2', name: 'Personal', email: '' },
  { browser: brave, dir: 'Default', name: 'Side project', email: '' },
];
const KEY_WORK = 'timon-wwwwwwwwwwwwwwwwwwww';
// Work is connected, Personal has the extension but is not paired yet, Side project has no extension.
auto.setProfileHost({
  list: () => DISK,
  find: (key) => (key === KEY_WORK ? DISK[0]! : null),
  open: async () => {},
  installed: (p) => !(p.dir === 'Default' && p.browser.key === 'brave'),
});

void (async () => {
  const base = `http://127.0.0.1:${port}`;
  const json = { 'content-type': 'application/json' };
  for (let i = 0; i < 400; i += 1) {
    const up = await fetch(`${base}/api/auth/me`).then((r) => r.ok, () => false);
    if (up) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  const password = 'demo-password-123';
  // The operator's own token creates the account, as the CLI does: no e-mail code is sent to anyone.
  const { ensureDaemonToken } = await import('../../src/plugins-bundled/http/auth.js');
  const setup = await fetch(`${base}/api/auth/setup`, { method: 'POST', headers: { ...json, authorization: `Bearer ${ensureDaemonToken()}` }, body: JSON.stringify({ email: 'demo@example.com', name: 'Demo', password }) });
  if (setup.status !== 201) throw new Error(`setup failed: ${setup.status} ${await setup.text()}`);
  const login = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: json, body: JSON.stringify({ email: 'demo@example.com', password }) });
  const { SESSION_COOKIE } = await import('../../src/users/session.js');
  const cookie = login.headers.getSetCookie().map((l) => new RegExp(`^${SESSION_COOKIE}=([^;]+)`).exec(l)?.[1]).find(Boolean);
  if (!cookie) throw new Error('no session cookie');

  const { createToken } = await import('../../src/chrome-extension/store.js');
  const { setAutonomyByPerson } = await import('../../src/chrome-extension/shared-settings.js');
  const { dbApi } = await import('../../src/db.js');
  const user = dbApi.getActiveSuperadmin()!;
  setAutonomyByPerson(user.id, true, true);
  // A connection is as fresh as its last presence (75 s): repeated, with an open stream that never receives anything.
  const connect = (tokenId: string, label: string, account: string | null, profileKey: string | null) => {
    const present = () => auto.announceConnection(tokenId, user.id, { profileKey, label, account, enabled: true, paused: false, javascript: false, agents: [] });
    auto.subscribeConnection(tokenId, () => {});
    present();
    setInterval(present, 20_000).unref();
  };
  connect(createToken(user.id, EXT, 'Work', Date.now()).row.id, 'Work', 'ada@example.com', KEY_WORK);
  connect(createToken(user.id, EXT, 'Studio laptop', Date.now(), 'https://studio.tail1234.ts.net').row.id, 'Studio laptop', 'mira@example.com', null);
  console.log(JSON.stringify({ ready: true, cookie: decodeURIComponent(cookie) }));
})();
