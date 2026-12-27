/** Its settings: only the Timon app, so nothing to type, and a link to open on a phone. */
import type { ClientContext } from '@timon/system';
import css from 'timon:styles';
import { registerMessagingSettings } from '../../../packages/messaging-kit/src/client/index.js';
import { QrImage } from './qr-image.js';
import { t } from './strings.js';

export function apply(ctx: ClientContext): void {
  registerMessagingSettings(ctx, css, () => ({
    pluginId: 'whatsapp', name: 'WhatsApp',
    official: { notice: [t('path'), t('countries')], scan: QrImage, silent: t('silent') },
    directOnly: { posts: t('posts') },
  }));
}
