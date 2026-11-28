/**
 * "Install everywhere": the person's explicit, off-by-default choice to have the Timon extension installed in every
 * profile of this computer's browsers, by the browsers' own administration rule (`host/chrome-policy.ts` builds and applies
 * it per system). The daemon only records that the choice was made and what it asked the system to do.
 *
 * It is a machine-wide change that outlives Timon, so: only a superadmin may turn it on or off (the route), nothing is
 * written without `confirm`, the system's own limits are told before (`forceInstallLimits`), and turning it off removes
 * exactly the rule Timon wrote. When no source can be named (the extension is not on the Chrome Web Store and no update
 * address is configured) nothing is written: the working alternative is `openPairingPages`, which opens each profile that
 * has no pairing on the pairing page: it pairs the extension where it is installed and shows how to install it where not.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { TIMON_HOME } from '../paths.js';
import {
  applyPolicy, forceInstallLimits, forceInstallSource, forcelistEntry, MAC_REMOVE_HINT, policyPlan, systemPolicyIo,
  type ForceInstallSource, type PolicyIo,
} from '../host/chrome-policy.js';

export class InstallEverywhereError extends Error {
  constructor(readonly code: 'no_source' | 'not_confirmed', message: string) {
    super(message);
  }
}

type Recorded = { at: number; platform: NodeJS.Platform; entry: string; applied: boolean; commands: string[]; manual: string | null };

export type InstallEnv = { platform?: NodeJS.Platform; env?: NodeJS.ProcessEnv; io?: PolicyIo; stateFile?: string; home?: string; dataDir?: string; now?: number };

const defaultStateFile = (): string => join(TIMON_HOME, 'chrome-extension', 'install-everywhere.json');

function readState(file: string): Recorded | null {
  try { return JSON.parse(readFileSync(file, 'utf8')) as Recorded; } catch { return null; }
}

export type InstallEverywhereStatus = {
  enabled: boolean;
  platform: NodeJS.Platform;
  /** `null`: nothing to force-install yet (see the module's note); the alternative is to connect the profiles one by one. */
  source: { kind: ForceInstallSource['kind']; id: string } | null;
  /** What the system does with the rule, to read before turning it on. */
  limits: string | null;
  /** The rule was written; for what the person must still do (a profile to approve, commands to run) see `commands` and `manual`. */
  applied: boolean;
  commands: string[];
  manual: string | null;
  removeHint: string | null;
};

export function installEverywhereStatus(opts: InstallEnv = {}): InstallEverywhereStatus {
  const platform = opts.platform ?? process.platform;
  const source = forceInstallSource(opts.env);
  const state = readState(opts.stateFile ?? defaultStateFile());
  return {
    enabled: state !== null,
    platform,
    source: source ? { kind: source.kind, id: source.id } : null,
    limits: source ? forceInstallLimits(platform, source) : null,
    applied: state?.applied ?? false,
    commands: state?.commands ?? [],
    manual: state?.manual ?? null,
    removeHint: state && platform === 'darwin' ? MAC_REMOVE_HINT : null,
  };
}

function context(opts: InstallEnv) {
  const platform = opts.platform ?? process.platform;
  return { platform, home: opts.home ?? homedir(), dataDir: opts.dataDir ?? TIMON_HOME };
}

/** Writes the rule. `confirm` must be true: the caller shows the warning first. */
export async function enableInstallEverywhere(confirm: boolean, opts: InstallEnv = {}): Promise<InstallEverywhereStatus> {
  if (!confirm) throw new InstallEverywhereError('not_confirmed', 'Installing the extension everywhere changes this computer\'s browser policy: confirm it explicitly.');
  const source = forceInstallSource(opts.env);
  if (!source) {
    throw new InstallEverywhereError('no_source', 'The Timon extension is not on the Chrome Web Store yet and no update address is configured, so there is nothing a browser rule could install. Use "Connect my profiles" instead: it opens each profile on a page that pairs the extension or shows how to install it.');
  }
  const ctx = context(opts);
  const entry = forcelistEntry(source);
  const result = await applyPolicy(policyPlan(entry, ctx), 'install', entry, ctx, opts.io ?? systemPolicyIo);
  const file = opts.stateFile ?? defaultStateFile();
  mkdirSync(dirname(file), { recursive: true });
  const recorded: Recorded = { at: opts.now ?? Date.now(), platform: ctx.platform, entry, applied: result.applied, commands: result.commands, manual: result.manual ?? null };
  writeFileSync(file, JSON.stringify(recorded), { mode: 0o600 });
  return installEverywhereStatus(opts);
}

/** Takes the rule away again: exactly the entry Timon wrote. A file or profile only the person can remove is named. */
export async function disableInstallEverywhere(opts: InstallEnv = {}): Promise<InstallEverywhereStatus> {
  const file = opts.stateFile ?? defaultStateFile();
  const state = readState(file);
  if (state) {
    const ctx = context(opts);
    await applyPolicy(policyPlan(state.entry, ctx), 'remove', state.entry, ctx, opts.io ?? systemPolicyIo);
    // What needs administrator rights is returned for the person, who runs it; the record is gone either way.
    if (existsSync(file)) rmSync(file, { force: true });
    // On Linux the rule stays until the person runs the commands: they are the response of this call's status.
    const removeCommands = policyPlan(state.entry, ctx).remove.flatMap((s) => (s.kind === 'delete' && s.needsAdmin ? [`sudo rm -f '${s.path}'`] : []));
    return { ...installEverywhereStatus(opts), enabled: false, commands: removeCommands, removeHint: ctx.platform === 'darwin' ? MAC_REMOVE_HINT : null };
  }
  return installEverywhereStatus(opts);
}
