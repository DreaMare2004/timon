import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { shellText } from './shell-i18n.js';

/**
 * Whether the Chromium files beside the executable are the ones this package
 * was built with.
 *
 * A Windows update can leave a mixed installation: a new `Timon.exe` beside a
 * `resources.pak` of the previous Electron, or none at all (29/11/2026, after
 * the 0.1.12 update moved Electron from 33 to 45). Chromium reads its built-in
 * stylesheet from that file, and without the right one every page shows the
 * text of its `<title>` and `<style>`: the startup page read
 * "Timon :root{color-scheme:light}…". Electron starts all the same and logs
 * nothing a person sees, so the shell checks these files itself before it
 * opens a window, and says the installation is incomplete instead.
 *
 * The package writes `resources/electron-runtime.json` at `afterPack`: the
 * Electron version and the size of each file below. Sizes, not hashes: a
 * dozen `stat` calls cost nothing at every start, and two Electron versions,
 * or a file cut short by an interrupted copy, never share every size.
 */
export const RUNTIME_MANIFEST = 'electron-runtime.json';

/**
 * Chromium's data files, read from the executable's folder on Windows and
 * Linux. Never the executable or a DLL: signing and fuse flipping rewrite
 * those after `afterPack`, so their size at that moment is not the shipped one.
 */
export const RUNTIME_FILES = [
  'resources.pak',
  'chrome_100_percent.pak',
  'chrome_200_percent.pak',
  'icudtl.dat',
  'v8_context_snapshot.bin',
  'snapshot_blob.bin',
] as const;

/** Where the documentation explains how to install Timon again over a broken installation. */
export const REINSTALL_URL = 'https://docs.timon-ai.com/installation/troubleshooting#timon-says-its-installation-is-incomplete';

export type RuntimeManifest = { electron: string; files: Record<string, number> };

export type RuntimeProblem =
  | { kind: 'manifest'; detail: string }
  | { kind: 'electron'; expected: string; actual: string }
  | { kind: 'missing'; file: string }
  | { kind: 'size'; file: string; expected: number; actual: number };

/**
 * The folder that holds Chromium's files. macOS keeps them inside its
 * framework, signed with the bundle, where a partial copy fails the signature
 * check first: only the Electron version is compared there.
 */
export function runtimeDir(platform: NodeJS.Platform, execPath: string): string | null {
  return platform === 'win32' || platform === 'linux' ? dirname(execPath) : null;
}

/** Build side: the manifest of a packed application whose Chromium files sit in `dir` (null on macOS). */
export function runtimeManifest(electron: string, dir: string | null, size: (path: string) => number | null = fileSize): RuntimeManifest {
  if (!/^\d+\.\d+\.\d+/.test(electron)) throw new Error(`Unexpected Electron version "${electron}"`);
  const files: Record<string, number> = {};
  if (dir !== null) {
    for (const name of RUNTIME_FILES) {
      const bytes = size(join(dir, name));
      if (bytes !== null) files[name] = bytes;
    }
    // The file whose absence this check exists for: a package without it is broken already.
    if (files['resources.pak'] === undefined) throw new Error(`${join(dir, 'resources.pak')} is missing from the packed application`);
  }
  return { electron, files };
}

/** Writes the manifest into the package's `resources` folder; returns it. */
export function writeRuntimeManifest(resources: string, electron: string, dir: string | null): RuntimeManifest {
  const manifest = runtimeManifest(electron, dir);
  writeFileSync(join(resources, RUNTIME_MANIFEST), `${JSON.stringify(manifest, null, 2)}\n`);
  return manifest;
}

function fileSize(path: string): number | null {
  try {
    const stats = statSync(path);
    return stats.isFile() ? stats.size : null;
  } catch {
    return null;
  }
}

function parseManifest(text: string): RuntimeManifest | null {
  let value: unknown;
  try { value = JSON.parse(text); } catch { return null; }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const { electron, files } = value as { electron?: unknown; files?: unknown };
  if (typeof electron !== 'string' || !files || typeof files !== 'object' || Array.isArray(files)) return null;
  const sizes: Record<string, number> = {};
  for (const [name, bytes] of Object.entries(files)) {
    // Only the names this module writes: a manifest never points the shell elsewhere.
    if (!(RUNTIME_FILES as readonly string[]).includes(name) || typeof bytes !== 'number' || !Number.isSafeInteger(bytes) || bytes < 0) return null;
    sizes[name] = bytes;
  }
  return { electron, files: sizes };
}

export type RuntimeCheckInput = {
  /** `process.resourcesPath`. */
  resources: string;
  /** `runtimeDir(process.platform, process.execPath)`. */
  dir: string | null;
  /** `process.versions.electron`. */
  electron: string;
  read?: (path: string) => string;
  size?: (path: string) => number | null;
};

/**
 * Launch side: null when the installation is whole, else the first thing
 * that differs. A package always carries its manifest since the version that
 * wrote it, so a missing one is a problem too: the folder holds another
 * version's `resources`.
 */
export function checkRuntime(input: RuntimeCheckInput): RuntimeProblem | null {
  const read = input.read ?? ((path: string) => readFileSync(path, 'utf8'));
  const size = input.size ?? fileSize;
  const path = join(input.resources, RUNTIME_MANIFEST);
  let text: string;
  try { text = read(path); } catch (error) {
    return { kind: 'manifest', detail: `${path} could not be read (${(error as NodeJS.ErrnoException).code ?? (error as Error).message})` };
  }
  const manifest = parseManifest(text);
  if (!manifest) return { kind: 'manifest', detail: `${path} is not a manifest of this application` };
  if (manifest.electron !== input.electron) return { kind: 'electron', expected: manifest.electron, actual: input.electron };
  if (input.dir === null) return null;
  for (const [name, expected] of Object.entries(manifest.files)) {
    const actual = size(join(input.dir, name));
    if (actual === null) return { kind: 'missing', file: name };
    if (actual !== expected) return { kind: 'size', file: name, expected, actual };
  }
  return null;
}

/** One line for the shell's log and the dialog's detail, in English like every log. */
export function describeRuntimeProblem(problem: RuntimeProblem): string {
  switch (problem.kind) {
    case 'manifest': return problem.detail;
    case 'electron': return `the application was built with Electron ${problem.expected}, but Electron ${problem.actual} is running`;
    case 'missing': return `${problem.file} is missing`;
    case 'size': return `${problem.file} is ${problem.actual} bytes instead of ${problem.expected}`;
  }
}

/**
 * The words of the dialog. They are read from the shipped languages, which a
 * mixed installation may hold in an older version without these keys: each
 * falls back to English rather than to its key.
 */
const ENGLISH = {
  'install.incomplete.message': 'Timon’s installation is incomplete',
  'install.incomplete.detail': 'Some of Timon’s files are missing or belong to another version, usually after an update that did not finish. Timon would open with broken pages. Download Timon and run its installer again: your data are kept.',
  'install.incomplete.download': 'Download Timon',
  'install.incomplete.quit': 'Quit',
} as const;

export type IncompleteInstallDialog = { message: string; detail: string; buttons: [string, string]; defaultId: 0; cancelId: 1 };

export function incompleteInstallDialog(locale: string, problem: RuntimeProblem): IncompleteInstallDialog {
  const t = shellText(locale);
  const say = (key: keyof typeof ENGLISH): string => {
    const text = t(key);
    return text === key ? ENGLISH[key] : text;
  };
  return {
    message: say('install.incomplete.message'),
    detail: `${say('install.incomplete.detail')}\n\n${describeRuntimeProblem(problem)}`,
    buttons: [say('install.incomplete.download'), say('install.incomplete.quit')],
    defaultId: 0,
    cancelId: 1,
  };
}
