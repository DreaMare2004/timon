/**
 * No new import into a module that can be switched off, no new import cycle
 * (module-boundaries.mjs says why and what counts). What the code already had
 * is in module-boundaries.json, which only shrinks.
 *
 * Collected by orchestrator's `../scripts/*.test.mjs`; it reads the app too.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { compare, cyclesOf, measure, moduleTiers, record, references, TREES } from './module-boundaries.mjs';

const lines = (list) => list.map((l) => `\n  ${l}`).join('');

for (const name of Object.keys(TREES)) {
  test(`${name}: no import into an optional module, and no cycle, beyond the record`, () => {
    const state = measure(name);
    assert.deepEqual(state.unowned, [], `nobody owns these entries of ${TREES[name].modules}/: name them after a module of the catalog, or give them an owner in CLIENT_OWNERS`);
    const { worse, gained } = compare(state, record()[name]);
    assert.deepEqual(worse, [], `go through a service, an event, a slot or a shared contract instead of the module's own files. Do not add to module-boundaries.json:${lines(worse)}`);
    assert.deepEqual(gained, [], `well done: take these out of scripts/module-boundaries.json so that they cannot come back:${lines(gained)}`);
  });
}

test('the record holds each entry once', () => {
  for (const [name, { imports, cycles }] of Object.entries(record())) {
    assert.equal(new Set(imports).size, imports.length, `${name}: an import is recorded twice`);
    const files = cycles.flat();
    assert.equal(new Set(files).size, files.length, `${name}: a file is in two recorded cycles`);
  }
});

test('every form of import is read, and only those that run at load tie a cycle', () => {
  const read = (text) => references(text).map((r) => `${r.specifier}:${r.loads}`);
  assert.deepEqual(read("import './a'; import b from './b'; import { type C, d } from './c'; export * from './e'; export { f } from './f';"),
    ['./a:true', './b:true', './c:true', './e:true', './f:true']);
  assert.deepEqual(read("import type { A } from './a'; import { type B } from './b'; export type { C } from './c'; type D = import('./d').D;"),
    ['./a:false', './b:false', './c:false', './d:false']);
  assert.deepEqual(read("const a = await import('./a'); const b = require('./b');"), ['./a:false', './b:false']);
  assert.deepEqual(read("// import './a'\nconst s = \"import './b'\";"), []);
});

test('cycles are found whole, and a chain is not one', () => {
  assert.deepEqual(cyclesOf(['a', 'b', 'c'], [['a', 'b'], ['b', 'c']]), []);
  assert.deepEqual(cyclesOf(['a', 'b', 'c', 'd', 'e', 'f'], [['a', 'b'], ['b', 'c'], ['c', 'a'], ['c', 'd'], ['d', 'e'], ['e', 'd'], ['f', 'a']]),
    [['a', 'b', 'c'], ['d', 'e']]);
  // Deeper than the call stack of a recursive walk.
  const deep = Array.from({ length: 50_000 }, (_, i) => `f${i}`);
  assert.equal(cyclesOf(deep, deep.map((f, i) => [f, deep[(i + 1) % deep.length]]))[0].length, deep.length);
});

test('an added import or a larger cycle is worse, a removed one is a gain', () => {
  const recorded = { imports: ['x -> m'], cycles: [['a', 'b', 'c', 'd']] };
  assert.deepEqual(compare({ imports: ['x -> m'], cycles: [['a', 'b', 'c', 'd']] }, recorded), { worse: [], gained: [] });
  assert.deepEqual(compare({ imports: ['x -> m', 'y -> m'], cycles: [['a', 'b', 'c', 'd', 'e']] }, recorded),
    { worse: ['new import: y -> m', 'a recorded cycle now also holds: e'], gained: [] });
  assert.deepEqual(compare({ imports: ['x -> m'], cycles: [['a', 'b', 'c', 'd'], ['y', 'z']] }, recorded).worse, ['new cycle: y, z']);
  const better = compare({ imports: [], cycles: [['a', 'b']] }, recorded);
  assert.deepEqual(better.worse, []);
  assert.deepEqual(better.gained, ['import gone: x -> m', 'cycle of 4 files, now 2, without: c, d']);
  // Cut in two: nothing left the cycle, yet the record must follow.
  assert.equal(compare({ imports: ['x -> m'], cycles: [['a', 'b'], ['c', 'd']] }, recorded).gained.length, 1);
});

test('the rule, on a small repository', () => {
  const root = mkdtempSync(join(tmpdir(), 'timon-boundaries-'));
  const put = (path, text) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  };
  try {
    put('orchestrator/src/kernel/catalog.ts', [
      "  { id: '@timon/agents', name: './plugins-bundled/agents/index.js', tier: 'core' },",
      "  { id: '@timon/kanban', name: './plugins-bundled/kanban/index.js', tier: 'std' },",
      "  { id: '@timon/tts', name: './plugins-bundled/tts/index.js', tier: 'opt' },",
    ].join('\n'));
    assert.deepEqual([...moduleTiers(root)], [['agents', 'core'], ['kanban', 'std'], ['tts', 'opt']]);

    put('orchestrator/src/wake.ts', "import '../src/plugins-bundled/agents/index.js';\nimport type { K } from './plugins-bundled/kanban/index.js';");
    put('orchestrator/src/wake.test.ts', "import './plugins-bundled/tts/index.js';");
    put('orchestrator/src/plugins-bundled/agents/index.ts', "const t = () => import('../tts/index.js');");
    put('orchestrator/src/plugins-bundled/kanban/index.ts', "import './board.js';\nimport '../tts/index.js';");
    put('orchestrator/src/plugins-bundled/kanban/board.ts', "import './index.js';");
    put('orchestrator/src/plugins-bundled/tts/index.ts', 'export {};');
    assert.deepEqual(measure('daemon', root), {
      imports: [
        'plugins-bundled/agents/index.ts -> plugins-bundled/tts/index.ts',
        'plugins-bundled/kanban/index.ts -> plugins-bundled/tts/index.ts',
        'wake.ts -> plugins-bundled/kanban/index.ts',
      ],
      cycles: [['plugins-bundled/kanban/board.ts', 'plugins-bundled/kanban/index.ts']],
      unowned: [],
    });

    put('app/src/plugins-client/index.ts', "import './kanban';\nimport './stray';");
    put('app/src/plugins-client/kanban.tsx', "import './kanban/board';\nimport './types';");
    put('app/src/plugins-client/kanban/board.tsx', 'export {};');
    put('app/src/plugins-client/types.ts', 'export {};');
    put('app/src/plugins-client/stray.ts', 'export {};');
    put('app/src/lib/kit.ts', "export * from '@/plugins-client/kanban/board';");
    assert.deepEqual(measure('app', root), {
      imports: ['lib/kit.ts -> plugins-client/kanban/board.tsx'],
      cycles: [],
      unowned: ['stray'],
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
