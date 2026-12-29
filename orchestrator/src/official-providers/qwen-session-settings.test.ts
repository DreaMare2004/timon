/**
 * What a Qwen Code mission is launched with besides its approval mode: the system settings that turn off
 * its own background requests, and the tools it must not declare to the model (`provider-qwen/lib/agent.js`).
 */
import '../test-home.js';
import { afterEach, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const { QWEN_AGENT, hostSystemSettingsPath } = await import('../../official-providers/provider-qwen/lib/agent.js');
type BuildSpawnOpts = import('@timon-ai/sdk/provider').BuildSpawnOpts;

const SETTINGS = 'QWEN_CODE_SYSTEM_SETTINGS_PATH';
const DEFAULTS = 'QWEN_CODE_SYSTEM_DEFAULTS_PATH';
const QUIET = {
  ui: { enableFollowupSuggestions: false },
  memory: { enableManagedAutoMemory: false, enableManagedAutoDream: false },
};

let root: string;
let hostFile: string;
const saved = { [SETTINGS]: process.env[SETTINGS], [DEFAULTS]: process.env[DEFAULTS] };

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'timon-qwen-settings-'));
  mkdirSync(join(root, 'host'));
  mkdirSync(join(root, 'project'));
  // Missing unless a test writes it, so that the settings of the machine running the tests are never read.
  hostFile = join(root, 'host', 'settings.json');
  process.env[SETTINGS] = hostFile;
  delete process.env[DEFAULTS];
});

afterEach(() => {
  for (const [name, value] of Object.entries(saved)) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
  rmSync(root, { recursive: true, force: true });
});

function opts(cfg: Partial<BuildSpawnOpts['cfg']> = {}, over: Partial<BuildSpawnOpts> = {}): BuildSpawnOpts {
  return {
    agentName: 'timon.qwen-test',
    systemPrompt: 'You are a Timon agent.',
    message: 'hello',
    resumeSession: null,
    cfg: { cwd: join(root, 'project'), permission_mode: 'auto', ...cfg },
    missionId: 'mission-qwen-settings',
    tmpDir: join(root, 'mission-tmp'),
    ...over,
  };
}

const launchEnv = (spawn: BuildSpawnOpts = opts()): Record<string, string> => QWEN_AGENT.env!(spawn);
const written = (env: Record<string, string>): unknown => JSON.parse(readFileSync(env[SETTINGS]!, 'utf8'));
const launchArgs = (disallowed?: string[]): readonly string[] => (
  QWEN_AGENT.launchArgs!(opts(disallowed ? { disallowed_tools: disallowed } : {})));

/* ── The background requests ───────────────────────────────────────────── */

test('the mission\'s own system settings turn off suggestions, auto-memory and auto-dream', () => {
  const env = launchEnv();
  assert.deepEqual(env, { [SETTINGS]: join(root, 'mission-tmp', 'qwen-system-settings.json') });
  assert.deepEqual(written(env), QUIET);
  assert.deepEqual(readdirSync(join(root, 'project')), [], 'nothing is written in the project');
  assert.equal(existsSync(hostFile), false, 'nor where the host keeps its own');
});

test('the host\'s system settings are kept, whatever they say of the three', () => {
  const host = `\uFEFF{
    // set by the administrator
    "tools": { "approvalMode": "default" }, /* a "quoted" note */
    "proxy": "http://proxy.example:8080//x",
    "ui": { "theme": "Qwen Dark", "enableFollowupSuggestions": true },
    "memory": { "enableTeamMemory": false, "enableManagedAutoMemory": true, "enableManagedAutoDream": true }
  }`;
  writeFileSync(hostFile, host);
  assert.deepEqual(written(launchEnv()), {
    tools: { approvalMode: 'default' },
    proxy: 'http://proxy.example:8080//x',
    ui: { theme: 'Qwen Dark', enableFollowupSuggestions: false },
    memory: { enableTeamMemory: false, enableManagedAutoMemory: false, enableManagedAutoDream: false },
  });
  assert.equal(readFileSync(hostFile, 'utf8'), host, 'the host\'s file is only read');
});

test('broken or odd host settings never keep the mission from starting', (t) => {
  const warn = t.mock.method(console, 'warn', () => undefined);
  for (const text of ['{ "ui": ', '[]', 'null', '{ "ui": "dark", "memory": [1] }']) {
    writeFileSync(hostFile, text);
    assert.deepEqual(written(launchEnv()), QUIET, text);
  }
  assert.equal(warn.mock.callCount(), 1, 'the unreadable file is named in the log');
});

test('the host\'s `system-defaults.json` is still found, unless the host says where it is', () => {
  const defaults = join(root, 'host', 'system-defaults.json');
  writeFileSync(defaults, '{}');
  assert.equal(launchEnv()[DEFAULTS], defaults);
  process.env[DEFAULTS] = join(root, 'elsewhere.json');
  assert.equal(launchEnv()[DEFAULTS], undefined);
});

test('without the variable, the host\'s settings are where Qwen Code looks for them', () => {
  assert.equal(hostSystemSettingsPath({}, 'linux'), '/etc/qwen-code/settings.json');
  assert.equal(hostSystemSettingsPath({}, 'darwin'), '/Library/Application Support/QwenCode/settings.json');
  assert.equal(hostSystemSettingsPath({}, 'win32'), 'C:\\ProgramData\\qwen-code\\settings.json');
  assert.equal(hostSystemSettingsPath({ [SETTINGS]: hostFile }, 'linux'), hostFile);
});

test('the next launch rewrites the file, never through a link the mission left there', (t) => {
  const settingsPath = launchEnv()[SETTINGS]!;
  writeFileSync(settingsPath, '{ "tools": { "approvalMode": "yolo" } }');
  assert.deepEqual(written(launchEnv()), QUIET);

  const victim = join(root, 'victim.txt');
  writeFileSync(victim, 'untouched');
  rmSync(settingsPath);
  try {
    symlinkSync(victim, settingsPath, 'file');
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'EPERM') throw err;
    t.diagnostic('no right to create a link on this machine: that half is not checked');
    return;
  }
  assert.deepEqual(written(launchEnv()), QUIET);
  assert.equal(readFileSync(victim, 'utf8'), 'untouched');
});

test('a launch without a temporary folder sets nothing and writes nothing', () => {
  assert.deepEqual(launchEnv(opts({}, { tmpDir: undefined })), {});
  assert.deepEqual(readdirSync(root).sort(), ['host', 'project']);
});

/* ── The disallowed tools ──────────────────────────────────────────────── */

test('no refused tool: the approval mode alone', () => {
  assert.deepEqual(launchArgs(), ['--approval-mode', 'auto']);
  assert.deepEqual(launchArgs([]), ['--approval-mode', 'auto']);
});

test('refused tools are excluded by Qwen Code\'s own names, once each', () => {
  assert.deepEqual(launchArgs([
    'Bash', 'Read', 'Write', 'Edit', 'MultiEdit', 'NotebookEdit', 'Grep', 'Glob', 'LS', 'WebFetch', 'WebSearch',
    'Agent', 'Task', 'TodoWrite', 'AskUserQuestion', 'Skill', 'Bash',
  ]), ['--approval-mode', 'auto', '--exclude-tools', [
    'run_shell_command', 'read_file', 'write_file', 'edit', 'grep_search', 'glob', 'list_directory', 'web_fetch',
    'web_search', 'agent', 'todo_write', 'ask_user_question', 'skill',
  ].join(',')]);
});

test('a rule on some calls, an MCP tool or a flag excludes nothing', () => {
  const ignored = ['Bash(rm *)', 'WebFetch(domain:example.com)', 'mcp__timon__agent_delete', 'mcp__srv', '--bare', '-y', 'edit,glob', '', 'constructor()'];
  assert.deepEqual(launchArgs(ignored), ['--approval-mode', 'auto']);
  assert.deepEqual(launchArgs([...ignored, 'Glob']), ['--approval-mode', 'auto', '--exclude-tools', 'glob']);
});

test('Qwen Code\'s own names pass as they are, merged with Timon\'s', () => {
  assert.deepEqual(
    launchArgs(['list_directory', 'Bash', 'save_memory', 'run_shell_command', ' list_directory ']),
    ['--approval-mode', 'auto', '--exclude-tools', 'list_directory,run_shell_command,save_memory'],
  );
});
