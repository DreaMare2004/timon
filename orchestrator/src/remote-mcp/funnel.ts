/**
 * "Reachable by Claude and ChatGPT": publish ONLY the MCP endpoint and the
 * OAuth routes an outside service calls on the internet, with Tailscale
 * Funnel. Claude's and ChatGPT's connectors are called from their own
 * servers, which a tailnet-only address never reaches.
 *
 * What makes it narrow, and why each limit holds:
 *  - Funnel is switched on per `host:port`, so the port must carry nothing
 *    else: a port is taken only when it is empty or already holds our paths
 *    alone. The web interface (443 on most machines) is never funnelled.
 *  - Only `funnelPaths()` are forwarded, each to the same path on this
 *    daemon's loopback. The consent page is not among them: the browser that
 *    approves an app opens it on the tailnet (`authorizationOrigin`).
 *  - Every path keeps its own guard: `/mcp` refuses anything but an OAuth
 *    grant, registration is capped, the token endpoint needs PKCE.
 *
 * Every argv here is built from constants and a port from `FUNNEL_PORTS`;
 * nothing a request sends ever reaches a command line.
 */
import { config } from '../config/load.js';
import { whichBin } from '../doctor.js';
import { getHost } from '../host/index.js';
import type { ExecResult } from '../host/types.js';
import { tailscaleCliOpts } from '../host/tailscale-cli.js';
import { parseTailscaleStatus } from '../web-access.js';
import { classifyServeOutput, daemonTarget, manualCommand } from '../tailnet-publish.js';
import { MCP_PATH, PROTECTED_RESOURCE_METADATA_PATH } from './auth.js';
import {
  AUTHORIZATION_SERVER_METADATA_PATH, OAUTH_REGISTER_PATH, OAUTH_REVOKE_PATH, OAUTH_TOKEN_PATH,
} from './oauth-routes.js';

/** The ports Funnel accepts, in order of preference: 443 last, it usually serves the web interface. */
export const FUNNEL_PORTS = [10000, 8443, 443] as const;

const LOOPBACK_TARGET_HOSTS: ReadonlySet<string> = new Set(['127.0.0.1', 'localhost', '[::1]']);
const STATUS_TIMEOUT_MS = 10_000;
const FUNNEL_TIMEOUT_MS = 20_000;

/**
 * What an outside service calls. A function, not a constant: `oauth-routes.ts`
 * imports this module back, and its constants are not set yet at load time.
 * The two metadata paths are prefixes, so their `/mcp` variants pass too.
 */
export function funnelPaths(): string[] {
  return [
    MCP_PATH, PROTECTED_RESOURCE_METADATA_PATH, AUTHORIZATION_SERVER_METADATA_PATH,
    OAUTH_REGISTER_PATH, OAUTH_TOKEN_PATH, OAUTH_REVOKE_PATH,
  ];
}

type ServeConfig = {
  TCP?: Record<string, unknown>;
  Web?: Record<string, { Handlers?: Record<string, { Proxy?: unknown } | undefined> } | undefined>;
  AllowFunnel?: Record<string, unknown>;
};

function asConfig(payload: unknown): ServeConfig {
  return payload && typeof payload === 'object' ? payload as ServeConfig : {};
}

function portOf(hostPort: string): number | null {
  const port = Number(/:(\d+)$/.exec(hostPort)?.[1]);
  return Number.isInteger(port) ? port : null;
}

function targetsDaemon(proxy: unknown, path: string, daemonPort: number): boolean {
  if (typeof proxy !== 'string') return false;
  try {
    const url = new URL(proxy);
    return (url.protocol === 'http:' || url.protocol === 'https:') && LOOPBACK_TARGET_HOSTS.has(url.hostname)
      && url.port === String(daemonPort) && (url.pathname === path || url.pathname === `${path}/`);
  } catch {
    return false;
  }
}

/** Every handler on `hostPort` is one of ours, forwarding to this daemon. */
function holdsOnlyOurs(cfg: ServeConfig, hostPort: string, daemonPort: number): boolean {
  const handlers = Object.entries(cfg.Web?.[hostPort]?.Handlers ?? {});
  const ours = new Set(funnelPaths());
  return handlers.length > 0 && handlers.every(([path, h]) => ours.has(path) && targetsDaemon(h?.Proxy, path, daemonPort));
}

/** `https://host[:port]` of the funnelled MCP endpoint, `null` when it is not published. */
export function publicMcpOrigin(payload: unknown, daemonPort: number): string | null {
  const cfg = asConfig(payload);
  for (const [hostPort, allowed] of Object.entries(cfg.AllowFunnel ?? {})) {
    if (allowed !== true) continue;
    const handler = cfg.Web?.[hostPort]?.Handlers?.[MCP_PATH];
    if (!handler || !targetsDaemon(handler.Proxy, MCP_PATH, daemonPort)) continue;
    try {
      return new URL(`https://${hostPort}`).origin;
    } catch {
      continue;
    }
  }
  return null;
}

/**
 * The port our paths may go on: one already holding them alone, else one the
 * serve config does not use at all. `null` when every Funnel port carries
 * something else.
 */
export function funnelPort(payload: unknown, daemonPort: number): number | null {
  const cfg = asConfig(payload);
  const webKeys = Object.keys(cfg.Web ?? {});
  for (const port of FUNNEL_PORTS) {
    const keys = webKeys.filter((key) => portOf(key) === port);
    if (keys.length > 0 && keys.every((key) => holdsOnlyOurs(cfg, key, daemonPort))) return port;
  }
  const used = new Set<number>();
  for (const key of Object.keys(cfg.TCP ?? {})) {
    const port = Number(key);
    if (Number.isInteger(port)) used.add(port);
  }
  for (const key of webKeys) {
    const port = portOf(key);
    if (port !== null) used.add(port);
  }
  return FUNNEL_PORTS.find((port) => !used.has(port)) ?? null;
}

export function funnelOnArgs(port: number, path: string, target: string): string[] {
  return ['funnel', '--bg', '--yes', `--https=${port}`, `--set-path=${path}`, `${target}${path}`];
}

export function funnelOffArgs(port: number, path: string): string[] {
  return ['funnel', '--yes', `--https=${port}`, `--set-path=${path}`, 'off'];
}

export type FunnelFailure =
  | 'not_installed' | 'not_connected' | 'funnel_disabled' | 'permission' | 'no_free_port'
  | 'listen_not_loopback' | 'unreadable' | 'failed';

export type FunnelResult =
  | { ok: true; url: string | null }
  | { ok: false; reason: FunnelFailure; command: string | null; enableUrl: string | null; detail: string | null };

export type FunnelDeps = {
  platform: NodeJS.Platform;
  binary: string | null;
  daemonHost: string;
  daemonPort: number;
  run(binary: string, args: string[]): Promise<ExecResult>;
};

function firstLine(text: string): string | null {
  const line = text.split(/\r?\n/).map((l) => l.trim()).find((l) => l.length > 0);
  return line ? line.slice(0, 200) : null;
}

async function readJson(deps: FunnelDeps, binary: string, args: string[]): Promise<{ ok: true; value: unknown } | { ok: false; output: string }> {
  let r: ExecResult;
  try {
    r = await deps.run(binary, args);
  } catch (err) {
    return { ok: false, output: (err as Error).message ?? '' };
  }
  if (r.code !== 0) return { ok: false, output: `${r.stdout}\n${r.stderr}` };
  if (r.stdout.trim() === '') return { ok: true, value: {} };
  try {
    return { ok: true, value: JSON.parse(r.stdout) as unknown };
  } catch {
    return { ok: false, output: `${r.stdout}\n${r.stderr}` };
  }
}

type Ready = { ok: true; binary: string; target: string; serve: unknown } | Extract<FunnelResult, { ok: false }>;

/** The checks both directions share: tailscale present, connected, and its serve config read. */
async function prepare(deps: FunnelDeps): Promise<Ready> {
  const fail = (reason: FunnelFailure, extra: { command?: string | null; enableUrl?: string | null; detail?: string | null } = {}) => ({
    ok: false as const, reason, command: extra.command ?? null, enableUrl: extra.enableUrl ?? null, detail: extra.detail ?? null,
  });
  const target = daemonTarget(deps.daemonHost, deps.daemonPort);
  if (!target) return fail('listen_not_loopback');
  const binary = deps.binary;
  if (!binary) return fail('not_installed');
  const status = await readJson(deps, binary, ['status', '--json']);
  const parsed = parseTailscaleStatus(status.ok ? status.value : null);
  if (parsed.state !== 'Running' || !parsed.dnsName) {
    return fail('not_connected', { command: manualCommand(deps.platform, binary, ['up']) });
  }
  // An unreadable config is not an empty one: taken for "nothing served", it would funnel a port that carries the interface.
  const serve = await readJson(deps, binary, ['serve', 'status', '--json']);
  if (!serve.ok) {
    const verdict = classifyServeOutput(serve.output);
    return fail(verdict.reason === 'permission' ? 'permission' : 'unreadable', {
      command: manualCommand(deps.platform, binary, ['serve', 'status']),
      detail: verdict.reason === 'permission' ? null : firstLine(serve.output),
    });
  }
  return { ok: true, binary, target, serve: serve.value };
}

async function runEach(deps: FunnelDeps, binary: string, argvs: string[][]): Promise<Extract<FunnelResult, { ok: false }> | null> {
  for (const args of argvs) {
    const command = manualCommand(deps.platform, binary, args);
    let r: ExecResult;
    try {
      r = await deps.run(binary, args);
    } catch (err) {
      return { ok: false, reason: 'failed', command, enableUrl: null, detail: firstLine((err as Error).message ?? '') };
    }
    if (r.code === 0) continue;
    const output = `${r.stdout}\n${r.stderr}`;
    const verdict = classifyServeOutput(output);
    const reason: FunnelFailure = verdict.reason === 'serve_disabled' || /funnel.*not (enabled|available|allowed)/i.test(output)
      ? 'funnel_disabled' : verdict.reason;
    return {
      ok: false,
      reason,
      command: reason === 'funnel_disabled' ? null : command,
      enableUrl: verdict.enableUrl,
      detail: reason === 'failed' ? firstLine(r.stderr) ?? firstLine(r.stdout) : null,
    };
  }
  return null;
}

export async function openPublicMcp(deps: FunnelDeps): Promise<FunnelResult> {
  const ready = await prepare(deps);
  if (!ready.ok) return ready;
  const existing = publicMcpOrigin(ready.serve, deps.daemonPort);
  if (existing) return { ok: true, url: `${existing}${MCP_PATH}` };
  const port = funnelPort(ready.serve, deps.daemonPort);
  if (port === null) return { ok: false, reason: 'no_free_port', command: null, enableUrl: null, detail: null };
  const failed = await runEach(deps, ready.binary, funnelPaths().map((path) => funnelOnArgs(port, path, ready.target)));
  if (failed) return failed;
  const after = await readJson(deps, ready.binary, ['serve', 'status', '--json']);
  const origin = after.ok ? publicMcpOrigin(after.value, deps.daemonPort) : null;
  if (!origin) return { ok: false, reason: 'failed', command: null, enableUrl: null, detail: null };
  return { ok: true, url: `${origin}${MCP_PATH}` };
}

export async function closePublicMcp(deps: FunnelDeps): Promise<FunnelResult> {
  const ready = await prepare(deps);
  if (!ready.ok) return ready;
  const origin = publicMcpOrigin(ready.serve, deps.daemonPort);
  if (!origin) return { ok: true, url: null };
  const port = Number(new URL(origin).port || 443);
  const cfg = asConfig(ready.serve);
  const hostPort = Object.keys(cfg.Web ?? {}).find((key) => portOf(key) === port) ?? '';
  const present = Object.keys(cfg.Web?.[hostPort]?.Handlers ?? {}).filter((path) => funnelPaths().includes(path));
  const failed = await runEach(deps, ready.binary, present.map((path) => funnelOffArgs(port, path)));
  if (failed) return failed;
  return { ok: true, url: null };
}

export function hostFunnelDeps(): FunnelDeps {
  const cfg = config();
  return {
    platform: process.platform,
    binary: whichBin('tailscale', cfg.host.binaries).path,
    daemonHost: cfg.daemon.listen.host,
    daemonPort: cfg.daemon.listen.port,
    run: (binary, args) => getHost().execAsync(binary, args, tailscaleCliOpts(binary, {
      timeout: args[0] === 'funnel' ? FUNNEL_TIMEOUT_MS : STATUS_TIMEOUT_MS,
    })),
  };
}

let inFlight: Promise<FunnelResult> | null = null;

/** One change at a time: two clicks must not race on the same port. */
export function changePublicMcp(open: boolean, deps: () => FunnelDeps = hostFunnelDeps): Promise<FunnelResult> {
  inFlight ??= (open ? openPublicMcp(deps()) : closePublicMcp(deps())).finally(() => { inFlight = null; });
  return inFlight;
}

/** The raw serve config, read synchronously for the address the page shows; `null` when unreadable. */
export function readServeConfig(): unknown | null {
  const cfg = config();
  const { path } = whichBin('tailscale', cfg.host.binaries);
  if (!path) return null;
  try {
    const r = getHost().exec(path, ['serve', 'status', '--json'], tailscaleCliOpts(path, { timeout: STATUS_TIMEOUT_MS }));
    if (r.code !== 0) return null;
    return r.stdout.trim() === '' ? {} : JSON.parse(r.stdout) as unknown;
  } catch {
    return null;
  }
}
