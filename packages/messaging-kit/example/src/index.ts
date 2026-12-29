/** A whole messaging plugin: its platform, and nothing else. This one lives in memory; a real one writes `platform.ts`. */
import { installMessaging } from '../../../../packages/messaging-kit/src/index.js';
import { FakeChat } from '../../../../packages/messaging-kit/testing/fake-chat.js';
import type { PluginContext } from '../../../../packages/sdk/src/index.js';

const chat = new FakeChat({ official: { platform: 'telegram', ownerOf: ({ external, label }) => ({ id: external, name: label }) } });

export function apply(ctx: PluginContext): void { installMessaging(ctx, chat.platform); }
