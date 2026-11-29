import { readFileSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { shellText } from './shell-i18n.js';

/**
 * The steps of a Windows update started from the app, in the order the person
 * sees them: the elevated watcher's window lists them while the installer runs
 * (`update-installer.ts`), and the waiting page of the Timon that starts next
 * shows the installer's ones as done (`waiting-page.ts`). A silent installer
 * says nothing on screen: a minute of an update looked like a failure.
 *
 * `verify` is the watcher's hash of the downloaded file; `pause` to `place`
 * are written by the installer itself (`installer.nsh`, `timon-extract.nsh`);
 * `service` is the service's task coming back, `launch` the new Timon's window.
 */
export const UPDATE_STEPS = ['verify', 'pause', 'close', 'aside', 'extract', 'place', 'service', 'launch'] as const;
export type UpdateStep = typeof UPDATE_STEPS[number];

/** The words of each step, in the person's language (`desktop.update.steps.*`). */
export function updateStepLabels(locale: string): string[] {
  const t = shellText(locale);
  return UPDATE_STEPS.map((step) => t(`update.steps.${step}`));
}

/** The extraction's percentage in the person's language, with `#` where the number goes. */
export function updatePercentText(locale: string): string {
  return shellText(locale)('update.steps.percent', { percent: '#' });
}

/** What the installer writes, one per line; `done` once its last file is in place. */
export const INSTALLER_PROGRESS_TOKENS = ['pause', 'close', 'aside', 'extract', 'place', 'done'] as const;

/**
 * The installer's progress file, beside the installer in its update folder.
 * The watcher creates it and holds it open; the installer only appends to a
 * file that exists (`installer.nsh`, `timonProgressInit`).
 */
export const INSTALL_PROGRESS_FILE = 'install-progress.txt';

/** One line of the file: a step of the closed list, and the extraction's percentage. */
export const INSTALL_PROGRESS_LINE = /^(pause|close|aside|extract|place|done)(?: (100|[1-9]?[0-9]))?$/;

/** The progress file is only believed this long after its last write: a later launch is not an update. */
export const INSTALL_PROGRESS_FRESH_MS = 10 * 60_000;

/** Only the tail is read: the installer writes a few hundred bytes, anything longer is not its file. */
const TAIL_BYTES = 4096;

export type InstallProgress = { step: typeof INSTALLER_PROGRESS_TOKENS[number]; percent: number | null };

/** The last valid line of the installer's file; anything else in it is ignored. */
export function parseInstallProgress(text: string): InstallProgress | null {
  let found: InstallProgress | null = null;
  for (const raw of text.slice(-TAIL_BYTES).split(/\r?\n/)) {
    const line = INSTALL_PROGRESS_LINE.exec(raw.trim());
    if (!line) continue;
    found = { step: line[1] as InstallProgress['step'], percent: line[2] === undefined ? null : Number(line[2]) };
  }
  return found;
}

/**
 * Whether this Timon was just put in place by the app's own silent update:
 * the installer's file for this version says `done` and was written in the
 * last minutes. Read once, at startup; the file is removed when it can be
 * (the watcher holds it open until this Timon's window shows).
 */
export function takeInstalledUpdate(updatesRoot: string, version: string, now: number): boolean {
  const file = join(updatesRoot, version, INSTALL_PROGRESS_FILE);
  let fresh = false;
  try {
    const stat = statSync(file);
    fresh = stat.isFile() && stat.size <= 64 * 1024 && now - stat.mtimeMs >= -60_000 && now - stat.mtimeMs <= INSTALL_PROGRESS_FRESH_MS
      && parseInstallProgress(readFileSync(file, 'latin1'))?.step === 'done';
  } catch {
    return false;
  }
  forgetInstalledUpdate(updatesRoot, version);
  return fresh;
}

/** Removes the installer's file; still held by the watcher, it stays until the next try. */
export function forgetInstalledUpdate(updatesRoot: string, version: string): void {
  try { rmSync(join(updatesRoot, version, INSTALL_PROGRESS_FILE), { force: true }); } catch { /* held by the watcher */ }
}
