import assert from 'node:assert/strict';
import test from 'node:test';
import { buildJobRun, findCompiler, jobRunBuildOutput, mingwArgs, msvcArgs, parseSetOutput } from '../../native/timon-job-run/build.mjs';

// The Windows job launcher must start on a machine without the Visual C++
// redistributable, and the release build must find MSVC where the Build
// Tools install it (not on PATH). These pin both.

test('MSVC links the C runtime statically, with the exploit mitigations on', () => {
  const args = msvcArgs('C:\\src\\timon-job-run.c', 'C:\\out\\timon-job-run.exe', 'C:\\obj');
  for (const flag of ['/MT', '/WX', '/GS', '/guard:cf', '/DYNAMICBASE', '/NXCOMPAT', '/DUNICODE']) assert.ok(args.includes(flag), flag);
  assert.equal(args.includes('/MD'), false);
  assert.ok(args.indexOf('/link') > args.indexOf('C:\\src\\timon-job-run.c'));
  assert.ok(args.includes('/FeC:\\out\\timon-job-run.exe'));
});

test('MinGW builds a static, unicode entry point', () => {
  const args = mingwArgs('a.c', 'b.exe');
  for (const flag of ['-municode', '-static', '-Werror']) assert.ok(args.includes(flag), flag);
});

test('the compiler search: override, cl on PATH, Visual Studio through vswhere, then MinGW', () => {
  const only = (...found) => (file, _args, env) => found.includes(env ? `${file}+vcvars` : file);
  const vcvars = () => ({ Path: 'C:\\VS\\bin' });
  assert.deepEqual(findCompiler('x64', { env: { TIMON_JOB_RUN_CC: 'x86_64-w64-mingw32-gcc' }, probe: only('x86_64-w64-mingw32-gcc'), vcvars }), { kind: 'mingw', file: 'x86_64-w64-mingw32-gcc' });
  assert.equal(findCompiler('x64', { env: { TIMON_JOB_RUN_CC: 'missing' }, probe: only('cl'), vcvars }), null, 'a named compiler that is missing is not replaced');
  assert.deepEqual(findCompiler('x64', { env: {}, probe: only('cl', 'gcc'), vcvars }), { kind: 'msvc', file: 'cl' });
  assert.deepEqual(findCompiler('x64', { env: {}, probe: only('cl+vcvars', 'gcc'), vcvars }), { kind: 'msvc', file: 'cl', env: { Path: 'C:\\VS\\bin' } });
  assert.deepEqual(findCompiler('x64', { env: {}, probe: only('clang'), vcvars: () => null }), { kind: 'mingw', file: 'clang' });
  assert.equal(findCompiler('x64', { env: {}, probe: only(), vcvars: () => null }), null);
});

test('the environment of vcvarsall is read back from `set`', () => {
  assert.deepEqual(parseSetOutput('Path=C:\\a;C:\\b\r\nINCLUDE=C:\\inc\r\nweird line\r\n=C:=C:\\\r\n'), { Path: 'C:\\a;C:\\b', INCLUDE: 'C:\\inc' });
  assert.equal(parseSetOutput(''), null);
});

test('no compiler builds nothing, an unknown architecture is refused', () => {
  assert.equal(buildJobRun('x64', jobRunBuildOutput('x64'), { find: () => null, log: () => {} }), null);
  assert.throws(() => buildJobRun('ia32', 'x.exe', { find: () => null }), /Unsupported architecture/);
});
