'use client';

import dynamic from 'next/dynamic';
import { CHROME_EXTENSION_MODULE } from '@/lib/chrome-extension/pairing';
import type { BundledClientPlugin } from './types';
import { registerWidget } from './widget';
import { t } from '@/lib/i18n';
import { widgetPicto } from './widget-pictos';

// Loaded on demand (docs/BUNDLE-SIZE.md): only the settings dialog shows it.
const ConnectChromeCard = dynamic(() => import('./chrome-extension/connect-chrome').then((m) => m.ConnectChromeCard), { ssr: false });
const ChromeExtensionSettings = dynamic(() => import('./chrome-extension/settings').then((m) => m.ChromeExtensionSettings), { ssr: false });

function ConnectChromeCardWidget() { return <ConnectChromeCard />; }

/** Client half of `@timon/chrome-extension`: the pane that authorizes the Chrome side panel and lists its tokens. */
export const chromeExtensionClient: BundledClientPlugin = {
  module: CHROME_EXTENSION_MODULE,
  apply(ctx) {
    ctx.register({ slot: 'settings.section' }, ChromeExtensionSettings);
    // The home's card while no Chrome profile is connected (it disappears by itself once one is).
    registerWidget(ctx, { key: 'connect', widget: { title: t('chromeExtension.connect.card.title'), icon: widgetPicto('chrome'), description: t('chromeExtension.connect.card.body'), zone: 'gauche', height: 220, minHeight: 150 }, Component: ConnectChromeCardWidget });
  },
};
