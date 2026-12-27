#!/usr/bin/env node
/**
 * Builds a package signed by Timon: `src/index.ts` → `lib/index.js` (the daemon
 * half) and `src/client.tsx` → `lib/client.js` (the browser half, its strings
 * and its styles inside). The result is committed: a package is installed as it
 * is, without a build.
 *
 *   node scripts/build-package.mjs plugins/<name>          # writes lib/
 *   node scripts/build-package.mjs plugins/<name> --check  # fails when lib/ is not the build of src/
 *
 * Styles: the app compiles only the utility classes its own sources use, so a
 * package brings those it uses, compiled with the app's theme (Tailwind and
 * PostCSS come from app/, esbuild too: no dependency of its own). `src/client.tsx`
 * reads them as `import css from 'timon:styles'` and hands them to
 * `installPackageStyles`, which puts them before the app's sheet.
 *
 * Each rule applies inside the package only (`scopedToPackage`): under the node
 * that carries its id, and on that node itself, which a dialog or a menu painted
 * in the body is (`app/src/lib/plugin-host/package-scope.ts`). A plain rule
 * weighs what the app's weighs, so the app wins inside its own components; a
 * rule under a media query weighs more, or the app's plain `grid-cols-1` would
 * beat the package's `md:grid-cols-7`. The two places are two selectors, on an
 * attribute named after the package: as one `:where(scope, scope *)`, every
 * element of the page walked its ancestors for every rule of every package.
 *
 * A heavy screen is loaded on demand: `lazy(() => import('./page.js'))` puts it
 * in a file of its own, `lib/client-page-<hash>.js`, which the browser asks for
 * when the screen opens. The hash is of its content, and `client.js` names it:
 * a new version is a new address (`orchestrator/src/plugins/bundles.ts`). A
 * `.css` file is imported as text.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const fromApp = createRequire(join(ROOT, 'app', 'package.json'));

/** What the platform serves: never bundled. */
const PLATFORM = ['react', 'react-dom', '@timon/ui', '@timon/api', '@timon/theme', '@timon/navigate', '@timon/system'];

/** Libraries of the app a package may bundle, the parts it uses only. */
const FROM_APP = ['lucide-react', 'three', 'd3-force-3d', '@xterm/xterm', '@xterm/addon-fit', '@xyflow/react'];

/**
 * React as a bundled library asks for it, over the one React the platform
 * serves: that one has no `react/jsx-runtime`, and a CommonJS file cannot
 * `require` a module the browser fetches.
 */
const REACT_FOR_LIBRARIES = {
  name: 'react-for-libraries',
  setup(b) {
    b.onResolve({ filter: /^react\/jsx-runtime$/ }, () => ({ path: 'jsx-runtime', namespace: 'react-for-libraries' }));
    b.onResolve({ filter: /^react$/ }, ({ kind }) => (kind === 'require-call' ? { path: 'react', namespace: 'react-for-libraries' } : null));
    b.onLoad({ filter: /^jsx-runtime$/, namespace: 'react-for-libraries' }, () => ({ contents: [
      `import { createElement, Fragment } from 'react';`,
      `export { Fragment };`,
      `export const jsx = (type, props, key) => createElement(type, key === undefined ? props : { ...props, key });`,
      `export const jsxs = jsx;`,
    ].join('\n') }));
    b.onLoad({ filter: /^react$/, namespace: 'react-for-libraries' }, () => ({ contents: [
      `import React from 'react';`,
      `export const { useDebugValue, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } = React;`,
    ].join('\n') }));
  },
};

/** How the browser half is compiled. */
const BROWSER = {
  platform: 'browser', external: PLATFORM,
  define: { 'process.env.NODE_ENV': '"production"' },
  jsx: 'transform', jsxFactory: 'createElement', jsxFragment: 'Fragment',
  loader: { '.css': 'text' },
  alias: Object.fromEntries(FROM_APP.map((name) => [name, join(ROOT, 'app', 'node_modules', name)])),
};

/** What a part loaded on demand is called in `lib/`; the daemon serves these names only. */
const isPart = (name) => /^client-.+-[A-Z0-9]{8}\.js$/.test(name);

/** Tailwind reads its config through a bundle: the file is TypeScript. */
async function tailwindConfig() {
  const { build } = fromApp('esbuild');
  const { outputFiles } = await build({
    entryPoints: [join(ROOT, 'app', 'tailwind.config.ts')], bundle: true, write: false, platform: 'node', format: 'cjs', packages: 'external', logLevel: 'silent',
  });
  const module = { exports: {} };
  new Function('module', 'exports', 'require', outputFiles[0].text)(module, module.exports, fromApp);
  return module.exports.default ?? module.exports;
}

/**
 * The packages whose sources this one compiles into itself: their classes are its own too. Another
 * plugin (`'../../<name>/src/…'`) or a shared package (`'../../../packages/<name>/src/…'`).
 */
function borrowed(dir) {
  const sources = readdirSync(join(dir, 'src')).filter((name) => /\.tsx?$/.test(name)).map((name) => readFileSync(join(dir, 'src', name), 'utf8'));
  return [...new Set(sources.flatMap((text) => [
    ...[...text.matchAll(/'\.\.\/\.\.\/([\w-]+)\/src\//g)].map((match) => join(dir, '..', match[1])),
    ...[...text.matchAll(/'(?:\.\.\/)+packages\/([\w-]+)\/src\//g)].map((match) => join(ROOT, 'packages', match[1])),
  ]))].sort();
}

export async function packageStyles(dir, id) {
  const postcss = fromApp('postcss');
  const tailwind = fromApp('tailwindcss');
  const scope = `[data-timon-in-${id}]`;
  const config = await tailwindConfig();
  const content = [dir, ...borrowed(dir)].map((source) => join(source, 'src').split('\\').join('/') + '/**/*.{ts,tsx}');
  const { root } = await postcss([tailwind({ ...config, content, important: scope })]).process('@tailwind utilities;', { from: undefined });
  const underMedia = (rule) => {
    for (let node = rule.parent; node && node.type !== 'root'; node = node.parent) if (node.type === 'atrule' && node.name === 'media') return true;
    return false;
  };
  root.walkRules((rule) => {
    if (rule.parent?.type === 'atrule' && /keyframes$/.test(rule.parent.name)) return;
    // The defaults of the `--tw-*` variables: the app's sheet already lays them on every element.
    if (!rule.selector.includes(scope)) { rule.remove(); return; }
    const inside = `${underMedia(rule) ? ':is' : ':where'}(${scope})`;
    rule.selectors = rule.selectors.flatMap((selector) => [selector.replace(`${scope} `, `${inside} `), selector.replace(`${scope} `, inside)]);
  });
  root.walkComments((comment) => { comment.remove(); });
  return root.toString().split('\n').map((line) => line.trim()).filter(Boolean).join('\n');
}

/** Output path, relative to the package → content. */
export async function buildPackage(dir) {
  const { build } = fromApp('esbuild');
  const { timon } = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  const outputs = {};
  // Same bytes from any folder: esbuild names each source by its path from here, links not followed.
  const common = { absWorkingDir: dir, bundle: true, write: false, format: 'esm', target: 'es2022', charset: 'utf8', logLevel: 'silent', legalComments: 'none', preserveSymlinks: true };
  if (existsSync(join(dir, 'src', 'index.ts'))) {
    const { outputFiles } = await build({ ...common, entryPoints: ['src/index.ts'], platform: 'node' });
    outputs['lib/index.js'] = outputFiles[0].text;
  }
  if (existsSync(join(dir, 'src', 'client.tsx'))) {
    const styles = {
      name: 'timon-styles',
      setup(b) {
        b.onResolve({ filter: /^timon:styles$/ }, () => ({ path: 'styles', namespace: 'timon' }));
        b.onLoad({ filter: /.*/, namespace: 'timon' }, async () => ({ contents: await packageStyles(dir, timon.id), loader: 'text' }));
      },
    };
    const { outputFiles } = await build({
      ...common, entryPoints: ['src/client.tsx'], outdir: 'lib', splitting: true, chunkNames: 'client-[name]-[hash]',
      // An address and not a relative path: `client.js` is itself served under `/<id>?rev=…`.
      publicPath: `/api/ui/plugin-bundles/${timon.id}`,
      ...BROWSER, plugins: [REACT_FOR_LIBRARIES, styles],
    });
    for (const file of outputFiles) outputs[`lib/${basename(file.path)}`] = file.text;
  }
  return outputs;
}

/** Exports of the browser half's files (`entry`, one statement a line) in one module, compiled as the package is but without its styles, for a test of what its screens are made of. */
export async function buildSources(dir, entry) {
  const { build } = fromApp('esbuild');
  const noStyles = {
    name: 'no-styles',
    setup(b) {
      b.onResolve({ filter: /^timon:styles$/ }, () => ({ path: 'styles', namespace: 'timon' }));
      b.onLoad({ filter: /.*/, namespace: 'timon' }, () => ({ contents: '', loader: 'text' }));
    },
  };
  const { outputFiles } = await build({
    absWorkingDir: dir, bundle: true, write: false, format: 'esm', target: 'es2022', charset: 'utf8', logLevel: 'silent',
    stdin: { contents: entry.join('\n'), resolveDir: dir, loader: 'ts' },
    ...BROWSER, plugins: [REACT_FOR_LIBRARIES, noStyles],
  });
  return outputFiles[0].text;
}

/** The parts of an earlier build, that this one no longer writes. */
function leftOver(dir, outputs) {
  const lib = join(dir, 'lib');
  if (!existsSync(lib)) return [];
  return readdirSync(lib).filter((name) => isPart(name) && !(`lib/${name}` in outputs)).map((name) => `lib/${name}`);
}

/** The outputs whose committed file is not what `src/` builds. */
export async function staleOutputs(dir) {
  const outputs = await buildPackage(dir);
  const stale = leftOver(dir, outputs);
  for (const [file, text] of Object.entries(outputs)) {
    const path = join(dir, file);
    // Git may check a text file out with CRLF.
    if (!existsSync(path) || readFileSync(path, 'utf8').replaceAll('\r\n', '\n') !== text) stale.push(file);
  }
  return stale;
}

async function main([folder, flag]) {
  if (!folder || (flag !== undefined && flag !== '--check')) {
    process.stderr.write('usage: node scripts/build-package.mjs plugins/<name> [--check]\n');
    process.exit(64);
  }
  const dir = resolve(folder);
  if (flag === '--check') {
    const stale = await staleOutputs(dir);
    if (stale.length) { process.stderr.write(`not the build of src/: ${stale.join(', ')}\n`); process.exit(1); }
    return;
  }
  const outputs = await buildPackage(dir);
  for (const file of leftOver(dir, outputs)) rmSync(join(dir, file));
  for (const [file, text] of Object.entries(outputs)) {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), text);
    process.stdout.write(`${file}  ${Math.round(text.length / 1024)} kB\n`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(process.argv.slice(2));
