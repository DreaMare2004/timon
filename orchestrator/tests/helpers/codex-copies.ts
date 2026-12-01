/**
 * A machine with two copies of the Codex CLI, as issue #263 found it on Windows: a global npm
 * install (`<APPDATA>\npm\codex.cmd`, its package and the native build npm ships) and the vendor's
 * standalone build (`<LOCALAPPDATA>\Programs\OpenAI\Codex\bin\codex.exe`). Real files under a
 * temporary folder, no program in them: nothing here is ever run.
 */
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** What npm writes for a package's `bin` on Windows: the shim the daemon reads its launcher from. */
const NPM_CMD_SHIM = [
  '@ECHO off', 'GOTO start', ':find_dp0', 'SET dp0=%~dp0', 'EXIT /b', ':start', 'SETLOCAL', 'CALL :find_dp0',
  'IF EXIST "%dp0%\\node.exe" (', '  SET "_prog=%dp0%\\node.exe"', ') ELSE (', '  SET "_prog=node"',
  '  SET PATHEXT=%PATHEXT:;.JS;=;%', ')',
  'endLocal & goto #_undefined_# 2>NUL || title %COMSPEC% & "%_prog%"  "%dp0%\\node_modules\\@openai\\codex\\bin\\codex.js" %*',
].join('\r\n');

export type CodexCopies = {
  root: string;
  /** The global npm prefix (`%APPDATA%\npm`). */
  npmPrefix: string;
  /** `<prefix>\codex.cmd`. */
  shim: string;
  /** The native build inside the npm package: what the daemon resolves the shim to. */
  npmNative: string;
  /** The vendor's standalone build. */
  standalone: string;
  options: { platform: 'win32'; arch: string; path: string; homeDir: string; env: NodeJS.ProcessEnv; timonHome: string };
};

export function codexCopies(t: { after(fn: () => void): void }, { npmFirst = true } = {}): CodexCopies {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'timon-codex-copies-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const npmPrefix = join(root, 'Roaming', 'npm');
  const pkg = join(npmPrefix, 'node_modules', '@openai', 'codex');
  mkdirSync(join(pkg, 'bin'), { recursive: true });
  writeFileSync(join(pkg, 'package.json'), JSON.stringify({ name: '@openai/codex' }));
  writeFileSync(join(pkg, 'bin', 'codex.js'), '#!/usr/bin/env node\n');
  const shim = join(npmPrefix, 'codex.cmd');
  writeFileSync(shim, NPM_CMD_SHIM);
  const npmNative = join(pkg, 'node_modules', '@openai', 'codex-win32-x64', 'vendor', 'x86_64-pc-windows-msvc', 'bin', 'codex.exe');
  mkdirSync(join(npmNative, '..'), { recursive: true });
  writeFileSync(npmNative, 'MZ native build');
  const standaloneDir = join(root, 'Local', 'Programs', 'OpenAI', 'Codex', 'bin');
  mkdirSync(standaloneDir, { recursive: true });
  const standalone = join(standaloneDir, 'codex.exe');
  writeFileSync(standalone, 'MZ standalone build');
  const dirs = npmFirst ? [npmPrefix, standaloneDir] : [standaloneDir, npmPrefix];
  return {
    root, npmPrefix, shim, npmNative, standalone,
    options: {
      platform: 'win32', arch: 'x64', path: dirs.join(';'), homeDir: root,
      env: { APPDATA: join(root, 'Roaming'), LOCALAPPDATA: join(root, 'Local') }, timonHome: join(root, 'timon'),
    },
  };
}
