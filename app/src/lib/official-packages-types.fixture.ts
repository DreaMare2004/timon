/**
 * Both halves of every official package, and of the packages those compile into
 * themselves, type-check against the app and the daemon. One compilation per half, not one per package or per set of import
 * aliases, and one test file per half: each compilation loads the whole app or
 * the whole daemon, most of a minute on a hosted runner, and a test file is
 * given two. Sharing the aliases would hide one a package uses without
 * declaring it: the last test reads the imports for that.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve, sep } from 'node:path';
import { promisify } from 'node:util';
import ts from 'typescript';
import { packageDirs } from '../../../scripts/official-packages.mjs';

const REPO = resolve(process.cwd(), '..');
const TSC = join(REPO, 'orchestrator', 'node_modules', 'typescript', 'bin', 'tsc');

type Aliases = Record<string, string[]>;
type Package = { name: string; file: string; paths: Aliases };
type Group = { half: string; names: string[]; extends: string; include: Set<string>; paths: Aliases; packages: Package[] };
type Config = { include: string[]; compilerOptions: { baseUrl?: string; paths?: Aliases } };

/** The packages whose configuration says the same thing, include and aliases aside. */
function groups(half: string): Group[] {
  const found = new Map<string, Group>();
  for (const dir of packageDirs()) {
    const name = basename(dir);
    const file = join(dir, half);
    if (!existsSync(file)) continue;
    const { include, compilerOptions: { paths = {}, ...options }, ...rest } = JSON.parse(readFileSync(file, 'utf8')) as Config;
    const key = `${half} ${JSON.stringify({ ...rest, options })}`;
    const group: Group = found.get(key) ?? { half, names: [], extends: file, include: new Set<string>(), paths: {}, packages: [] };
    group.names.push(name);
    for (const path of include) group.include.add(resolve(dir, path));
    const base = resolve(dir, options.baseUrl ?? '.');
    for (const [alias, targets] of Object.entries(paths)) {
      const full = targets.map((target) => resolve(base, target));
      assert.deepEqual(group.paths[alias] ?? full, full, `${file}: "${alias}" points elsewhere than in the other packages`);
      group.paths[alias] = full;
    }
    group.packages.push({ name, file, paths });
    found.set(key, group);
  }
  return [...found.values()];
}

const matches = (alias: string, specifier: string) =>
  alias.endsWith('*') ? specifier.startsWith(alias.slice(0, -1)) : specifier === alias;

/** What the package's own files import, from the entries its configuration names. */
function importsOf(file: string): Set<string> {
  const { config } = ts.readConfigFile(file, ts.sys.readFile);
  const own = join(file, '..', 'src');
  const seen = new Set<string>();
  const specifiers = new Set<string>();
  const queue = ts.parseJsonConfigFileContent(config, ts.sys, join(file, '..')).fileNames.map((name) => resolve(name));
  for (let path = queue.pop(); path; path = queue.pop()) {
    if (seen.has(path) || !path.startsWith(own + sep)) continue;
    seen.add(path);
    for (const { fileName } of ts.preProcessFile(readFileSync(path, 'utf8'), true, true).importedFiles) {
      specifiers.add(fileName);
      if (!fileName.startsWith('.')) continue;
      const stem = resolve(path, '..', fileName);
      const bare = stem.replace(/\.jsx?$/, '');
      const next = [stem, `${bare}.ts`, `${bare}.tsx`, join(bare, 'index.ts'), join(bare, 'index.tsx')].find((p) => /\.tsx?$/.test(p) && existsSync(p));
      if (next) queue.push(next);
    }
  }
  return specifiers;
}

export function testPackageTypes(half: 'tsconfig.json' | 'tsconfig.client.json'): void {
  const all = groups(half);

  for (const group of all) {
    test(`${group.half}: ${group.names.join(', ')}`, async (t) => {
      const dir = mkdtempSync(join(tmpdir(), 'timon-package-types-'));
      t.after(() => rmSync(dir, { recursive: true, force: true }));
      const config = join(dir, 'tsconfig.json');
      writeFileSync(config, JSON.stringify({ extends: group.extends, compilerOptions: { paths: group.paths }, include: [...group.include] }));
      const { stdout } = await promisify(execFile)(process.execPath, [TSC, '-p', config], { cwd: REPO, maxBuffer: 1 << 26 })
        .catch((err: { stdout?: string }) => ({ stdout: err.stdout || String(err) }));
      assert.equal(stdout.trim(), '');
    });
  }

  test(`${half}: a package declares every alias it imports, not only the package it is compiled with`, () => {
    const missing: string[] = [];
    let read = 0;
    for (const group of all) {
      for (const { name, file, paths } of group.packages) {
        const undeclared = Object.keys(group.paths).filter((alias) => !(alias in paths));
        for (const specifier of importsOf(file)) {
          read++;
          if (Object.keys(paths).some((alias) => matches(alias, specifier))) continue;
          if (undeclared.some((alias) => matches(alias, specifier))) missing.push(`${name}/${group.half}: ${specifier}`);
        }
      }
    }
    assert.ok(read > 0, 'the imports were read');
    assert.deepEqual(missing, []);
  });
}
