'use client';

import dynamic from 'next/dynamic';
import { CHROME_EXTENSION_MODULE } from '@/lib/chrome-extension/pairing';
import type { BundledClientPlugin } from './types';

// Loaded on demand (docs/BUNDLE-SIZE.md): only the settings dialog shows it.
const ChromeExtensionSettings = dynamic(() => import('./chrome-extension/settings').then((m) => m.ChromeExtensionSettings), { ssr: false });

/** Client half of `@timon/chrome-extension`: the pane that authorizes the Chrome side panel and lists its tokens. */
export const chromeExtensionClient: BundledClientPlugin = {
  module: CHROME_EXTENSION_MODULE,
  apply(ctx) {
    ctx.register({ slot: 'settings.section' }, ChromeExtensionSettings);
  },
};
