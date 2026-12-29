/**
 * System area `http`: routes at Timon's own paths. A plugin's routes live under
 * `/api/plugins/<id>`; a feature that became a package keeps the paths its
 * screens, the MCP servers and the desktop already call.
 *
 * Same rule as everywhere: each route declares its authentication. This only
 * mounts them, and refuses a path another module holds.
 */
import express, { type Router } from 'express';
import { WebSocketServer } from 'ws';
import { whenHttpListening } from '../http-ready.js';
import type { UpgradeRoute } from '../kernel/http-service.js';
import type { SystemScope } from './index.js';

export type { UpgradeRoute };

export function open({ root, ctx, pluginId }: SystemScope) {
  const service = () => {
    const http = root.get('http');
    if (!http) throw new Error('service `http` unavailable: the kernel is not mounted');
    return http;
  };
  return {
    /** A router mounted under `prefix`, removed with the package. */
    router: (prefix = '/'): Router => service().routerFor(ctx, `plugin:${pluginId}`, prefix),
    /** A WebSocket route, removed with the package. It declares its authentication (`auth`) like any other. */
    upgrade: (route: UpgradeRoute): void => service().upgradeFor(ctx, route),
    /** Runs once the daemon answers requests, at once when it already does. Returns the way out. */
    whenListening: whenHttpListening,
    /** Reads a body as text, whatever type it claims, up to `limit`. */
    textBody: (limit: string | number) => express.text({ type: '*/*', limit }),
    /** Reads a body as bytes, whatever type it claims, up to `limit`; a compressed one is refused. */
    rawBody: (limit: string | number) => express.raw({ type: () => true, limit, inflate: false }),
    WebSocketServer,
  };
}
