/** Its settings: the words of its own credentials, the rest comes with the kit. */
import type { ClientContext } from '@timon/system';
import css from 'timon:styles';
import { registerMessagingSettings } from '../../../../packages/messaging-kit/src/client/index.js';

export function apply(ctx: ClientContext): void {
  registerMessagingSettings(ctx, css, () => ({
    pluginId: 'messaging-example', name: 'Telegram',
    own: { fields: [{ name: 'token', label: 'Bot token', placeholder: '123456:ABC…' }], help: { label: 'Create a bot', url: 'https://chat.example.test/bots' } },
  }));
}
