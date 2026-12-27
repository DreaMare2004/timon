/**
 * The packages built by `scripts/build-package.mjs`: what they ship is what
 * their sources say, and every language of the app is there with the same keys as English.
 * Their types are `official-packages-types.test.ts` and `official-packages-client-types.test.ts`.
 *
 * It runs with the app because the build takes its tools (esbuild, Tailwind)
 * from here, and because a utility class changed in the app's config changes
 * the styles a package compiled.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
import { officialPackages, officialPackageSources, packageDirs } from '../../../scripts/official-packages.mjs';

const REPO = resolve(process.cwd(), '..');
const PLUGINS = join(REPO, 'plugins');
const json = (file: string) => JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;

const packages = officialPackages();

function keys(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) => keys(child, prefix ? `${prefix}.${key}` : key)).sort();
}

/** The names a file must import for the JSX it writes, and does not: the type check reads another JSX runtime and cannot see it. */
function missingJsxNames(file: string): string[] {
  const names = new Set<string>();
  const needs = new Set<string>();
  const visit = (node: ts.Node): void => {
    if (ts.isImportSpecifier(node) || ts.isNamespaceImport(node)) names.add(node.name.text);
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) needs.add('createElement');
    if (ts.isJsxFragment(node)) needs.add('createElement').add('Fragment');
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX));
  return [...needs].filter((name) => !names.has(name));
}

test('every file that draws imports what the build turns its JSX into', () => {
  const broken = officialPackageSources().filter((src) => existsSync(src)).flatMap((src) => (readdirSync(src, { recursive: true }) as string[])
    .filter((file) => file.endsWith('.tsx') && !file.includes('.test.'))
    .flatMap((file) => missingJsxNames(join(src, file)).map((missing) => `${relative(REPO, join(src, file))}: ${missing}`)));
  assert.deepEqual(broken, [], 'the screen would throw as soon as it is drawn');
});

test('there is at least one official package to check', () => assert.ok(packages.length > 0));

for (const name of packages) {
  const dir = join(PLUGINS, name);

  test(`${name}: \`lib/\` is the build of its sources`, async () => {
    const { staleOutputs } = await import(pathToFileURL(join(REPO, 'scripts', 'build-package.mjs')).href) as { staleOutputs(dir: string): Promise<string[]> };
    assert.deepEqual(await staleOutputs(dir), [], `run \`node scripts/build-package.mjs plugins/${name}\` and commit lib/`);
  });
}

for (const dir of packageDirs()) {
  const name = basename(dir);
  if (existsSync(join(dir, 'locales'))) {
    test(`${name}: every language of the app, with the keys of English`, () => {
      const tags = readdirSync(join(REPO, 'app', 'src', 'locales')).filter((tag) => existsSync(join(REPO, 'app', 'src', 'locales', tag, 'meta.json')));
      const english = keys(json(join(dir, 'locales', 'en.json')));
      for (const tag of tags) assert.deepEqual(keys(json(join(dir, 'locales', `${tag}.json`))), english, tag);
    });
  }
}
