/** An agent with no folder (the seed of a fresh install) is a state the Files
 *  widget explains: its error is told apart from a folder that is unusable. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

process.env.TIMON_HOME = mkdtempSync(join(tmpdir(), 'timon-files-no-cwd-test-'));
const { AGENTS_DIR } = await import('./paths.js');
const { AgentNoCwdError, browseAgentFiles, writeAgentFile } = await import('./files.js');

mkdirSync(join(AGENTS_DIR, 'folderless'), { recursive: true });
writeFileSync(join(AGENTS_DIR, 'folderless', 'config.json'), JSON.stringify({ role: 'orchestrator' }));
mkdirSync(join(AGENTS_DIR, 'gone'), { recursive: true });
writeFileSync(join(AGENTS_DIR, 'gone', 'config.json'), JSON.stringify({ cwd: join(tmpdir(), 'timon-files-no-cwd-missing', 'nowhere') }));

test('an agent with no folder throws AgentNoCwdError, on reads and writes alike', () => {
  assert.throws(() => browseAgentFiles('folderless', ''), AgentNoCwdError);
  assert.throws(() => writeAgentFile('folderless', 'a.txt', 'x'), AgentNoCwdError);
});

test('a configured folder that is missing stays an ordinary error', () => {
  assert.throws(() => browseAgentFiles('gone', ''), (err: unknown) => err instanceof Error && !(err instanceof AgentNoCwdError));
});
