'use client';

/**
 * The client halves shipped with the app, in no particular order: what a
 * module puts on screen is ranked by the slot entry itself (`order`), never
 * by its position in this table.
 */

import type { BundledClientPlugin } from './types';
import { uiLayoutClient } from './ui-layout';
import { uiThemeClient } from './ui-theme';
import { coreAgentsClient } from './agents';
import { coreMissionsClient } from './missions';
import { remoteAccessClient } from './mcp-remote-access';
import { coreSettingsClient } from './settings';
import { coreSecretsClient } from './secrets-vault';
import { coreBackendsClient } from './backends';
import { providerClaudeClient } from './provider-claude';
import { providerAcpClient } from './provider-acp';
import { corePluginsClient } from './plugins';
import { marketplaceClient } from './marketplace';
import { localDictationClient } from './local-dictation';
import { filesWidgetClient } from './files-widget';
import { widgetCardIslandClient } from './widget-card-island';
import { updatesClient } from './updates';

export const BUNDLED_CLIENT_PLUGINS: readonly BundledClientPlugin[] = [
  uiThemeClient,
  uiLayoutClient,
  coreAgentsClient,
  coreMissionsClient,
  remoteAccessClient,
  coreSettingsClient,
  coreSecretsClient,
  coreBackendsClient,
  providerClaudeClient,
  providerAcpClient,
  corePluginsClient,
  marketplaceClient,
  localDictationClient,
  filesWidgetClient,
  widgetCardIslandClient,
  updatesClient,
];
