import { createTranslator } from '@timon/ui';
import type { MessagingScreens } from '../../../packages/messaging-kit/src/client/index.js';
import { appManifest, mismatch, missing, scopes, wrongApp, wrongBot } from './manifest.js';
import messages from './messages.json';

const t = createTranslator(messages);
const manifest = JSON.stringify(appManifest);

function credentialError(error: string): string | undefined {
  if (error === wrongApp || error === wrongBot) return t('check', { token: error === wrongApp ? 'xapp-' : 'xoxb-' });
  if (error === mismatch) return t('mismatch');
  if (error === 'Enable Slack Socket Mode') return t('enable');
  const scope = ['connections:write', ...scopes].find((item) => error === missing(item));
  return scope ? t('missing', { scope }) : undefined;
}

export function screens(): MessagingScreens {
  return {
    pluginId: 'slack', name: 'Slack', credentialError,
    own: {
      help: {
        // Slack opens the creation with the manifest already in place; the copy is for whoever does it by hand.
        label: t('create'), url: `https://api.slack.com/apps?new_app=1&manifest_json=${encodeURIComponent(manifest)}`,
        template: { label: t('manifest'), value: manifest },
      },
      fields: [
        { name: 'appToken', label: t('app'), placeholder: 'xapp-…' },
        { name: 'botToken', label: t('bot'), placeholder: 'xoxb-…' },
      ],
    },
  };
}
