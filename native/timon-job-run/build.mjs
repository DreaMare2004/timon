#!/usr/bin/env node
// Builds timon-job-run.exe, the Windows launcher that runs one program inside
// a kill-on-close Job Object (timon-job-run.c, docs/KILL-TREE.md).
//
//   node native/timon-job-run/build.mjs [--out FILE] [--optional]
//
// Output: native/timon-job-run/build/win32-<arch>/timon-job-run.exe, where the
// daemon of a source checkout looks for it (orchestrator/src/host/job-run.ts),
// or FILE with --out. Windows only, for the architecture of this machine: the
// desktop package builds it while it prepares the daemon release, on the
// Windows build machine (packages are never cross-built).
//
// Compiler, first found: $TIMON_JOB_RUN_CC (a MinGW-style gcc or clang), `cl`
// already on PATH (a developer prompt), the MSVC of the newest Visual Studio
// that vswhere reports (environment from its vcvarsall.bat), then a MinGW gcc
// or clang on PATH. The C runtime is linked statically (/MT, -static): the
// launcher must start on a machine without the Visual C++ redistributable.
// --optional reports a missing compiler and exits 0.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { arch as hostArch, platform, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const JOB_RUN_SOURCE_DIR = dirname(fileURLToPath(import.meta.url));
export const JOB_RUN_ARCHES = ['x64', 'arm64'];

/** Where a source checkout keeps the binary of one architecture. */
export function jobRunBuildOutput(arch, dir = JOB_RUN_SOURCE_DIR) {
  return join(dir, 'build', `win32-${arch}`, 'timon-job-run.exe');
}

/** MSVC: warnings are errors, static C runtime, ASLR, DEP and Control Flow Guard. */
export function msvcArgs(source, out, objDir) {
  return [
    '/nologo', '/W4', '/WX', '/O2', '/GS', '/guard:cf', '/MT', '/DUNICODE', '/D_UNICODE',
    `/Fo${objDir}\\`, source, `/Fe${out}`,
    '/link', '/DYNAMICBASE', '/NXCOMPAT', '/guard:cf', '/SUBSYSTEM:CONSOLE', 'kernel32.lib',
  ];
}

/** MinGW gcc or clang. */
export function mingwArgs(source, out) {
  return [
    '-std=c11', '-O2', '-Wall', '-Wextra', '-Wpedantic', '-Werror', '-municode',
    '-DUNICODE', '-D_UNICODE', '-static', '-s', '-o', out, source,
  ];
}

/** vcvarsall's argument for a build on `arch` for `arch`. */
const VCVARS_ARCH = { x64: 'x64', arm64: 'arm64' };

function runs(file, args, env) {
  try {
    execFileSync(file, args, { stdio: 'ignore', ...(env ? { env } : {}) });
    return true;
  } catch (error) {
    // `cl` with no argument prints its banner and exits non-zero: it exists.
    return error?.code !== 'ENOENT' && typeof error?.status === 'number';
  }
}

/** The environment a vcvarsall.bat sets, read back with `set`; null when there is none. */
export function parseSetOutput(stdout) {
  const env = {};
  for (const line of stdout.split(/\r?\n/)) {
    const at = line.indexOf('=');
    if (at > 0) env[line.slice(0, at)] = line.slice(at + 1);
  }
  return Object.keys(env).length > 0 ? env : null;
}

function vcvarsEnvironment(arch, env = process.env) {
  const programFiles = env['ProgramFiles(x86)'] ?? env.ProgramFiles;
  if (!programFiles) return null;
  const vswhere = join(programFiles, 'Microsoft Visual Studio', 'Installer', 'vswhere.exe');
  if (!existsSync(vswhere)) return null;
  let vcvars = '';
  try {
    vcvars = execFileSync(vswhere, [
      '-latest', '-products', '*', '-requires', 'Microsoft.VisualStudio.Component.VC.Tools.x86.x64',
      '-find', 'VC\\Auxiliary\\Build\\vcvarsall.bat',
    ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split(/\r?\n/).find((line) => line.trim() !== '')?.trim() ?? '';
  } catch {
    return null;
  }
  if (!vcvars || !existsSync(vcvars)) return null;
  // cmd.exe /s keeps the inner quotes: the path holds spaces and parentheses.
  const comspec = env.ComSpec ?? env.comspec ?? 'cmd.exe';
  const line = `"call "${vcvars}" ${VCVARS_ARCH[arch]} >nul && set"`;
  try {
    return parseSetOutput(execFileSync(comspec, ['/d', '/s', '/c', line], {
      encoding: 'utf8', windowsVerbatimArguments: true, stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 16 * 1024 * 1024,
    }));
  } catch {
    return null;
  }
}

/**
 * The compiler to use for `arch`, first found, or null. `kind` says which
 * flags it takes; `env` is the environment it needs (MSVC's from vcvarsall).
 */
export function findCompiler(arch, { env = process.env, probe = runs, vcvars = vcvarsEnvironment } = {}) {
  if (env.TIMON_JOB_RUN_CC) return probe(env.TIMON_JOB_RUN_CC, ['--version']) ? { kind: 'mingw', file: env.TIMON_JOB_RUN_CC } : null;
  if (probe('cl', [])) return { kind: 'msvc', file: 'cl' };
  const msvc = vcvars(arch, env);
  if (msvc && probe('cl', [], msvc)) return { kind: 'msvc', file: 'cl', env: msvc };
  for (const file of ['gcc', 'clang']) if (probe(file, ['--version'])) return { kind: 'mingw', file };
  return null;
}

/** Compiles the launcher for this machine; returns the compiler used, or null when none is found. */
export function buildJobRun(arch, out = jobRunBuildOutput(arch), { log = console.log, find = findCompiler } = {}) {
  if (!JOB_RUN_ARCHES.includes(arch)) throw new Error(`Unsupported architecture: ${arch} (expected ${JOB_RUN_ARCHES.join(' or ')})`);
  const compiler = find(arch);
  if (!compiler) return null;
  const source = join(JOB_RUN_SOURCE_DIR, 'timon-job-run.c');
  mkdirSync(dirname(out), { recursive: true });
  const scratch = mkdtempSync(join(tmpdir(), 'timon-job-run-'));
  try {
    const args = compiler.kind === 'msvc' ? msvcArgs(source, out, scratch) : mingwArgs(source, out);
    execFileSync(compiler.file, args, { stdio: 'inherit', ...(compiler.env ? { env: compiler.env } : {}) });
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
  const version = execFileSync(out, ['--version'], { encoding: 'utf8' }).trim();
  if (!version.startsWith('timon-job-run ')) throw new Error(`${out} is not the job launcher (answered ${JSON.stringify(version)})`);
  log(`[timon-job-run] win32-${arch}: ${out} (${compiler.kind === 'msvc' ? 'MSVC' : compiler.file}, ${statSync(out).size} bytes)`);
  return compiler.file;
}

function parseArgs(argv) {
  const opts = { out: null, optional: false };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (flag === '--optional') opts.optional = true;
    else if (flag === '--out' && argv[i + 1]) opts.out = resolve(argv[++i]);
    else throw new Error(`Unknown argument: ${flag}`);
  }
  return opts;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (platform() !== 'win32') {
    if (opts.optional) { console.log('[timon-job-run] not built: Windows only'); return; }
    throw new Error('timon-job-run is a Windows launcher: build it on Windows');
  }
  const arch = hostArch();
  if (buildJobRun(arch, opts.out ?? jobRunBuildOutput(arch))) return;
  const message = `[timon-job-run] no C compiler for win32-${arch} (tried $TIMON_JOB_RUN_CC, cl, Visual Studio through vswhere, gcc, clang)`;
  if (opts.optional) console.warn(`${message}: skipped`);
  else throw new Error(`${message}. Install the Visual Studio Build Tools with the C++ workload.`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
