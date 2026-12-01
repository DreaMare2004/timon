'use client';

/**
 * Client half of the official ACP provider (`provider-acp`: opencode, Hermes,
 * Antigravity): the sections its provider pages add to the common ones.
 *
 * Like `provider-claude.tsx`, the plugin has no browser half of its own: its
 * sections ship with the app, registered under the plugin's id, so the page
 * paints them only on the pages of the providers it brings
 * (`provider-sections.ts`). A section that concerns one of its agents checks
 * the page's provider itself.
 */
import { PROVIDER_SECTION_SLOT, PROVIDER_SECTION_ORDER } from '@/components/provider-page/provider-sections';
import { AntigravityQuotaPanel } from './backends/antigravity-quota';
import type { BundledClientPlugin } from './types';

export const providerAcpClient: BundledClientPlugin = {
  module: 'provider-acp',
  apply(ctx) {
    // Its own settings: right after the common own-settings section, last on the page.
    ctx.register({ slot: PROVIDER_SECTION_SLOT, order: PROVIDER_SECTION_ORDER.settings + 50 }, AntigravityQuotaPanel);
  },
};
