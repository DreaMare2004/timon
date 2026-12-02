/**
 * Issue #108: where a Windows install stages its task definition, and how a
 * failed install says which side refused it (the file, or Task Scheduler).
 *
 * Nothing here touches a real task: `exec` is a recorder, the elevated
 * transcript is injected, and the temporary folder is one of the test's own.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ExecResult } from './types.js';
import {
  TASK_STAGING_PREFIX,
  WINDOWS_TASK,
  elevatedBatchFinished,
  elevatedScriptPath,
  installFailureLine,
  installService,
  readInstallFailure,
  statusService,
  uninstallService,
  windowsServiceFiles,
  type ServiceOpts,
} from './service-install.js';

const OK: ExecResult = { code: 0, stdout: '', stderr: '' };

function transcript(codes: Record<string, number>, said = ''): string {
  return said + Object.entries(codes).map(([label, code]) => `TIMON-STEP ${label}=${code}\r\n`).join('');
}

/** A completed install: every step of an off-session batch answered. */
const SUCCESS = transcript({ create: 0, logon: 0, stop: 0, run: 0, verify: 0 });

/**
 * Points the temporary folder at a directory of the test's own for `body`:
 * `os.tmpdir()` reads `TEMP`/`TMP` on Windows and `TMPDIR` elsewhere.
 */
function withTemporaryFolder(body: (dir: string) => void): void {
  const dir = mkdtempSync(join(tmpdir(), 'timon-staging-tmp-'));
  const saved = { TEMP: process.env.TEMP, TMP: process.env.TMP, TMPDIR: process.env.TMPDIR };
  process.env.TEMP = dir;
  process.env.TMP = dir;
  process.env.TMPDIR = dir;
  try {
    assert.equal(tmpdir(), dir, 'the temporary folder follows the environment');
    body(dir);
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    rmSync(dir, { recursive: true, force: true });
  }
}

function fixture(exec: (name: string, args: string[]) => ExecResult = () => OK): ServiceOpts {
  const homeDir = mkdtempSync(join(tmpdir(), 'timon-staging-test-'));
  const installDir = join(homeDir, 'timon', 'orchestrator');
  mkdirSync(installDir, { recursive: true });
  return {
    platform: 'win32',
    homeDir,
    timonHome: join(homeDir, '.timon'),
    installDir,
    userName: 'tester',
    uid: 1000,
    heapMb: 4096,
    port: 3000,
    nodePath: 'C:\\Program Files\\Timon\\resources\\node\\node.exe',
    sessionMode: 'always',
    exec,
  };
}

/** The `/XML` file the elevated batch hands to `schtasks /Create`. */
function createdFrom(batch: string): string {
  const match = /schtasks \/Create \/TN \S+ \/XML (".*?"|\S+)/.exec(batch);
  assert.ok(match, batch);
  return match[1]!.replace(/^"|"$/g, '');
}

const isElevation = (args: string[]): boolean => args.some((arg) => arg.includes('RunAs'));

test('#108: each install stages its definition in a fresh directory, never the fixed TimonOrchestrator.xml, and removes it', () => {
  withTemporaryFolder((temp) => {
    const seen: { file: string; present: boolean }[] = [];
    const exec = (_name: string, args: string[]): ExecResult => {
      if (isElevation(args)) {
        const file = createdFrom(readFileSync(elevatedScriptPath(), 'utf8'));
        seen.push({ file, present: existsSync(file) });
      }
      return OK;
    };
    const opts = fixture(exec);
    for (let run = 0; run < 2; run++) {
      const res = installService({ ...opts, readFile: () => SUCCESS });
      assert.equal(res.ok, true, res.lines.join('\n'));
    }
    assert.equal(seen.length, 2);
    for (const { file, present } of seen) {
      assert.equal(present, true, 'the definition is in place when schtasks reads it');
      assert.ok(file.startsWith(join(temp, TASK_STAGING_PREFIX)), file);
      assert.ok(!file.endsWith(`${WINDOWS_TASK}.xml`), file);
    }
    assert.notEqual(seen[0]!.file, seen[1]!.file, 'two runs never share a path');
    const left = readdirSync(temp);
    assert.deepEqual(left.filter((name) => name.startsWith(TASK_STAGING_PREFIX)), [], 'the staging directory is removed');
    assert.ok(!left.includes(`${WINDOWS_TASK}.xml`), 'no fixed-name definition in the temporary folder');
  });
});

test('#108: a batch cut before its end leaves its staged definitions where it may still read them', () => {
  withTemporaryFolder((temp) => {
    const opts = fixture();
    const res = installService({ ...opts, readFile: () => transcript({ create: 0, logon: 0, stop: 0, run: 0 }) });
    assert.equal(res.ok, false);
    const staged = readdirSync(temp).filter((name) => name.startsWith(TASK_STAGING_PREFIX));
    assert.equal(staged.length, 1);
    assert.deepEqual(readdirSync(join(temp, staged[0]!)).sort(), ['session-task.xml', 'task.xml']);
  });
});

test('#108: the batch is over at its last step or at a guarded failure, not before', () => {
  const steps = [
    { label: 'create', args: [], stopOnFailure: true },
    { label: 'stop', args: [] },
    { label: 'verify', args: [] },
  ];
  assert.equal(elevatedBatchFinished(steps, new Map([['create', 0], ['stop', 1], ['verify', 0]])), true);
  assert.equal(elevatedBatchFinished(steps, new Map([['create', 1]])), true);
  assert.equal(elevatedBatchFinished(steps, new Map([['create', 0], ['stop', 0]])), false);
  assert.equal(elevatedBatchFinished(steps, new Map()), false);
});

test('#108: a definition that cannot be written is a blocked file: nothing elevated, the reason says to check security software', () => {
  const calls: string[][] = [];
  const opts = fixture((name, args) => { calls.push([name, ...args]); return OK; });
  // A file where the staging directory should be: the write fails as a
  // quarantined or locked path does.
  const blocked = join(opts.homeDir, 'blocked');
  writeFileSync(blocked, 'not a directory');
  const res = installService({ ...opts, stagingDir: blocked, readFile: () => SUCCESS });
  assert.equal(res.ok, false);
  assert.equal(res.failure, 'task-file');
  assert.equal(res.written, false);
  assert.match(res.reason!, /could not write or read back the definition/);
  assert.match(res.reason!, /quarantine/);
  assert.equal(res.lines.at(-1), res.reason, 'the last line is the refusal the setup screen shows');
  assert.ok(!calls.some(([, ...args]) => isElevation(args)), 'no elevation for a definition that is not there');
  const recorded = readInstallFailure(opts.timonHome);
  assert.equal(recorded?.failure, 'task-file');
});

test('#108: a definition removed before schtasks read it is a blocked file, whatever schtasks answered', () => {
  const opts = fixture((_name, args) => {
    // What a quarantine does between the write and the registration.
    if (isElevation(args)) rmSync(createdFrom(readFileSync(elevatedScriptPath(), 'utf8')), { force: true });
    return OK;
  });
  const stagingDir = mkdtempSync(join(opts.homeDir, 'staging-'));
  const res = installService({
    ...opts,
    stagingDir,
    readFile: () => transcript({ create: 1 }, 'ERROR: The system cannot find the file specified.\r\n'),
  });
  assert.equal(res.ok, false);
  assert.equal(res.failure, 'task-file');
  assert.match(res.reason!, /schtasks: ERROR: The system cannot find the file specified\./);
  assert.doesNotMatch(res.reason!, /TIMON-STEP/);
});

test('#108: an intact definition that Task Scheduler refuses is a rights or policy refusal, and status says so', () => {
  const opts = fixture((name, args) => (name === 'schtasks' && args[0] === '/Query' ? { code: 1, stdout: '', stderr: '' } : OK));
  const stagingDir = mkdtempSync(join(opts.homeDir, 'staging-'));
  const res = installService({ ...opts, stagingDir, readFile: () => transcript({ create: 1 }, 'ERROR: Access is denied.\r\n') });
  assert.equal(res.ok, false);
  assert.equal(res.failure, 'task-scheduler');
  assert.equal(res.written, false);
  assert.match(res.reason!, /Task Scheduler refused to register/);
  assert.match(res.reason!, /\(ERROR: Access is denied\.\)/);
  assert.match(res.reason!, /rights or policy/);
  assert.equal(res.lines.at(-1), res.reason);

  // `timon service status` (and the diagnostic report, which prints it) tells
  // the two cases apart after the fact.
  const status = statusService(opts);
  assert.equal(status.installed, false);
  const line = status.lines.find((l) => l.startsWith('last install:'));
  assert.ok(line, status.lines.join('\n'));
  assert.match(line, /Task Scheduler refused the registration \(rights or policy\): ERROR: Access is denied\./);
});

test('#108: the recorded failure goes with an install that creates the task, and with an uninstall', () => {
  const opts = fixture();
  const stagingDir = mkdtempSync(join(opts.homeDir, 'staging-'));
  installService({ ...opts, stagingDir, readFile: () => transcript({ create: 1 }, 'ERROR: Access is denied.\r\n') });
  assert.equal(readInstallFailure(opts.timonHome)?.failure, 'task-scheduler');
  assert.equal(installService({ ...opts, stagingDir, readFile: () => SUCCESS }).ok, true);
  assert.equal(readInstallFailure(opts.timonHome), null);

  installService({ ...opts, stagingDir, readFile: () => transcript({ create: 1 }) });
  assert.ok(existsSync(windowsServiceFiles(opts.timonHome, join).installFailure));
  uninstallService({ ...opts, readFile: () => transcript({ end: 0, delete: 0, stop: 0, sweep: 0 }) });
  assert.equal(readInstallFailure(opts.timonHome), null);
});

test('#108: a dry run stages nothing and records nothing', () => {
  withTemporaryFolder((temp) => {
    const opts = fixture();
    const res = installService({ ...opts, dryRun: true });
    assert.equal(res.ok, true, res.lines.join('\n'));
    assert.deepEqual(readdirSync(temp).filter((name) => name.startsWith(TASK_STAGING_PREFIX)), []);
    assert.equal(readInstallFailure(opts.timonHome), null);
  });
});

test('#108: the status line names the side that refused', () => {
  assert.match(installFailureLine({ at: '2026-12-01T10:00:00.000Z', failure: 'task-file', detail: 'EPERM' }),
    /^last install: failed 2026-12-01T10:00:00\.000Z - the task definition file could not be written or read \(security software\?\): EPERM$/);
  assert.match(installFailureLine({ at: 'x', failure: 'task-scheduler', detail: 'Access is denied.' }), /Task Scheduler refused/);
});
