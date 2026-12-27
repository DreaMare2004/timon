'use client';

import dynamic from 'next/dynamic';
import { MCP_FEATURED_SLOT } from '@/lib/mcp-tab-context';
import type { BundledClientPlugin } from './types';

// Loaded on demand (docs/BUNDLE-SIZE.md): only the Connectors space pays for it.
const RemoteAccessSection = dynamic(() => import('./mcp-remote-access/remote-access-section').then((m) => m.RemoteAccessSection), { ssr: false });

/**
 * Client half of the MCP endpoint and its OAuth server, which the daemon
 * serves from its core transport (`@timon/http`, `orchestrator/src/remote-mcp/`):
 * the address an outside AI app is given, in the Connectors space after the
 * official connectors (order 10) and the Google one (20): connecting Timon
 * elsewhere is the other direction. A plugin may add its own section next to
 * it, or take the slot's place, like any `mcp.featured` occupant.
 */
export const remoteAccessClient: BundledClientPlugin = {
  module: '@timon/http',
  apply(ctx) {
    // Off (the default), the section is the button that turns it on. A daemon
    // that says nothing of it is too old to have the feature.
    if (typeof ctx.caps?.remoteMcp !== 'boolean') return;
    ctx.register({ slot: MCP_FEATURED_SLOT, order: 30 }, RemoteAccessSection);
  },
};
