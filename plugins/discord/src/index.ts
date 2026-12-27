import type { PluginContext } from '../../../packages/sdk/src/index.js';
import { installMessaging, type MessagingPlatform } from '../../../packages/messaging-kit/src/index.js';
import { checked, openDiscord } from './gateway.js';
import { identify } from './rest.js';

export const discord: MessagingPlatform = {
  own: {
    secrets: ['token'], open: openDiscord,
    async identify(input) {
      const bot = await identify(input);
      checked(input.secrets.token!);
      return bot;
    },
  },
  // A guild installation alone says nothing about who can run an agent.
  official: { platform: 'discord', ownerOf: () => null },
};

export function apply(ctx: PluginContext): void {
  installMessaging(ctx, discord);
}
