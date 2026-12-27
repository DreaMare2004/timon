#!/usr/bin/env node
/**
 * Who imports whom across the bundled modules, and the import cycles.
 *
 * Why: a module the user can switch off should also be removable. It is not
 * while the core, or another module, imports its files: the build breaks
 * without them. Those imports, and the cycles that tie files together, are
 * recorded in module-boundaries.json. The record only shrinks:
 * module-boundaries.test.mjs refuses an import or a cycle that is not in it,
 * and an entry the code no longer needs.
 *
 *   node scripts/module-boundaries.mjs          # the figures, and what differs from the record
 *   node scripts/module-boundaries.mjs --list   # every recorded import too
 *
 * What counts:
 *  - a crossing is an import of a file owned by a module that is not `core` in
 *    the catalog (orchestrator/src/kernel/catalog.ts), from a file that module
 *    does not own. Type-only and dynamic imports count: removing the file
 *    breaks them as well;
 *  - a cycle is made of imports that run when the file loads: neither type-only
 *    nor dynamic ones.
 * Tests are left out: they go away with the code they cover.
 *
 * Contract limit: only literal specifiers are read. The catalog itself names
 * its modules by strings the loader resolves, which is the allowed way in.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const RECORD = join(ROOT, 'scripts', 'module-boundaries.json');

/** Loaded on first use: the root of the repository has no node_modules of its own. */
let typescript;
function compiler() {
  typescript ??= createRequire(join(ROOT, 'orchestrator', 'package.json'))('typescript');
  return typescript;
}

/** Not a module: helpers every client half shares, which stay when a module goes. */
const SHARED = null;

/**
 * Owner of the entries of app/src/plugins-client/ whose name is not a module of
 * the catalog. A new entry must be a catalog module or be added here: the test
 * refuses one nobody owns, so that no file escapes the rule by its name.
 */
export const CLIENT_OWNERS = {
  'files-widget': 'agents', // the file viewer; the card itself is a package
  index: SHARED,
  mount: SHARED,
  nav: SHARED,
  page: SHARED,
  'starter-widgets': SHARED,
  types: SHARED,
  widget: SHARED,
  'widget-pictos': SHARED,
  activity: 'missions',
  'agent-injections': 'agents',
  'agent-trash': 'agents',
  'agents-action-menu': 'agents',
  'agents-node-card': 'agents',
  'agents-workspace-wheel': 'agents',
  'island-arrangements': 'ui-layout',
  'theme-timon-floor': 'ui-theme',
  'ui-theme-appearance': 'ui-theme',
  'ui-theme-dock-icon': 'ui-theme',
  'ui-theme-glass-tuning': 'ui-theme',
  'ui-theme-tokens': 'ui-theme',
  'ui-theme-variants': 'ui-theme',
  'ui-theme-zoom': 'ui-theme',
  'working-agents': 'agents',
  // Client halves whose daemon half is not in the catalog: each owns itself.
  'local-dictation': 'local-dictation',
  'mcp-remote-access': 'mcp-remote-access',
  'project-signals': 'project-signals',
  'provider-acp': 'provider-acp',
  'provider-claude': 'provider-claude',
  'widget-card-island': 'widget-card-island',
};

/** `modules`: folder of the bundled modules. `root`: the one file whose job is to import them all. */
export const TREES = {
  daemon: { src: 'orchestrator/src', modules: 'plugins-bundled', root: null, owners: {} },
  app: { src: 'app/src', modules: 'plugins-client', root: 'plugins-client/index.ts', owners: CLIENT_OWNERS },
};

const isSource = (name) => /\.tsx?$/.test(name) && !/(?:\.test|\.d|-test-dom)\.tsx?$/.test(name);

/** Source files of a tree, relative to it, with `/`. */
function sources(base) {
  return readdirSync(base, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && isSource(e.name))
    .map((e) => relative(base, join(e.parentPath, e.name)).split(sep).join('/'))
    .filter((f) => !f.split('/').includes('fixtures'))
    .sort();
}

/** Module name → tier, read as text: this script runs without building the daemon. */
export function moduleTiers(root = ROOT) {
  const text = readFileSync(join(root, 'orchestrator/src/kernel/catalog.ts'), 'utf8');
  const tiers = new Map();
  for (const m of text.matchAll(/\{ id: '@timon\/([^']+)'[^\n]*? tier: '([a-z]+)'/g)) tiers.set(m[1], m[2]);
  const entries = [...text.matchAll(/^\s*\{ id: '/gm)].length;
  if (tiers.size === 0 || tiers.size !== entries) {
    throw new Error(`unreadable catalog: ${entries} entries, ${tiers.size} understood`);
  }
  return tiers;
}

/** The modules a source names: `{ specifier, loads }`, `loads` when the import runs with the file. */
export function references(text, fileName = 'file.tsx') {
  const ts = compiler();
  const source = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true);
  const found = [];
  const onlyTypes = (elements) => elements.length > 0 && elements.every((e) => e.isTypeOnly);
  const visit = (node) => {
    if (ts.isImportDeclaration(node)) {
      const c = node.importClause;
      const typeOnly = !!c && (c.isTypeOnly
        || (!c.name && !!c.namedBindings && ts.isNamedImports(c.namedBindings) && onlyTypes(c.namedBindings.elements)));
      found.push({ specifier: node.moduleSpecifier.text, loads: !typeOnly });
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier) {
      const typeOnly = node.isTypeOnly
        || (!!node.exportClause && ts.isNamedExports(node.exportClause) && onlyTypes(node.exportClause.elements));
      found.push({ specifier: node.moduleSpecifier.text, loads: !typeOnly });
    } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument) && ts.isStringLiteral(node.argument.literal)) {
      found.push({ specifier: node.argument.literal.text, loads: false });
    } else if (ts.isCallExpression(node) && node.arguments.length > 0 && ts.isStringLiteralLike(node.arguments[0])
      && (node.expression.kind === ts.SyntaxKind.ImportKeyword
        || (ts.isIdentifier(node.expression) && node.expression.text === 'require'))) {
      found.push({ specifier: node.arguments[0].text, loads: false });
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

/** Groups of files that import each other in a circle, largest first. */
export function cyclesOf(files, edges) {
  const next = new Map(files.map((f) => [f, []]));
  for (const [from, to] of edges) next.get(from).push(to);
  const index = new Map();
  const low = new Map();
  const stack = [];
  const onStack = new Set();
  const cycles = [];
  // Tarjan with an explicit stack: a chain of imports is as deep as the tree is large.
  for (const start of files) {
    if (index.has(start)) continue;
    const work = [[start, 0]];
    while (work.length > 0) {
      const frame = work.at(-1);
      const [node, position] = frame;
      if (position === 0) {
        index.set(node, index.size);
        low.set(node, index.get(node));
        stack.push(node);
        onStack.add(node);
      }
      if (position < next.get(node).length) {
        frame[1]++;
        const to = next.get(node)[position];
        if (!index.has(to)) work.push([to, 0]);
        else if (onStack.has(to)) low.set(node, Math.min(low.get(node), index.get(to)));
        // A node whose first import is already known must not be opened again.
        continue;
      }
      work.pop();
      if (work.length > 0) low.set(work.at(-1)[0], Math.min(low.get(work.at(-1)[0]), low.get(node)));
      if (low.get(node) !== index.get(node)) continue;
      const group = [];
      let member;
      do {
        member = stack.pop();
        onStack.delete(member);
        group.push(member);
      } while (member !== node);
      if (group.length > 1) cycles.push(group.sort());
    }
  }
  return cycles.sort((a, b) => b.length - a.length || (a[0] < b[0] ? -1 : 1));
}

/** The state of one tree: `{ imports: ['from -> to'], cycles: [[file]], unowned: [name] }`. */
export function measure(name, root = ROOT) {
  const tree = TREES[name];
  const base = join(root, tree.src);
  const files = sources(base);
  const known = new Set(files);
  const tiers = moduleTiers(root);
  const unowned = new Set();

  /** Module that owns a file, or null for the core and the shared helpers. */
  const owner = (file) => {
    const [folder, entry] = file.split('/');
    if (folder !== tree.modules || !entry) return null;
    const id = entry.replace(/\.tsx?$/, '');
    if (Object.hasOwn(tree.owners, id)) return tree.owners[id];
    if (!tiers.has(id)) unowned.add(id);
    return id;
  };

  const locate = (from, specifier) => {
    let path;
    if (specifier.startsWith('@/')) path = join(base, specifier.slice(2));
    else if (specifier.startsWith('.')) path = resolve(base, dirname(from), specifier);
    else return null;
    const stem = relative(base, path).split(sep).join('/').replace(/\.jsx?$/, '');
    return [stem, `${stem}.ts`, `${stem}.tsx`, `${stem}/index.ts`, `${stem}/index.tsx`].find((c) => known.has(c)) ?? null;
  };

  const imports = new Set();
  const loading = [];
  for (const file of files) {
    const mine = owner(file);
    for (const { specifier, loads } of references(readFileSync(join(base, file), 'utf8'), file)) {
      const to = locate(file, specifier);
      if (!to || to === file) continue;
      if (loads) loading.push([file, to]);
      const theirs = owner(to);
      if (theirs && theirs !== mine && tiers.get(theirs) !== 'core' && file !== tree.root) imports.add(`${file} -> ${to}`);
    }
  }
  return { imports: [...imports].sort(), cycles: cyclesOf(files, loading), unowned: [...unowned].sort() };
}

/**
 * What separates the code from the record. `worse` must be fixed in the code;
 * `gained` is progress, to take out of the record so that it cannot come back.
 */
export function compare(state, recorded) {
  const worse = [];
  const gained = [];
  for (const i of state.imports) if (!recorded.imports.includes(i)) worse.push(`new import: ${i}`);
  for (const i of recorded.imports) if (!state.imports.includes(i)) gained.push(`import gone: ${i}`);

  const pieces = new Map(recorded.cycles.map((_, i) => [i, []]));
  for (const cycle of state.cycles) {
    const home = recorded.cycles.findIndex((r) => cycle.every((f) => r.includes(f)));
    if (home >= 0) {
      pieces.get(home).push(cycle);
      continue;
    }
    // Name what joined the closest recorded cycle rather than dozens of files.
    const closest = recorded.cycles.toSorted((a, b) => b.filter((f) => cycle.includes(f)).length - a.filter((f) => cycle.includes(f)).length)[0] ?? [];
    const joined = cycle.filter((f) => !closest.includes(f));
    worse.push(joined.length === cycle.length
      ? `new cycle: ${cycle.join(', ')}`
      : `a recorded cycle now also holds: ${joined.join(', ')}`);
  }
  for (const [i, now] of pieces) {
    if (now.length === 1 && now[0].length === recorded.cycles[i].length) continue;
    // A cycle that grew elsewhere already failed: its old shape is not progress.
    if (now.length === 0 && state.cycles.some((c) => c.filter((f) => recorded.cycles[i].includes(f)).length > 1)) continue;
    const left = now.flat();
    gained.push(`cycle of ${recorded.cycles[i].length} files, now ${now.map((c) => c.length).join(' + ') || 'gone'}, without: ${recorded.cycles[i].filter((f) => !left.includes(f)).join(', ')}`);
  }
  return { worse, gained };
}

export function record() {
  return JSON.parse(readFileSync(RECORD, 'utf8'));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const recorded = existsSync(RECORD) ? record() : {};
  let failed = false;
  for (const name of Object.keys(TREES)) {
    const state = measure(name);
    const { worse, gained } = compare(state, recorded[name] ?? { imports: [], cycles: [] });
    console.log(`${name}: ${state.imports.length} imports into optional modules, ${state.cycles.length} cycles (largest ${state.cycles[0]?.length ?? 0} files)`);
    if (process.argv.includes('--list')) for (const i of state.imports) console.log(`  ${i}`);
    for (const id of state.unowned) console.log(`  nobody owns plugins-client/${id}`);
    for (const line of [...worse, ...gained]) console.log(`  ${line}`);
    failed ||= worse.length + gained.length + state.unowned.length > 0;
  }
  process.exitCode = failed ? 1 : 0;
}
