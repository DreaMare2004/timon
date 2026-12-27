/**
 * "Open to the internet": let Claude's and ChatGPT's servers reach the MCP
 * endpoint, with Tailscale Funnel, on the address the web interface already
 * has. Their connectors call from the vendor's own servers, which a tailnet
 * address never answers, and Claude's only go out to port 443: another port is
 * not an option, and 443 is where the interface already is.
 *
 * So both share it. Funnel is a flag per `host:port` in Tailscale's serve
 * config, next to the handlers and not in them:
 *  - open: `funnel --bg --https=443 <target>` with the target the port already
 *    has. The handler is written back identical, the flag is added;
 *  - close: `serve --bg --https=443 <target>`, same target: the flag goes, the
 *    handler stays. Never `funnel … off`, which deletes the handler, and the
 *    interface's address with it.
 * The config is read again after each command and compared with the one before:
 * the flag must be the only difference, or the opening is undone.
 *
 * The flag opens the WHOLE port. What keeps the interface off the internet is
 * Timon's own filter (`funnel-filter.ts`, and its copy in the web app), which
 * relies on the header Tailscale adds to a Funnel request. Hence what is
 * checked before anything opens:
 *  - Tailscale is recent enough to add that header (`MIN_VERSION`);
 *  - every handler of the port forwards to this Timon, on the loopback: a
 *    folder, a text or another server would be public with no filter;
 *  - the server behind the port is asked, as Funnel would ask it, and must
 *    refuse the interface and answer for the connector.
 *
 * Every argv is built from constants and the target read in Tailscale's own
 * config; nothing a request sends ever reaches a command line.
 */
import http from 'node:http';
import { isDeepStrictEqual } from 'node:util';
import { config } from '../config/load.js';
import { whichBin } from '../doctor.js';
import { getHost } from '../host/index.js';
import type { ExecResult } from '../host/types.js';
import { tailscaleCliOpts } from '../host/tailscale-cli.js';
import { parseTailscaleFunnel, parseTailscaleStatus } from '../web-access.js';
import { classifyServeOutput, manualCommand } from '../tailnet-publish.js';
import { MCP_PATH, PROTECTED_RESOURCE_METADATA_PATH } from './auth.js';
import { FUNNEL_HEADER } from './funnel-filter.js';

/** The only port Claude's servers go out to. */
export const FUNNEL_PORT = 443;

/** First Tailscale release that marks a Funnel request (`Tailscale-Funnel-Request`): before it, the filter sees nothing. */
const MIN_VERSION = [1, 72] as const;

const LOOPBACK_TARGET_HOSTS: ReadonlySet<string> = new Set(['127.0.0.1', 'localhost', '[::1]']);
const STATUS_TIMEOUT_MS = 10_000;
/** The CLI may block until Funnel is allowed in the admin console: bounded, and that wait is a typed answer. */
const CHANGE_TIMEOUT_MS = 20_000;
const PROBE_TIMEOUT_MS = 5_000;
const PROBE_BODY_MAX = 16 * 1024;

type ServeConfig = {
  TCP?: Record<string, { TCPForward?: unknown } | undefined>;
  Web?: Record<string, { Handlers?: Record<string, Record<string, unknown> | undefined> } | undefined>;
  AllowFunnel?: Record<string, unknown>;
  Foreground?: Record<string, ServeConfig | undefined>;
};

function asConfig(payload: unknown): ServeConfig {
  return payload && typeof payload === 'object' ? payload as ServeConfig : {};
}

const hostPort = (dnsName: string): string => `${dnsName}:${FUNNEL_PORT}`;

function handlersOf(cfg: ServeConfig, dnsName: string): Record<string, Record<string, unknown> | undefined> {
  return cfg.Web?.[hostPort(dnsName)]?.Handlers ?? {};
}

/** The target of the root handler, `null` when writing it back would lose something it holds. */
function rootTarget(cfg: ServeConfig, dnsName: string): string | null {
  const root = handlersOf(cfg, dnsName)['/'];
  if (!root || typeof root.Proxy !== 'string') return null;
  return Object.keys(root).every((key) => key === 'Proxy') ? root.Proxy : null;
}

function isTimonTarget(proxy: unknown, timonPorts: readonly number[]): boolean {
  if (typeof proxy !== 'string') return false;
  try {
    const url = new URL(proxy);
    return url.protocol === 'http:' && LOOPBACK_TARGET_HOSTS.has(url.hostname) && timonPorts.some((port) => url.port === String(port));
  } catch {
    return false;
  }
}

/** A `tailscale serve` left running in a terminal answers before the saved config does. */
function foregroundHoldsPort(cfg: ServeConfig): boolean {
  return Object.values(cfg.Foreground ?? {}).some((session) => Object.keys(session?.TCP ?? {}).includes(String(FUNNEL_PORT))
    || Object.keys(session?.Web ?? {}).some((key) => key.endsWith(`:${FUNNEL_PORT}`)));
}

export type PortReading = { ok: true; target: string } | { ok: false; reason: 'interface_not_published' | 'port_not_ours' };

/** What port 443 of this machine carries: Timon and nothing else, or why it may not be opened. */
export function readPort(payload: unknown, dnsName: string, timonPorts: readonly number[]): PortReading {
  const cfg = asConfig(payload);
  if (foregroundHoldsPort(cfg) || cfg.TCP?.[String(FUNNEL_PORT)]?.TCPForward) return { ok: false, reason: 'port_not_ours' };
  const handlers = Object.values(handlersOf(cfg, dnsName));
  if (handlers.length === 0) return { ok: false, reason: 'interface_not_published' };
  const target = rootTarget(cfg, dnsName);
  if (!target || !handlers.every((handler) => isTimonTarget(handler?.Proxy, timonPorts))) return { ok: false, reason: 'port_not_ours' };
  return { ok: true, target };
}

/** Whether `after` is `before` with Funnel switched to `open` on this port, and nothing else touched. */
export function onlyFunnelChanged(before: unknown, after: unknown, dnsName: string, open: boolean): boolean {
  const without = (payload: unknown): ServeConfig => {
    const { AllowFunnel, ...rest } = asConfig(payload);
    const others = Object.fromEntries(Object.entries(AllowFunnel ?? {}).filter(([key]) => key !== hostPort(dnsName)));
    return Object.keys(others).length > 0 ? { ...rest, AllowFunnel: others } : rest;
  };
  return parseTailscaleFunnel(after).includes(hostPort(dnsName)) === open && isDeepStrictEqual(without(before), without(after));
}

export function openArgs(target: string): string[] {
  return ['funnel', '--bg', `--https=${FUNNEL_PORT}`, target];
}

export function closeArgs(target: string): string[] {
  return ['serve', '--bg', `--https=${FUNNEL_PORT}`, target];
}

/** Whether this Tailscale marks the requests that come from the internet. An unreadable version does not count. */
export function marksFunnelRequests(version: unknown): boolean {
  const match = typeof version === 'string' ? /^(\d+)\.(\d+)/.exec(version) : null;
  if (!match) return false;
  const [major, minor] = [Number(match[1]), Number(match[2])];
  return major > MIN_VERSION[0] || (major === MIN_VERSION[0] && minor >= MIN_VERSION[1]);
}

export type FunnelFailure =
  | 'not_installed' | 'not_connected' | 'tailscale_too_old' | 'unreadable'
  /** Nothing on 443: the interface is not on the tailnet yet, and approving an app needs it there. */
  | 'interface_not_published'
  /** 443 carries something else than Timon, which would become public too. */
  | 'port_not_ours'
  /** The server behind 443 does not answer, or does not refuse the interface to the internet. */
  | 'not_answering' | 'not_filtered'
  | 'funnel_disabled' | 'permission' | 'failed';

export type FunnelResult =
  | { ok: true; url: string | null }
  | { ok: false; reason: FunnelFailure; command: string | null; enableUrl: string | null; detail: string | null };

type Failed = Extract<FunnelResult, { ok: false }>;

export type ProbeVerdict = 'filtered' | 'not_filtered' | 'not_answering';

export type FunnelDeps = {
  platform: NodeJS.Platform;
  binary: string | null;
  /** Where the web interface listens: the target of the command to copy when 443 is empty. */
  appPort: number;
  daemonPort: number;
  run(binary: string, args: string[]): Promise<ExecResult>;
  probe(target: string, dnsName: string): Promise<ProbeVerdict>;
};

function fail(reason: FunnelFailure, extra: Partial<Omit<Failed, 'ok' | 'reason'>> = {}): Failed {
  return { ok: false, reason, command: extra.command ?? null, enableUrl: extra.enableUrl ?? null, detail: extra.detail ?? null };
}

function firstLine(text: string): string | null {
  const line = text.split(/\r?\n/).map((l) => l.trim()).find((l) => l.length > 0);
  return line ? line.slice(0, 200) : null;
}

type JsonRead = { ok: true; value: unknown } | { ok: false; output: string };

async function readJson(deps: FunnelDeps, binary: string, args: string[]): Promise<JsonRead> {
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

const readServe = (deps: FunnelDeps, binary: string): Promise<JsonRead> => readJson(deps, binary, ['serve', 'status', '--json']);

type Ready = { ok: true; binary: string; dnsName: string; version: unknown; serve: unknown };

/** The checks both directions share: tailscale present, connected, and its serve config read. */
async function prepare(deps: FunnelDeps): Promise<Ready | Failed> {
  const { binary, platform } = deps;
  if (!binary) return fail('not_installed');
  const status = await readJson(deps, binary, ['status', '--json']);
  const { state, dnsName } = parseTailscaleStatus(status.ok ? status.value : null);
  if (state !== 'Running' || !dnsName) return fail('not_connected', { command: manualCommand(platform, binary, ['up']) });
  // An unreadable config is not an empty one: there would be nothing to compare the result with.
  const serve = await readServe(deps, binary);
  if (!serve.ok) {
    const denied = classifyServeOutput(serve.output).reason === 'permission';
    return fail(denied ? 'permission' : 'unreadable', {
      command: manualCommand(platform, binary, ['serve', 'status']), detail: denied ? null : firstLine(serve.output),
    });
  }
  const version = status.ok ? (status.value as { Version?: unknown } | null)?.Version : null;
  return { ok: true, binary, dnsName, version, serve: serve.value };
}

async function change(deps: FunnelDeps, binary: string, args: string[]): Promise<Failed | null> {
  const command = manualCommand(deps.platform, binary, args);
  let r: ExecResult;
  try {
    r = await deps.run(binary, args);
  } catch (err) {
    return fail('failed', { command, detail: firstLine((err as Error).message ?? '') });
  }
  if (r.code === 0) return null;
  const output = `${r.stdout}\n${r.stderr}`;
  const verdict = classifyServeOutput(output);
  if (verdict.reason === 'serve_disabled' || /funnel.*not (enabled|available|allowed)/i.test(output)) {
    return fail('funnel_disabled', { enableUrl: verdict.enableUrl });
  }
  return fail(verdict.reason === 'permission' ? 'permission' : 'failed', {
    command, detail: verdict.reason === 'permission' ? null : firstLine(r.stderr) ?? firstLine(r.stdout),
  });
}

export async function openPublicMcp(deps: FunnelDeps): Promise<FunnelResult> {
  const ready = await prepare(deps);
  if (!ready.ok) return ready;
  const { binary, dnsName, serve } = ready;
  if (!marksFunnelRequests(ready.version)) return fail('tailscale_too_old');
  const port = readPort(serve, dnsName, [deps.appPort, deps.daemonPort]);
  if (!port.ok) {
    const publish = manualCommand(deps.platform, binary, closeArgs(`http://127.0.0.1:${deps.appPort}`));
    return fail(port.reason, { command: port.reason === 'interface_not_published' ? publish : null });
  }
  const verdict = await deps.probe(port.target, dnsName);
  if (verdict !== 'filtered') return fail(verdict);
  const opened: FunnelResult = { ok: true, url: `https://${dnsName}${MCP_PATH}` };
  if (parseTailscaleFunnel(serve).includes(hostPort(dnsName))) return opened;

  const failed = await change(deps, binary, openArgs(port.target));
  if (failed) return failed;
  const after = await readServe(deps, binary);
  if (after.ok && onlyFunnelChanged(serve, after.value, dnsName, true)) return opened;
  // Not the result that was asked for, or no way to tell: off the internet again.
  const undone = await change(deps, binary, closeArgs(port.target));
  return fail('failed', { command: undone ? manualCommand(deps.platform, binary, closeArgs(port.target)) : null });
}

export async function closePublicMcp(deps: FunnelDeps): Promise<FunnelResult> {
  const ready = await prepare(deps);
  if (!ready.ok) return ready;
  const { binary, dnsName, serve } = ready;
  if (!parseTailscaleFunnel(serve).includes(hostPort(dnsName))) return { ok: true, url: null };
  // Closing asks for less than opening: whatever the port carries, it only has to be written back as it is.
  const target = rootTarget(asConfig(serve), dnsName);
  if (!target) return fail('port_not_ours');
  const failed = await change(deps, binary, closeArgs(target));
  if (failed) return failed;
  const after = await readServe(deps, binary);
  if (!after.ok || !onlyFunnelChanged(serve, after.value, dnsName, false)) {
    return fail('failed', { command: manualCommand(deps.platform, binary, closeArgs(target)) });
  }
  return { ok: true, url: null };
}

/** What a browser or a scanner would try first: each must be refused to a Funnel request. */
const PROBE_REFUSED_PATHS = ['/', '/login', '/api/health', '/api/ui/capabilities', '/oauth/authorize', '/_next/static/probe.js'] as const;

function askAsFunnel(target: string, dnsName: string, path: string): Promise<{ status: number; body: unknown }> {
  return new Promise((resolve, reject) => {
    const req = http.get(new URL(path, target), {
      headers: { host: dnsName, 'x-forwarded-host': dnsName, 'x-forwarded-proto': 'https', [FUNNEL_HEADER]: '?1' },
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
      agent: false,
    }, (res) => {
      let text = '';
      res.setEncoding('utf8');
      res.on('data', (chunk: string) => {
        text += chunk;
        if (text.length > PROBE_BODY_MAX) res.destroy(new Error('answer too long'));
      });
      res.on('error', reject);
      res.on('end', () => {
        let body: unknown = null;
        try { body = JSON.parse(text) as unknown; } catch { /* a page: not Timon's refusal */ }
        resolve({ status: res.statusCode ?? 0, body });
      });
    });
    req.on('error', reject);
  });
}

/**
 * Asks the server behind the port as Tailscale would for a visitor from the
 * internet. An older web app, or another server on that port, has no filter:
 * this is where it is found out, before anything is public.
 */
export async function probeFilter(target: string, dnsName: string): Promise<ProbeVerdict> {
  try {
    for (const path of PROBE_REFUSED_PATHS) {
      const { status, body } = await askAsFunnel(target, dnsName, path);
      if (status !== 404 || (body as { error?: unknown } | null)?.error !== 'not found') return 'not_filtered';
    }
    const { status, body } = await askAsFunnel(target, dnsName, `${PROTECTED_RESOURCE_METADATA_PATH}${MCP_PATH}`);
    const resource = (body as { resource?: unknown } | null)?.resource;
    return status === 200 && resource === `https://${dnsName}${MCP_PATH}` ? 'filtered' : 'not_answering';
  } catch {
    return 'not_answering';
  }
}

export function hostFunnelDeps(): FunnelDeps {
  const cfg = config();
  return {
    platform: process.platform,
    binary: whichBin('tailscale', cfg.host.binaries).path,
    appPort: cfg.app.listen.port,
    daemonPort: cfg.daemon.listen.port,
    run: (binary, args) => getHost().execAsync(binary, args, tailscaleCliOpts(binary, {
      timeout: args[1] === '--bg' ? CHANGE_TIMEOUT_MS : STATUS_TIMEOUT_MS,
    })),
    probe: probeFilter,
  };
}

let last: Promise<unknown> = Promise.resolve();

/** One change at a time, each on the config the previous one left. */
export function changePublicMcp(open: boolean, deps: () => FunnelDeps = hostFunnelDeps): Promise<FunnelResult> {
  const next = last.then(() => (open ? openPublicMcp(deps()) : closePublicMcp(deps())));
  last = next.catch(() => undefined);
  return next;
}
