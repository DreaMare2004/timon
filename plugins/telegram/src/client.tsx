/** Its settings: the words of its own credentials, the rest comes with the kit. */
import type { ClientContext } from '@timon/system';
import css from 'timon:styles';
import { registerMessagingSettings } from '../../../packages/messaging-kit/src/client/index.js';
import { t } from './strings.js';

export function apply(ctx: ClientContext): void {
  registerMessagingSettings(ctx, css, () => ({
    pluginId: 'telegram', name: 'Telegram',
    own: { fields: [{ name: 'token', label: t('token'), placeholder: '123456789:AAE…' }], help: { label: t('create'), url: 'https://t.me/BotFather' } },
  }));
}
