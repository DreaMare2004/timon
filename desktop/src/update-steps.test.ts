import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  INSTALL_PROGRESS_FILE, INSTALL_PROGRESS_FRESH_MS, INSTALLER_PROGRESS_TOKENS, UPDATE_STEPS,
  parseInstallProgress, takeInstalledUpdate, updatePercentText, updateStepLabels,
} from './update-steps.js';
import { readShellLanguages, shellLocalesDir } from './shell-i18n.js';

test('the installer\'s file says its last step of the closed list, and nothing else', () => {
  assert.equal(parseInstallProgress(''), null);
  assert.deepEqual(parseInstallProgress('pause\r\nclose\r\naside\r\nextract 0\r\nextract 42\r\n'), { step: 'extract', percent: 42 });
  assert.deepEqual(parseInstallProgress('extract 100\r\nplace\r\ndone\r\n'), { step: 'done', percent: null });
  // Unknown words, other cases, numbers out of range, extra text: ignored.
  assert.deepEqual(parseInstallProgress('close\nlaunch calc\nDone\nextract 101\nextract -1\nplace now\n<script>\n'), { step: 'close', percent: null });
  // A partial last line (the installer writing) does not count; only the tail is read.
  assert.deepEqual(parseInstallProgress('aside\nextr'), { step: 'aside', percent: null });
  assert.deepEqual(parseInstallProgress(`place\n${'x'.repeat(10_000)}`), null);
  assert.deepEqual(INSTALLER_PROGRESS_TOKENS.filter((token) => token !== 'done'), UPDATE_STEPS.slice(1, 6));
});

test('the next Timon knows it was just updated from a fresh, complete file of its own version, once', () => {
  const root = mkdtempSync(join(tmpdir(), 'timon-update-steps-'));
  const now = Date.now();
  assert.equal(takeInstalledUpdate(root, '0.1.13', now), false, 'no file');
  const dir = join(root, '0.1.13');
  mkdirSync(dir);
  const file = join(dir, INSTALL_PROGRESS_FILE);
  writeFileSync(file, 'pause\r\nclose\r\naside\r\nextract 0\r\nextract 100\r\nplace\r\n');
  assert.equal(takeInstalledUpdate(root, '0.1.13', now), false, 'an installer that stopped before its end');
  writeFileSync(file, 'pause\r\nplace\r\ndone\r\n');
  assert.equal(takeInstalledUpdate(root, '0.1.12', now), false, 'another version');
  assert.equal(takeInstalledUpdate(root, '0.1.13', now), true);
  assert.equal(existsSync(file), false, 'said once');
  writeFileSync(file, 'done\r\n');
  const old = (now - INSTALL_PROGRESS_FRESH_MS - 60_000) / 1000;
  utimesSync(file, old, old);
  assert.equal(takeInstalledUpdate(root, '0.1.13', now), false, 'a later launch is not an update');
});

test('every step has its words in English, and the percentage keeps its place for the number', () => {
  assert.deepEqual(updateStepLabels('en'), [
    'Checking the downloaded file', 'Pausing the Timon service', 'Closing Timon', 'Setting the previous version aside',
    'Unpacking the files', 'Moving the files into place', 'Restarting the Timon service', 'Starting Timon',
  ]);
  assert.equal(updatePercentText('en'), '#%');
  // Each language of the shell that translates a step translates them all, with the number's place.
  for (const [tag, language] of readShellLanguages(shellLocalesDir({ packaged: false, resourcesPath: '', desktopRoot: join(import.meta.dirname, '..') }))) {
    const steps = ((language.dictionary.desktop as Record<string, unknown> | undefined)?.update as Record<string, unknown> | undefined)?.steps as Record<string, string> | undefined;
    if (!steps) continue;
    for (const step of UPDATE_STEPS) assert.ok(typeof steps[step] === 'string' && steps[step]!.length > 0, `${tag}: ${step}`);
    assert.match(steps.percent!, /\{percent\}/, tag);
  }
});
