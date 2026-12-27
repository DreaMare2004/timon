/** Its settings: the words of its own credential, the rest comes with the kit. */
import type { ClientContext } from '@timon/system';
import { createTranslator } from '@timon/ui';
import css from 'timon:styles';
import { registerMessagingSettings } from '../../../packages/messaging-kit/src/client/index.js';
import messages from './messages.json';

const t = createTranslator(messages);

export function apply(ctx: ClientContext): void {
  registerMessagingSettings(ctx, css, () => ({
    pluginId: 'discord', name: 'Discord', botLink: t('invite'),
    own: { fields: [{ name: 'token', label: t('token') }], help: { label: t('create'), url: 'https://discord.com/developers/applications' } },
  }));
}
