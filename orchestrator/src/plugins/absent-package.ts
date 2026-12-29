/**
 * What the daemon answers on a route of a shipped package that is not running.
 *
 * An unloaded package takes its routes with it, and Express then says "Cannot
 * GET /api/…" in HTML: a dead end for `timon` and for the tools of the agents.
 * This says which plugin serves the route and how to bring it back. One place
 * for every caller: the CLI and the MCP toolset print a refusal as they receive it.
 *
 * The routes are read in the daemon half of the shipped copies, which stay on
 * disk whatever the person switched off: there is no list to keep. Only a
 * request that nothing answered comes here, so a mounted route keeps its own
 * 404 ("task not found").
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { RequestHandler } from 'express';
import { apiError } from '../api-error.js';
import { resolveBuiltins, type ResolvedBuiltin } from './builtin.js';
import type { PluginStatus } from './loader.js';
import { readManifest } from './manifest.js';
import { removedBuiltins } from './removed-builtins.js';

/** A route as the package registers it: `app.get("/api/tasks/:id", …)`, whatever the quotes of the build. */
const REGISTRATION = /\.(get|post|put|patch|delete)\(\s*(["'`])(\/api\/[^"'`$]+)\2/g;

type ShippedRoute = { method: string; path: string; segments: string[] };
type ShippedPackage = { id: string; label: string; routes: ShippedRoute[] };

const segmentsOf = (path: string): string[] => path.split('/').filter(Boolean);

/** The routes one shipped copy registers; none for a package without a daemon half. */
export function shippedRoutes(dir: string): ShippedRoute[] {
  let code: string;
  try { code = readFileSync(join(dir, 'lib', 'index.js'), 'utf8'); } catch { return []; }
  return [...code.matchAll(REGISTRATION)].map(([, method, , path]) => ({ method: method!.toUpperCase(), path: path!, segments: segmentsOf(path!) }));
}

function readPackages(builtins: readonly ResolvedBuiltin[]): ShippedPackage[] {
  return builtins.flatMap(({ dir }) => {
    const routes = shippedRoutes(dir);
    if (routes.length === 0) return [];
    try {
      const read = readManifest(JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')));
      return read.ok ? [{ id: read.manifest.id, label: read.manifest.label ?? read.manifest.id, routes }] : [];
    } catch {
      return [];
    }
  });
}

const serves = (route: ShippedRoute, method: string, asked: readonly string[]): boolean => route.method === method
  && route.segments.length === asked.length
  && route.segments.every((segment, i) => segment.startsWith(':') || segment === asked[i]);

export type AbsentPackageOptions = {
  /** What the plugin loader says of each plugin, `null` while there is no loader. */
  records: () => readonly Pick<PluginStatus, 'id' | 'state' | 'reason'>[] | null;
  /** Injected by tests. */
  builtins?: () => readonly ResolvedBuiltin[];
  config?: string;
};

export function absentPackageAnswer({ records, builtins = resolveBuiltins, config }: AbsentPackageOptions): RequestHandler {
  // Read on the first request nobody answered, then kept: the shipped copies do not change under a running daemon.
  let shipped: { builtins: readonly ResolvedBuiltin[]; packages: ShippedPackage[] } | null = null;
  return (req, res, next) => {
    const known = req.path.startsWith('/api/') ? records() : null;
    if (known === null) return next();
    if (shipped === null) {
      const list = builtins();
      shipped = { builtins: list, packages: readPackages(list) };
    }
    const asked = segmentsOf(req.path);
    const owner = shipped.packages.find((entry) => entry.routes.some((route) => serves(route, req.method, asked)));
    if (!owner) return next();
    const { id, label } = owner;
    const record = known.find((entry) => entry.id === id);
    if (record?.state === 'active') return next();
    const said = (state: string, sentence: string) => {
      res.status(404).json({ ...apiError('module_unavailable', `The ${label} plugin ${sentence}`), plugin: id, state });
    };
    if (record?.state === 'disabled') return said('disabled', `is turned off. Turn it on with \`timon plugin enable ${id}\`.`);
    if (!record && removedBuiltins({ ...(config ? { config } : {}), builtins: shipped.builtins }).some((entry) => entry.id === id)) {
      return said('removed', `is not installed. Put it back with \`timon plugin restore ${id}\`.`);
    }
    said('stopped', `is not running${record?.reason ? ` (${record.reason})` : ''}. See why with \`timon plugin list\`.`);
  };
}
