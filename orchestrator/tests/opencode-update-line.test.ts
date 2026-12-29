/**
 * The OpenCode card's Install / Update line on macOS and Linux, RUN rather than read, with stand-ins
 * for `curl` (it serves a script that does what the vendor's does to its folder), `npm` and the CLI.
 * It lives outside `src/`: it checks a provider's manifest against the daemon, it is not daemon code.
 *
 * What it holds: a global npm copy is updated by the npm beside it, nothing is written over a copy
 * at the tested release or newer, a file of the person's in `~/.opencode/bin` survives, and the line
 * pasted into a terminal (no `TIMON_RESOLVED_BIN`) reaches the copy on PATH and leaves the shell open.
 */
import '../src/test-home.js';
import './helpers/paid-license.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';

const { installBackendPlanFor, installPlanFor } = await import('../src/host/machine.js');

const posix = process.platform === 'darwin' || process.platform === 'linux';
// portability: macOS and Linux system folders of a posix-only test
const realCopy = posix ? ['/usr/bin/opencode', '/bin/opencode'].find((file) => existsSync(file)) : undefined;
const skip = !posix ? 'macOS and Linux only' : realCopy ? `a real opencode is installed at ${realCopy}` : false;

// portability: the shells the line is pasted into or run by (`/bin/sh -c`), posix-only test
const SHELL_CANDIDATES = ['/bin/sh', '/bin/bash', '/bin/zsh', '/usr/bin/zsh'];
const shells = posix
  ? [...new Map(SHELL_CANDIDATES.filter((sh) => existsSync(sh)).map((sh) => [realpathSync(sh), sh])).values()]
  : [];

function stub(file: string, body: string): string {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `#!/bin/sh\n${body}\n`);
  chmodSync(file, 0o755);
  return file;
}

const cli = (file: string, version: string): string => stub(file, `echo '${version}'`);

/** What the vendor's script does to its folder: the binary replaced, `opencode2` deleted then written again. */
const VENDOR_SCRIPT = `
echo "script $*" >> "$LOG"
bin="$HOME/.opencode/bin"; mkdir -p "$bin"
printf '#!/bin/sh\\necho %s\\n' "$2" > "$bin/opencode"; chmod 755 "$bin/opencode"
rm -f "$bin/opencode2" "$bin/opencode2.exe" "$bin/opencode2.cmd"
echo launcher > "$bin/opencode2"
`;

/** An npm that logs which one ran, and installs the version asked for into its prefix. */
const npmBody = (who: string): string =>
  `echo "${who} $*" >> "$LOG"\nprintf '#!/bin/sh\\necho %s\\n' "\${5#opencode-ai@}" > "$4/bin/opencode"`;

function sandbox() {
  // A space in every path: a person's folders have some.
  const root = mkdtempSync(join(tmpdir(), 'timon opencode-line-'));
  const home = join(root, 'home');
  const stubs = join(root, 'stubs');
  const log = join(root, 'log');
  mkdirSync(home);
  writeFileSync(join(root, 'script'), VENDOR_SCRIPT);
  stub(join(stubs, 'curl'), `echo "curl $*" >> "$LOG"\n[ -z "$CURL_FAILS" ] || exit 22\ncat '${join(root, 'script')}'`);
  stub(join(stubs, 'npm'), npmBody('path-npm'));
  return { home, stubs, log, bin: join(home, '.opencode', 'bin'), prefix: join(root, 'node prefix') };
}
type Sandbox = ReturnType<typeof sandbox>;

function npmCopy(box: Sandbox, version: string): string {
  mkdirSync(join(box.prefix, 'lib', 'node_modules', 'opencode-ai'), { recursive: true });
  writeFileSync(join(box.prefix, 'lib', 'node_modules', 'opencode-ai', 'package.json'), '{}');
  return cli(join(box.prefix, 'bin', 'opencode'), version);
}

/** Runs the card's line with nothing of this machine's environment; `after` is typed next in the same shell. */
function run(shell: string, box: Sandbox, options: { resolved?: string; path?: string[]; env?: Record<string, string>; after?: string } = {}) {
  const result = spawnSync(shell, ['-c', installBackendPlanFor('opencode', process.platform)!.display + (options.after ?? '')], {
    env: {
      HOME: box.home,
      LOG: box.log,
      PATH: [box.stubs, ...(options.path ?? []), '/usr/bin', '/bin'].join(delimiter),
      ...(options.resolved ? { TIMON_RESOLVED_BIN: options.resolved } : {}),
      ...options.env,
    },
    encoding: 'utf8',
    timeout: 20_000,
  });
  return {
    status: result.status,
    stdout: result.stdout,
    stderr: result.stderr,
    log: existsSync(box.log) ? readFileSync(box.log, 'utf8').trim().split('\n') : [],
  };
}

const VENDOR_RUN = ['curl -fsSL https://opencode.ai/install', 'script --version 1.19.6 --no-modify-path'];

test('both places of the manifest carry the same line, within its cap', () => {
  for (const platform of ['linux', 'darwin', 'win32'] as const) {
    const plan = installBackendPlanFor('opencode', platform)!;
    assert.deepEqual(installPlanFor('opencode', { platform, packageManager: null })?.argv, plan.argv);
    assert.ok(plan.argv.at(-1)!.length <= 1000, `${platform}: ${plan.argv.at(-1)!.length} characters`);
  }
});

for (const shell of shells) {
  test(`opencode line (${shell}): a first install, then nothing left behind but the CLI`, { skip }, () => {
    const box = sandbox();
    const result = run(shell, box);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(result.log, VENDOR_RUN);
    assert.deepEqual(readdirSync(box.bin), ['opencode']);
    assert.deepEqual(readdirSync(dirname(box.bin)), ['bin']);
  });

  test(`opencode line (${shell}): an update of the standalone copy keeps the person's opencode2`, { skip }, () => {
    const box = sandbox();
    const copy = cli(join(box.bin, 'opencode'), '1.3.0');
    const own = cli(join(box.bin, 'opencode2'), '2.6.7');
    const before = readFileSync(own, 'utf8');
    const result = run(shell, box, { resolved: copy });
    assert.equal(result.status, 0, result.stderr);
    assert.match(readFileSync(copy, 'utf8'), /1\.19\.6/);
    assert.equal(readFileSync(own, 'utf8'), before);
  });

  test(`opencode line (${shell}): a failed download fails the job and leaves the copy as it was`, { skip }, () => {
    const box = sandbox();
    const copy = cli(join(box.bin, 'opencode'), '1.3.0');
    const result = run(shell, box, { resolved: copy, env: { CURL_FAILS: '1' } });
    assert.notEqual(result.status, 0);
    assert.match(readFileSync(copy, 'utf8'), /1\.3\.0/);
    assert.deepEqual(readdirSync(dirname(box.bin)), ['bin']);
  });

  test(`opencode line (${shell}): never a downgrade, never another generation`, { skip }, () => {
    const cases = [
      ['1.19.6', 0], ['1.19.9', 0], ['1.19.10', 0], ['1.19.50', 0], ['1.20.0', 0], ['1.100.0', 0],
      ['2.0.0', 1], ['opencode v2.6.7', 1], ['', 1],
    ] as const;
    for (const [version, status] of cases) {
      const box = sandbox();
      for (const copy of [cli(join(box.bin, 'opencode'), version), npmCopy(box, version)]) {
        const before = readFileSync(copy, 'utf8');
        const result = run(shell, box, { resolved: copy });
        assert.equal(result.status, status, `${version}: ${result.stderr}`);
        assert.deepEqual(result.log, [], version);
        assert.equal(readFileSync(copy, 'utf8'), before);
      }
    }
    for (const version of ['1.0.0', '1.9.12', '1.10.0', '1.18.30', '1.19.0', '1.19.5']) {
      const box = sandbox();
      const result = run(shell, box, { resolved: cli(join(box.bin, 'opencode'), version) });
      assert.equal(result.status, 0, result.stderr);
      assert.deepEqual(result.log, VENDOR_RUN, version);
    }
  });

  test(`opencode line (${shell}): a global npm copy is updated by the npm beside it, else the one on PATH`, { skip }, () => {
    for (const own of [true, false]) {
      const box = sandbox();
      const copy = npmCopy(box, '1.3.0');
      if (own) stub(join(box.prefix, 'bin', 'npm'), npmBody('own-npm'));
      const result = run(shell, box, { resolved: copy });
      assert.equal(result.status, 0, result.stderr);
      assert.deepEqual(result.log, [`${own ? 'own' : 'path'}-npm install -g --prefix ${box.prefix} opencode-ai@1.19.6`]);
      assert.equal(existsSync(box.bin), false, 'no second copy');
    }
  });

  test(`opencode line (${shell}): pasted into a terminal, it updates the npm copy on PATH`, { skip }, () => {
    const box = sandbox();
    npmCopy(box, '1.3.0');
    const result = run(shell, box, { path: [join(box.prefix, 'bin')], after: '; echo "still here $?"' });
    assert.deepEqual(result.log, [`path-npm install -g --prefix ${box.prefix} opencode-ai@1.19.6`]);
    assert.match(result.stdout, /still here 0/);
    assert.equal(existsSync(box.bin), false, 'no second copy');
  });

  test(`opencode line (${shell}): a refusal leaves the terminal open and names the way forward`, { skip }, () => {
    const box = sandbox();
    const copy = cli(join(box.home, 'brew', 'bin', 'opencode'), '1.3.0');
    const result = run(shell, box, { resolved: copy, after: '; echo "still here $?"' });
    assert.match(result.stdout, /still here 1/);
    assert.match(result.stderr, /with your package manager/);
    assert.deepEqual(result.log, []);
  });
}
