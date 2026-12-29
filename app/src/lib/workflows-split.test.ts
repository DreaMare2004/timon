/**
 * The workflow gallery and the builder are two separate loads: opening the
 * list must not fetch the builder's code (canvas, palette, settings, design
 * chat), and a direct link to a workflow still opens its builder.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';

const ROOT = resolve(process.cwd(), '..', 'plugins', 'workflows');
const read = (file: string) => readFileSync(file, 'utf8');

/** Files reached from `entry` through static imports and re-exports, within the package. */
function staticClosure(entry: string): Set<string> {
  const seen = new Set<string>();
  const queue = [entry];
  while (queue.length > 0) {
    const file = queue.pop()!;
    if (seen.has(file)) continue;
    seen.add(file);
    const source = read(file);
    for (const match of source.matchAll(/^\s*(?:import|export)\s+(?!type\s)[\s\S]*?\bfrom\s+['"](\.[^'"]+)['"]/gm)) {
      const base = resolve(dirname(file), match[1]!.replace(/\.js$/, ''));
      const found = ['.tsx', '.ts'].map((ext) => base + ext).find((candidate) => { try { read(candidate); return true; } catch { return false; } });
      if (found) queue.push(found);
    }
  }
  return seen;
}

test('the entry still routes the gallery, a workflow, its runs and a trace to their views', () => {
  const entry = read(join(ROOT, 'src', 'client.tsx'));
  assert.match(entry, /route: '\/workflows',\s+Component: scopedToPackage\(PLUGIN, WorkflowsPage\)/);
  assert.match(entry, /registerProductPage\(ctx, \{ route: '\/workflows\/\*', Component: scopedToPackage\(PLUGIN, WorkflowRoutePage\) \}\)/);
  assert.match(entry, /registerProductPage\(ctx, \{ route: '\/trace\/\*', Component: scopedToPackage\(PLUGIN, TraceRoutePage\) \}\)/);
  // A direct link to a workflow opens its builder, one instance per workflow (its draft stays its own).
  assert.match(entry, /return <WorkflowBuilder key=\{parts\[1\] \?\? ''\} slug=\{parts\[1\] \?\? ''\} \/>;/);
  assert.match(entry, /parts\[2\] === 'runs' && parts\[3\]\) return <WorkflowRunPage/);
});

test('the builder is loaded on its own, never with the gallery', () => {
  const entry = read(join(ROOT, 'src', 'client.tsx'));
  assert.match(entry, /const WorkflowBuilder = onDemand<.*>\(\(\) => import\('\.\/builder\.js'\)/);
  assert.match(entry, /const WorkflowsPage = onDemand<.*>\(\(\) => import\('\.\/page\.js'\)/);
  const gallery = staticClosure(join(ROOT, 'src', 'page.tsx'));
  for (const heavy of ['builder.tsx', 'workflow-canvas.tsx', 'palette.tsx', 'node-settings.tsx', 'architect-chat.tsx', 'workspace.tsx']) {
    assert.ok(![...gallery].some((file) => file.endsWith(join('src', heavy))), `the gallery pulls ${heavy} in`);
  }
});

test('as shipped, neither the entry nor the gallery loads the canvas library', () => {
  const lib = join(ROOT, 'lib');
  const page = readdirSync(lib).find((name) => /^client-page-.*\.js$/.test(name));
  assert.ok(page, 'the gallery is a part of its own');
  const seen = new Set<string>();
  const queue = ['client.js', page];
  while (queue.length > 0) {
    const file = queue.pop()!;
    if (seen.has(file)) continue;
    seen.add(file);
    for (const match of read(join(lib, file)).matchAll(/^(?:import\s+|import [^;]*?|\} )from "\/api\/ui\/plugin-bundles\/workflows\/([^"]+)";$/gm)) queue.push(match[1]!);
  }
  assert.ok(seen.size > 2, 'the parts they share are followed');
  for (const file of seen) assert.doesNotMatch(read(join(lib, file)), /react-flow__renderer/, file);
  assert.ok(readdirSync(lib).some((file) => file.endsWith('.js') && read(join(lib, file)).includes('react-flow__renderer')), 'the canvas library is in a part');
});
