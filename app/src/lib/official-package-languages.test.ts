/**
 * A shipped package speaks every language of the app, wherever it keeps its
 * strings: one file per language (`locales/<tag>.json`), or one table of
 * languages, in a JSON file or in the call that creates its translator. A missing language falls back on English without
 * a word, and so does a key copied over from English to be translated later.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import ts from 'typescript';
import { isDictionary, messageArguments, SOURCE_LOCALE } from './i18n-core';

const REPO = resolve(process.cwd(), '..');
const LOCALES = join(REPO, 'app', 'src', 'locales');
const TAGS = readdirSync(LOCALES).filter((tag) => existsSync(join(LOCALES, tag, 'meta.json')) && tag !== SOURCE_LOCALE);

type Messages = Map<string, string>;
type Table = { where: string; languages: Map<string, Messages> };

const json = (file: string): unknown => JSON.parse(readFileSync(file, 'utf8'));

/** The folders of what an install ships, as the daemon resolves them. */
const ORCHESTRATOR = join(REPO, 'orchestrator');
const shipped = (json(join(ORCHESTRATOR, 'builtin-plugins.json')) as { plugins: { source: string }[] }).plugins
  .map(({ source }) => resolve(ORCHESTRATOR, source));

/** An object literal made of strings, all the way down; `null` for anything computed. */
function literal(node: ts.Expression): unknown {
  if (ts.isStringLiteralLike(node)) return node.text;
  if (!ts.isObjectLiteralExpression(node)) return null;
  const out: Record<string, unknown> = {};
  for (const property of node.properties) {
    if (!ts.isPropertyAssignment(property) || !(ts.isIdentifier(property.name) || ts.isStringLiteral(property.name))) return null;
    out[property.name.text] = literal(property.initializer);
  }
  return out;
}

/** The table written in `createTranslator({ en: { … } })`, if this file has one. */
function inlineTable(file: string): unknown {
  const text = readFileSync(file, 'utf8');
  if (!text.includes('createTranslator({')) return null;
  let found: unknown = null;
  const visit = (node: ts.Node): void => {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'createTranslator' && node.arguments[0]) {
      found ??= literal(node.arguments[0]);
    }
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile(file, text, ts.ScriptTarget.Latest, false));
  return found;
}

function messages(value: unknown, prefix = '', out: Messages = new Map()): Messages {
  if (typeof value === 'string') out.set(prefix, value);
  else if (isDictionary(value)) for (const [key, child] of Object.entries(value)) messages(child, prefix ? `${prefix}.${key}` : key, out);
  return out;
}

function tablesOf(dir: string): Table[] {
  const where = (path: string) => relative(REPO, path).split(sep).join('/');
  const out: Table[] = [];
  const locales = join(dir, 'locales');
  if (existsSync(locales)) {
    const files = readdirSync(locales).filter((file) => file.endsWith('.json'));
    out.push({ where: where(locales), languages: new Map(files.map((file) => [file.slice(0, -'.json'.length), messages(json(join(locales, file)))])) });
  }
  // A package written by hand has no `src/`: its `lib/` is its source.
  const sources = existsSync(join(dir, 'src')) ? join(dir, 'src') : join(dir, 'lib');
  if (!existsSync(sources)) return out;
  for (const name of readdirSync(sources, { recursive: true, encoding: 'utf8' })) {
    const file = join(sources, name);
    const table = name.endsWith('.json') ? json(file) : /\.(tsx?|js)$/.test(name) ? inlineTable(file) : null;
    if (!isDictionary(table) || !isDictionary(table[SOURCE_LOCALE])) continue;
    out.push({ where: where(file), languages: new Map(Object.entries(table).map(([tag, value]) => [tag, messages(value)])) });
  }
  return out;
}

const tables = shipped.flatMap(tablesOf);

/** The words a message shows whatever its arguments, or `''` when they are all inside a plural. */
function prose(message: string): string {
  let bare = message;
  for (let before = ''; before !== bare;) {
    before = bare;
    bare = bare.replace(/\{[^{}]*\}/g, '');
  }
  return bare.trim();
}

/** Two words or more; an address, a path or an expression is not a sentence. */
const isSentence = (message: string): boolean => /\p{L}{2,}\s+\p{L}{2,}/u.test(prose(message));

/** Names, the same in every language. */
const NAMES = new Set(['git fetch', 'Hermes Gateway', 'Standard Webhooks', 'TO DO']);

test('the scan finds the three kinds of tables', () => {
  assert.ok(tables.some(({ where }) => where.endsWith('/locales')));
  assert.ok(tables.some(({ where }) => where.endsWith('.json')));
  assert.ok(tables.some(({ where }) => where.endsWith('.js')));
});

for (const { where, languages } of tables) {
  const english = languages.get(SOURCE_LOCALE) ?? new Map<string, string>();

  test(`${where}: every language of the app, every message, the same arguments`, () => {
    assert.deepEqual(TAGS.filter((tag) => !languages.has(tag)), [], 'languages without a translation');
    for (const tag of TAGS) {
      const translated = languages.get(tag)!;
      assert.deepEqual([...translated.keys()].sort(), [...english.keys()].sort(), tag);
      for (const [key, message] of english) {
        assert.deepEqual([...messageArguments(translated.get(key)!, tag)].sort(), [...messageArguments(message)].sort(), `${tag}: ${key}`);
      }
    }
  });

  test(`${where}: no sentence left in English`, () => {
    // Two close languages can share a sentence; most of them cannot.
    const left = [...english].filter(([key, message]) => isSentence(message) && !NAMES.has(message)
      && TAGS.filter((tag) => languages.get(tag)?.get(key) === message).length > TAGS.length / 2);
    assert.deepEqual(left.map(([name]) => name), []);
  });
}
