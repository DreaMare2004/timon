/**
 * The administration rule that installs the Timon extension in every profile of a browser ("install everywhere"), per
 * system, and how it is removed again. Nothing is applied here unless `applyPolicy` is called: the builders are pure, so
 * every system's rule is tested on any machine.
 *
 * What Chrome honours (Chrome Enterprise policy `ExtensionInstallForcelist`):
 *  - An extension FROM THE CHROME WEB STORE can be force-installed by anyone who can write the policy.
 *  - An extension FROM ANYWHERE ELSE (an unpacked folder, or a .crx on a self-hosted update URL) can be force-installed only:
 *      Windows  → on a domain-joined PC, Windows Pro, or a browser enrolled in Chrome Browser Cloud Management;
 *      macOS    → when the Mac is managed by an MDM or joined to a domain (a configuration profile the person installs
 *                 by hand does not make a Mac "managed"), so a personal Mac cannot;
 *      Linux    → always (no such restriction), but `/etc/…/policies/managed` needs root.
 *  So Timon writes the rule only for a source it can name (the Web Store item once it exists, or an update URL an
 *  administrator configured) and says plainly what the system will do with it. `forceInstallLimits` returns that sentence.
 *
 * Windows writes under HKCU (no administrator needed); macOS produces a configuration profile the person installs in
 * System Settings (Timon cannot install one silently, by design of the system); Linux writes the file when it may and
 * otherwise hands back the exact `sudo` commands.
 */
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname as dirnameOf, posix } from 'node:path';
import { TIMON_EXTENSION_ID, WEB_STORE_EXTENSION_ID } from '../chrome-extension/extension-id.js';

export const WEB_STORE_UPDATE_URL = 'https://clients2.google.com/service/update2/crx';

export type PolicyBrowser = 'chrome' | 'edge' | 'brave' | 'chromium';
export const POLICY_BROWSERS: readonly PolicyBrowser[] = ['chrome', 'edge', 'brave', 'chromium'];

export type ForceInstallSource =
  | { kind: 'web-store'; id: string; updateUrl: string }
  | { kind: 'self-hosted'; id: string; updateUrl: string };

const ID_RE = /^[a-p]{32}$/;
/** An update address is https, or plain http on the loopback (a test mirror): it ends up in a registry value and a file. */
const UPDATE_URL_RE = /^(?:https:\/\/[\w.-]{1,253}|http:\/\/(?:127\.0\.0\.1|localhost)(?::\d{1,5})?)(?:\/[\w./~=-]{0,300})?$/;

/** The source of the extension to force-install, or `null` when Timon has none to name. */
export function forceInstallSource(env: NodeJS.ProcessEnv = process.env): ForceInstallSource | null {
  if (ID_RE.test(WEB_STORE_EXTENSION_ID)) return { kind: 'web-store', id: WEB_STORE_EXTENSION_ID, updateUrl: WEB_STORE_UPDATE_URL };
  const url = env.TIMON_CHROME_EXTENSION_UPDATE_URL?.trim();
  if (url && UPDATE_URL_RE.test(url)) return { kind: 'self-hosted', id: TIMON_EXTENSION_ID, updateUrl: url };
  return null;
}

/** The value of the policy list: `<extension id>;<update url>`. */
export const forcelistEntry = (source: ForceInstallSource): string => `${source.id};${source.updateUrl}`;

/** What the system does with this source, for the warning shown before the person turns it on. */
export function forceInstallLimits(platform: NodeJS.Platform, source: ForceInstallSource): string {
  if (source.kind === 'web-store') return 'The extension comes from the Chrome Web Store: Chrome installs it in every profile of the browser.';
  if (platform === 'darwin') {
    return 'This extension is not on the Chrome Web Store. On macOS, Chrome installs such an extension by policy only on a Mac managed by an MDM or joined to a domain: on a personal Mac it ignores the rule.';
  }
  if (platform === 'win32') {
    return 'This extension is not on the Chrome Web Store. On Windows, Chrome installs such an extension by policy only on a domain-joined PC, Windows Pro, or a browser enrolled in Chrome Browser Cloud Management: elsewhere it ignores the rule.';
  }
  return 'This extension is not on the Chrome Web Store. On Linux, Chrome installs it from the update address in every profile; writing the rule needs administrator rights.';
}

/** One thing to do. `needsAdmin` steps are never run by the daemon: they are handed to the person. */
export type PolicyStep =
  | { kind: 'exec'; file: string; args: string[] }
  | { kind: 'write'; path: string; content: string; needsAdmin: boolean }
  | { kind: 'delete'; path: string; needsAdmin: boolean }
  /** Hand a file to the system's own installer (macOS: the configuration profile opens in System Settings). */
  | { kind: 'open'; path: string };

export type PolicyPlan = { install: PolicyStep[]; remove: PolicyStep[]; admin: boolean };

const WINDOWS_KEY: Record<PolicyBrowser, string> = {
  chrome: 'Software\\Policies\\Google\\Chrome',
  edge: 'Software\\Policies\\Microsoft\\Edge',
  brave: 'Software\\Policies\\BraveSoftware\\Brave',
  chromium: 'Software\\Policies\\Chromium',
};
const MAC_DOMAIN: Record<PolicyBrowser, string> = {
  chrome: 'com.google.Chrome', edge: 'com.microsoft.Edge', brave: 'com.brave.Browser', chromium: 'org.chromium.Chromium',
};
const LINUX_DIR: Record<PolicyBrowser, string> = {
  chrome: '/etc/opt/chrome/policies/managed',
  edge: '/etc/opt/edge/policies/managed',
  brave: '/etc/brave/policies/managed',
  chromium: '/etc/chromium/policies/managed',
};
export const LINUX_POLICY_FILE = 'timon-extension.json';
export const MAC_PROFILE_IDENTIFIER = 'com.timon.chrome-extension';

const xml = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** A stable UUID from a name: the same profile is replaced, not duplicated, when installed again. */
function uuidOf(name: string): string {
  const h = createHash('sha256').update(name).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`.toUpperCase();
}

/** The macOS configuration profile for these browsers: one payload per browser domain. */
export function macConfigurationProfile(entry: string, browsers: readonly PolicyBrowser[] = POLICY_BROWSERS): string {
  const payloads = browsers.map((b) => `    <dict>
      <key>PayloadType</key><string>${MAC_DOMAIN[b]}</string>
      <key>PayloadIdentifier</key><string>${MAC_PROFILE_IDENTIFIER}.${b}</string>
      <key>PayloadUUID</key><string>${uuidOf(`payload:${b}`)}</string>
      <key>PayloadVersion</key><integer>1</integer>
      <key>PayloadDisplayName</key><string>Timon extension (${b})</string>
      <key>ExtensionInstallForcelist</key>
      <array><string>${xml(entry)}</string></array>
    </dict>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>PayloadContent</key>
  <array>
${payloads}
  </array>
  <key>PayloadDisplayName</key><string>Timon Chrome extension</string>
  <key>PayloadIdentifier</key><string>${MAC_PROFILE_IDENTIFIER}</string>
  <key>PayloadType</key><string>Configuration</string>
  <key>PayloadUUID</key><string>${uuidOf('profile')}</string>
  <key>PayloadVersion</key><integer>1</integer>
  <key>PayloadScope</key><string>User</string>
</dict>
</plist>
`;
}

export type PolicyContext = { platform: NodeJS.Platform; home: string; /** Where a generated file may be written (the Timon home). */ dataDir: string };

/**
 * The steps that install and remove the rule for `entry`, for every browser. Windows: values under HKCU, in the first free
 * slot of the list, removed by their content. The registry list is numbered ("1", "2"…) and other tools may hold
 * some, so the slot is chosen at apply time from what `reg query` shows: the steps carry the placeholder `{slot}`.
 */
export function policyPlan(entry: string, ctx: PolicyContext, browsers: readonly PolicyBrowser[] = POLICY_BROWSERS): PolicyPlan {
  if (ctx.platform === 'win32') {
    const install = browsers.map((b): PolicyStep => ({
      kind: 'exec', file: 'reg.exe', args: ['add', `HKCU\\${WINDOWS_KEY[b]}\\ExtensionInstallForcelist`, '/v', '{slot}', '/t', 'REG_SZ', '/d', entry, '/f'],
    }));
    const remove = browsers.map((b): PolicyStep => ({ kind: 'exec', file: 'reg.exe', args: ['delete', `HKCU\\${WINDOWS_KEY[b]}\\ExtensionInstallForcelist`, '/v', '{slot}', '/f'] }));
    return { install, remove, admin: false };
  }
  if (ctx.platform === 'darwin') {
    const path = posix.join(ctx.dataDir, 'chrome-extension', 'timon-chrome-extension.mobileconfig');
    return {
      install: [{ kind: 'write', path, content: macConfigurationProfile(entry, browsers), needsAdmin: false }, { kind: 'open', path }],
      // A configuration profile is removed where it was installed: System Settings › Privacy & Security › Profiles.
      remove: [{ kind: 'delete', path, needsAdmin: false }],
      admin: false,
    };
  }
  const files = browsers.map((b) => posix.join(LINUX_DIR[b], LINUX_POLICY_FILE));
  return {
    install: browsers.map((b, i): PolicyStep => ({ kind: 'write', path: files[i]!, content: `${JSON.stringify({ ExtensionInstallForcelist: [entry] }, null, 2)}\n`, needsAdmin: true })),
    remove: files.map((path): PolicyStep => ({ kind: 'delete', path, needsAdmin: true })),
    admin: true,
  };
}

/** The first positive integer slot no existing value of the list uses; values named otherwise are left alone. */
export function freeSlot(existingNames: readonly string[]): string {
  const used = new Set(existingNames.map((n) => n.trim()));
  for (let i = 1; i < 1000; i += 1) if (!used.has(String(i))) return String(i);
  throw new Error('the policy list is full');
}

/** The slot holding this entry in the text `reg query` prints, `null` when it is not there. */
export function slotOfEntry(regQueryOutput: string, entry: string): string | null {
  for (const line of regQueryOutput.split(/\r?\n/)) {
    const m = /^\s+(\S+)\s+REG_SZ\s+(.*?)\s*$/.exec(line);
    if (m && m[2] === entry) return m[1]!;
  }
  return null;
}
export function slotsOf(regQueryOutput: string): string[] {
  return regQueryOutput.split(/\r?\n/).flatMap((line) => { const m = /^\s+(\S+)\s+REG_SZ\s/.exec(line); return m ? [m[1]!] : []; });
}

/** The commands a person pastes in a terminal for the steps the daemon may not run (root). */
export function adminCommands(steps: readonly PolicyStep[]): string[] {
  return steps.flatMap((s) => {
    if (s.kind === 'write' && s.needsAdmin) {
      return [`sudo mkdir -p '${posix.dirname(s.path)}' && printf '%s' '${s.content.replace(/'/g, `'\\''`)}' | sudo tee '${s.path}' >/dev/null`];
    }
    if (s.kind === 'delete' && s.needsAdmin) return [`sudo rm -f '${s.path}'`];
    return [];
  });
}

/** Test and tooling seam: the registry and the disk. */
export type PolicyIo = {
  exec(file: string, args: string[]): Promise<{ code: number; stdout: string }>;
  write(path: string, content: string): void;
  remove(path: string): void;
  open(path: string): Promise<void>;
};

export type ApplyResult = { applied: boolean; /** Commands for the person, for what needs administrator rights. */ commands: string[]; /** A file the person must still install by hand. */ manual?: string };

/** Runs the steps the daemon may run. What needs administrator rights is returned as commands, never attempted. */
export async function applyPolicy(plan: PolicyPlan, direction: 'install' | 'remove', entry: string, ctx: PolicyContext, io: PolicyIo): Promise<ApplyResult> {
  const steps = direction === 'install' ? plan.install : plan.remove;
  const commands = adminCommands(steps);
  let manual: string | undefined;
  for (const step of steps) {
    if (step.kind === 'write' && !step.needsAdmin) io.write(step.path, step.content);
    else if (step.kind === 'delete' && !step.needsAdmin) io.remove(step.path);
    else if (step.kind === 'open') { await io.open(step.path); manual = step.path; }
    else if (step.kind === 'exec' && ctx.platform === 'win32') {
      const key = step.args[1]!;
      const listing = await io.exec('reg.exe', ['query', key]).catch(() => ({ code: 1, stdout: '' }));
      if (direction === 'install') {
        if (slotOfEntry(listing.stdout, entry) !== null) continue;
        await io.exec(step.file, step.args.map((a) => (a === '{slot}' ? freeSlot(slotsOf(listing.stdout)) : a)));
      } else {
        const slot = slotOfEntry(listing.stdout, entry);
        if (slot !== null) await io.exec(step.file, step.args.map((a) => (a === '{slot}' ? slot : a)));
      }
    }
  }
  return { applied: commands.length === 0, commands, ...(manual ? { manual } : {}) };
}

/** Where a macOS profile removal is done, for the message. */
export const MAC_REMOVE_HINT = 'System Settings › Privacy & Security › Profiles › “Timon Chrome extension” › remove (−).';

/** The real registry and disk. */
export const systemPolicyIo: PolicyIo = {
  exec: (file, args) => new Promise((resolve) => {
    execFile(file, args, { timeout: 15_000, windowsHide: true }, (error, stdout) => {
      resolve({ code: error ? (typeof (error as { code?: unknown }).code === 'number' ? (error as { code: number }).code : 1) : 0, stdout: String(stdout ?? '') });
    });
  }),
  write: (path, content) => { mkdirSync(dirnameOf(path), { recursive: true }); writeFileSync(path, content, { mode: 0o644 }); },
  remove: (path) => { rmSync(path, { force: true }); },
  open: (path) => new Promise((resolve, reject) => {
    const open = '/usr/bin/open'; // portability: macOS-only step (the configuration profile opens in System Settings)
    execFile(open, [path], { timeout: 15_000 }, (error) => (error ? reject(error) : resolve()));
  }),
};
