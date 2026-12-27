/**
 * The browser half of a package signed by Timon, from the `lib/client.js` it
 * ships (and the parts it loads on demand), bound to the app's own modules as the platform binds it. Import it
 * once the test's DOM is up. It is handed over in the shape of a bundled half,
 * so a test mounts it with `mountBundledClients`, permissions included.
 */
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { ComponentType } from 'react';
import type { WidgetOptions } from '@/lib/plugin-host/slots';
import type { BundledClientPlugin } from '@/plugins-client/types';

type PackageModule = { apply(ctx: unknown): void | (() => void) };
type Manifest = { timon: { id: string; permissions?: string[]; client: { slots: string[] } } };

const loaded = new Map<string, Promise<BundledClientPlugin>>();

export function packageClient(name: string): Promise<BundledClientPlugin> {
  const known = loaded.get(name);
  if (known) return known;
  const loading = load(name);
  loaded.set(name, loading);
  return loading;
}

type Registered = { slot: string; key?: string; widget?: WidgetOptions; Component: ComponentType };

/** What the package registers, without a slot registry: for a test that paints one of its cards itself. */
export async function packageSurfaces(name: string): Promise<{ surfaces: Registered[]; dispose: () => void }> {
  const surfaces: Registered[] = [];
  const leave: Array<() => void> = [];
  const client = await packageClient(name);
  client.apply({
    register: (options: Omit<Registered, 'Component'>, Component: ComponentType) => { surfaces.push({ ...options, Component }); return () => {}; },
    onDispose: (dispose: () => void) => { leave.push(dispose); },
  } as never);
  return { surfaces, dispose: () => { for (const dispose of leave.reverse()) dispose(); } };
}

/** A plugin by its name, or a shared package by its path in the repository (`packages/messaging-kit`). */
const packageDir = (name: string): string => resolve(process.cwd(), '..', ...(name.includes('/') ? name.split('/') : ['plugins', name]));
const manifestOf = (name: string): Manifest['timon'] => (JSON.parse(readFileSync(join(packageDir(name), 'package.json'), 'utf8')) as Manifest).timon;

/** What the platform serves, and the reading of an import from it. */
async function platform(name: string): Promise<{ bind: (code: string) => string }> {
  const { UI_KIT } = await import('@/lib/plugin-host/ui-kit');
  const { Slot, SlotKeyed } = await import('@/lib/plugin-host/render');
  const modules: Record<string, unknown> = {
    react: await import('react'),
    'react-dom': await import('react-dom'),
    '@timon/ui': { ...UI_KIT, Slot, SlotKeyed },
    '@timon/system': await import('@/lib/plugin-host/system-kit'),
  };
  (globalThis as Record<string, unknown>).__timonPackageModules = modules;
  return {
    bind: (code) => code.replace(/^import (\{[^}]*\}|\w+) from "([^"]+)";$/gm, (line: string, names: string, module: string) => {
      if (module.startsWith('./')) return line; // a file of the package itself
      if (!(module in modules)) throw new Error(`${name}: \`${module}\` is not served by the platform`);
      return `const ${names.replace(/ as /g, ': ')} = globalThis.__timonPackageModules[${JSON.stringify(module)}];`;
    }),
  };
}

/** Writes the files as one ES module folder, there until the process ends: a part is read when its screen opens. */
function writeModules(name: string, files: Record<string, string>): string {
  const tmp = mkdtempSync(join(tmpdir(), `timon-package-${name.replaceAll('/', '-')}-`));
  process.once('exit', () => rmSync(tmp, { recursive: true, force: true }));
  writeFileSync(join(tmp, 'package.json'), '{"type":"module"}');
  for (const [file, code] of Object.entries(files)) writeFileSync(join(tmp, file), code);
  return tmp;
}

/** The module of a browser half, in the shape of a bundled one. */
export function asBundled(name: string, module: PackageModule): BundledClientPlugin {
  const timon = manifestOf(name);
  return {
    module: timon.id,
    permissions: timon.permissions as BundledClientPlugin['permissions'],
    apply(ctx) {
      const effect = (setup: () => void | (() => void)) => {
        const leave = setup();
        if (leave) ctx.onDispose(leave);
      };
      const dispose = module.apply({ id: timon.id, slots: { register: ctx.register }, realtime: ctx.realtime, effect });
      if (dispose) ctx.onDispose(dispose);
    },
  };
}

/**
 * Files of a package's `src/`, bundled on the spot into one module and bound
 * like the shipped half: for a test of a piece `lib/client.js` does not
 * export. The styles are left out.
 */
export function packagePart<T>(name: string, files: readonly string[]): Promise<T> {
  return bundleSources<T>(name, files.map((file) => `export * from './src/${file}';`));
}

const sources = new Map<string, Promise<Record<string, unknown>>>();

/** The same, each file by its name, read once: every caller gets the same modules. */
export function packageSources(name: string, files: readonly string[]): Promise<Record<string, unknown>> {
  const known = sources.get(name);
  if (known) return known;
  const bundled = bundleSources<Record<string, unknown>>(name, files.map((file, i) => `export * as file${i} from './src/${file}';`))
    .then((all) => Object.fromEntries(files.map((file, i) => [file, all[`file${i}`]])));
  sources.set(name, bundled);
  return bundled;
}

async function bundleSources<T>(name: string, entry: readonly string[]): Promise<T> {
  const script = pathToFileURL(resolve(process.cwd(), '..', 'scripts', 'build-package.mjs')).href;
  const { buildSources } = await import(script) as { buildSources(dir: string, entry: readonly string[]): Promise<string> };
  const { bind } = await platform(name);
  const tmp = writeModules(name, { 'part.js': bind(await buildSources(packageDir(name), entry)) });
  return await import(pathToFileURL(join(tmp, 'part.js')).href) as T;
}

async function load(name: string): Promise<BundledClientPlugin> {
  const lib = join(packageDir(name), 'lib');
  const { bind } = await platform(name);
  const tmp = writeModules(name, Object.fromEntries(readdirSync(lib).filter((entry) => /^client.*\.js$/.test(entry)).map((file) => [
    file,
    // A part is asked for by its address on the app: here, the file beside this one.
    bind(readFileSync(join(lib, file), 'utf8').replaceAll(`"/api/ui/plugin-bundles/${manifestOf(name).id}/`, '"./')),
  ])));
  return asBundled(name, await import(pathToFileURL(join(tmp, 'client.js')).href) as PackageModule);
}
