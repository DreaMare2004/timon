/**
 * The final adversarial pass on team packs, daemon side: what the first zoo
 * (`team-pack-zoo.test.ts`) did not try. Admission against the agent import's
 * own validator (a pack `plugin check` admits must install), hostile names on
 * the install sheet, and the forms a pack written on one system takes on
 * another (letter case of `team.manifest`, CRLF).
 */
import '../test-home.js';
import '../../tests/helpers/paid-license.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const { readTeamDocument } = await import('./loader.js');
const { PluginInstallSources } = await import('./install-sources.js');
// The plugin's src needs its own zod, which only the bundle carries.
const { parseManifestText } = await import('../../../plugins/agent-import/lib/index.js') as { parseManifestText(text: string): unknown };

const WORK = mkdtempSync(join(tmpdir(), 'timon-team-final-'));
test.after(() => rmSync(WORK, { recursive: true, force: true }));
let serial = 0;

const AGENT = { key: 'editor', displayName: 'Editor', sourceRef: 'editor', instructions: 'Edit.' };
const DOC = { format: 'timon-agent-import', version: 1, source: { app: 'acme' }, agents: [AGENT] };

/** A pack folder holding `document` (an object as JSON, or a string as it is) under `file`. */
function packDir(document: unknown, file = 'team.json', declared = file): string {
  const dir = join(WORK, `pack-${++serial}`);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'package.json'), JSON.stringify({
    name: `@zoo/final-${serial}`, version: '1.0.0',
    timon: { id: `zoo-final-${serial}`, apiVersion: 21, kind: 'team', label: 'Zoo', permissions: [], team: { manifest: declared } },
  }));
  writeFileSync(join(dir, file), typeof document === 'string' ? document : JSON.stringify(document));
  return dir;
}

const admitted = (document: unknown): string | null => {
  const read = readTeamDocument(packDir(document), { team: { manifest: 'team.json' } });
  return read?.problem ?? null;
};
const imported = (document: unknown): string | null => {
  try { parseManifestText(JSON.stringify(document)); return null; } catch (err) { return (err as Error).message; }
};

test('admission refuses every document the agent import refuses, so a pack plugin check admits always installs', () => {
  const skill = (id: string) => ({ id, content: '# S\n' });
  const routine = { name: 'R', instruction: 'x', schedule: { kind: 'daily', time: '08:00' } };
  const cases: Record<string, unknown> = {
    'no source': { format: DOC.format, version: 1, agents: [AGENT] },
    'unknown top-level field': { ...DOC, extra: true },
    'unknown field in source': { ...DOC, source: { app: 'acme', machine: 'x' } },
    'unknown field in a group': { ...DOC, groups: [{ key: 'g', name: 'G', members: ['editor'], extra: 1 }] },
    'unknown field in a skill': { ...DOC, agents: [{ ...AGENT, skills: [{ ...skill('s-one'), extra: 1 }] }] },
    'skill id that is a path': { ...DOC, agents: [{ ...AGENT, skills: [skill('../escape')] }] },
    'skill id of 10k characters': { ...DOC, agents: [{ ...AGENT, skills: [skill('s'.repeat(10_000))] }] },
    '201 skills (docs: 200 per agent)': { ...DOC, agents: [{ ...AGENT, skills: Array.from({ length: 201 }, (_, i) => skill(`s-${i}`)) }] },
    'unknown field in a routine': { ...DOC, agents: [{ ...AGENT, routines: [{ ...routine, extra: 1 }] }] },
    '65 routines (docs: 64 per agent)': { ...DOC, agents: [{ ...AGENT, routines: Array.from({ length: 65 }, (_, i) => ({ ...routine, name: `R${i}` })) }] },
    'soul that is not text': { ...DOC, agents: [{ ...AGENT, soul: 42 }] },
    '257 memories (docs: 256 per agent)': { ...DOC, agents: [{ ...AGENT, memories: Array.from({ length: 257 }, () => ({ text: 'm', kind: 'preference' })) }] },
    'avatar that is not an image': { ...DOC, agents: [{ ...AGENT, avatar: { mime: 'text/html', dataBase64: 'PGI+' } }] },
  };
  const offered: string[] = [];
  for (const [name, document] of Object.entries(cases)) {
    assert.ok(imported(document), `${name}: the import refuses it (the premise of the case)`);
    if (admitted(document) === null) offered.push(name);
  }
  assert.deepEqual(offered, [], 'admitted, offered on the install sheet, then refused at pack/stage');
});

/** Characters a name must never bring to the install sheet: controls, bidi overrides, zero-width. */
const HIDDEN = /[\p{Cc}\p{Cf}]/u;

function sheet(): InstanceType<typeof PluginInstallSources> {
  const n = ++serial;
  const config = join(WORK, `config-${n}.json`);
  writeFileSync(config, '{}');
  return new PluginInstallSources({
    pluginsRoot: join(WORK, `plugins-${n}`), stagingRoot: join(WORK, `staging-${n}`), forbiddenRoots: [join(WORK, 'forbidden')],
    unsignedLoads: () => true, configFile: config, install: { config, builtins: [] },
  });
}

test('every text of the install sheet\'s team is plain: no control, bidi or zero-width character, whatever field it comes from', () => {
  const spoof = 'Edi\u202Etor\u200B\u0007\u001b[2J';
  const document = {
    ...DOC,
    agents: [{
      ...AGENT, displayName: spoof, title: `Chief ${spoof}`,
      hints: { role: 'rev\u202Eiew', secretNames: ['KEY\u202E\u0000'] },
      mcpServers: [{ name: `srv${spoof}`, transport: 'http', url: 'https://x.example.com/mcp', secretNames: ['TOKEN\u200B'] }],
    }],
    warnings: [`careful ${spoof}`],
  };
  const team = sheet().stagePath(packDir(document)).team;
  assert.ok(team);
  const texts: string[] = [
    ...team.agents.flatMap((a) => [a.displayName, a.title ?? '', a.role ?? '', ...a.skillNames, ...a.mcpServerNames, ...a.routineNames]),
    ...team.secretNames, ...team.warnings,
  ];
  assert.deepEqual(texts.filter((s) => HIDDEN.test(s)).map((s) => JSON.stringify(s)), [], 'shown as written: a name can pass for another one');
});

test('the sheet\'s names: 200 skills (the most an agent carries) are counted and a dozen named, a 10k-character name is cut, HTML stays text', () => {
  const html = '<img src=x onerror=alert(1)>';
  const routines = [{ name: html, instruction: 'x', schedule: { kind: 'daily', time: '08:00' }, enabledInSource: true }];
  const servers = [{ name: 'n'.repeat(10_000).slice(0, 100), transport: 'http', url: 'https://x.example.com/mcp' }];
  const skills = Array.from({ length: 200 }, (_, i) => ({ id: `s-${i}`, content: '# S\n' }));
  const team = sheet().stagePath(packDir({ ...DOC, agents: [{ ...AGENT, skills, routines, mcpServers: servers }] })).team;
  const agent = team?.agents[0];
  assert.equal(agent?.skills, 200);
  assert.equal(agent?.skillNames.length, 12);
  assert.ok(agent!.mcpServerNames[0]!.length <= 60);
  assert.deepEqual(agent?.routineNames, [html], 'the sheet gets the text; React renders it as text');
});

test('a team document with Windows line ends and a BOM is admitted, its line ends kept', () => {
  const text = `﻿${JSON.stringify(DOC, null, 2).replace(/\n/g, '\r\n')}\r\n`;
  const read = readTeamDocument(packDir(text), { team: { manifest: 'team.json' } });
  assert.equal(read?.problem, null);
  // The decoder drops the BOM; the route hashes and serves that same text, so the digest the import checks matches what it stages.
  assert.equal(read && 'text' in read ? read.text : null, text.slice(1), 'CRLF kept as shipped');
});

test('team.manifest names the file in its own letter case: `Team.json` for a file `team.json` is refused on every system', () => {
  // Admitted on Windows and macOS (case-insensitive disks), refused on Linux: a pack that works for its author breaks for others.
  const dir = packDir(DOC, 'team.json', 'Team.json');
  const read = readTeamDocument(dir, { team: { manifest: 'Team.json' } });
  assert.notEqual(read?.problem ?? null, null, `${process.platform}: admitted under another letter case`);
});

test('team.manifest may start with `./`, in the letter case of the file', () => {
  assert.equal(readTeamDocument(packDir(DOC), { team: { manifest: './team.json' } })?.problem, null);
  assert.notEqual(readTeamDocument(packDir(DOC), { team: { manifest: './Team.json' } })?.problem ?? null, null);
});
