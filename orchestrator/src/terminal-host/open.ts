/**
 * Opens the shells' store for the web terminal: a real pseudo-terminal per
 * session, which survives its clients (`sessions.ts`) and, through the terminal
 * host, a daemon restart (`hosted.ts`). It needs no graphical session, so it
 * works on a headless server reached from a phone.
 *
 * Who may open one: `command-requests/terminal-access.ts`.
 */
import { homedir } from 'node:os';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { daemonShutdownState } from '../daemon-shutdown.js';
import { timonVersion } from '../data-version.js';
import type { Host } from '../host/index.js';
import { TIMON_HOME } from '../paths.js';
import { settingInt } from '../settings.js';
import { HostedSessions } from './hosted.js';
import { hostFiles, type HostFiles } from './protocol.js';
import { nodePtySpawner } from './pty.js';
import { TerminalSessions } from './sessions.js';
import { localStore, type SessionStore } from './store.js';

/** The host entry of this build: `.js` once compiled, `.ts` under tsx. */
export function hostEntry(): string {
  const ext = extname(fileURLToPath(import.meta.url));
  return fileURLToPath(new URL(`./main${ext}`, import.meta.url));
}

/**
 * The host runs on the daemon's own runtime — never a `node` from PATH, whose
 * ABI may not match node-pty's binary. Its environment is the daemon's minus
 * every `TIMON_*` key (the daemon token among them), plus the home it serves.
 */
export function hostEnv(source: NodeJS.ProcessEnv = process.env, electron: string | undefined = process.versions.electron): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {};
  for (const [key, value] of Object.entries(source)) {
    if (value !== undefined && !key.startsWith('TIMON_')) env[key] = value;
  }
  env.TIMON_HOME = TIMON_HOME;
  if (electron) env.ELECTRON_RUN_AS_NODE = '1';
  return env;
}

async function launchHost(host: Host, files: HostFiles): Promise<{ via: string }> {
  const entry = hostEntry();
  const started = await host.spawnDetached!({
    name: 'timon-terminal-host',
    cmd: process.execPath,
    // Under tsx (development) the loader flags come along; a build has none to pass.
    args: [...(entry.endsWith('.ts') ? process.execArgv : []), entry],
    env: hostEnv(),
    cwd: homedir(),
    logFile: files.log,
  });
  console.log(`[terminal-web] terminal host started (${started.via}, pid ${started.pid ?? 'unknown'})`);
  return { via: started.via };
}

export function openSessions(host: Host): SessionStore {
  const idleMs = (): number => Math.max(1, settingInt('TIMON_TERMINAL_WEB_IDLE_MIN')) * 60_000;
  const local = (): TerminalSessions => new TerminalSessions({ spawn: nodePtySpawner, idleMs });
  if (!host.spawnDetached) return localStore(local());
  const files = hostFiles(TIMON_HOME);
  const hosted = new HostedSessions({
    endpoint: files.endpoint,
    tokenFile: files.token,
    build: timonVersion(),
    idleMs,
    local,
    launch: () => launchHost(host, files),
  });
  // Shells a previous daemon left in the host come back with it.
  void hosted.reconnect().then((found) => { if (found) console.log('[terminal-web] reconnected to the running terminal host'); });
  return hosted;
}

/**
 * What the terminal leaves behind when it unloads. A daemon stop disposes
 * every plugin too (`daemon-shutdown.ts`), and the terminal host
 * exists so that its shells outlive the daemon: then the store only lets go,
 * and the next daemon reconnects. Anything else (disabled, removed) kills every shell, which nobody could reach any more.
 */
export function releaseSessions(sessions: SessionStore, daemonStopping: () => boolean = () => daemonShutdownState() === 'already-stopping'): Promise<void> {
  if (daemonStopping()) {
    sessions.disconnect();
    return Promise.resolve();
  }
  return sessions.dispose();
}
