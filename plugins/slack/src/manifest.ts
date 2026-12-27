// A mention is read from `message.*`, which a thread needs anyway: Slack does not
// say that `app_mention` carries the files, and it would come as a second copy.
export const scopes = [
  'im:history', 'channels:history', 'groups:history',
  'channels:read', 'groups:read', 'users:read', 'chat:write', 'reactions:write', 'files:read', 'files:write',
];

export const appManifest = {
  display_information: { name: 'Timon' },
  features: {
    app_home: { home_tab_enabled: false, messages_tab_enabled: true, messages_tab_read_only_enabled: false },
    bot_user: { display_name: 'Timon', always_online: false },
  },
  oauth_config: { scopes: { bot: scopes } },
  settings: {
    event_subscriptions: { bot_events: ['message.im', 'message.channels', 'message.groups'] },
    interactivity: { is_enabled: true },
    socket_mode_enabled: true,
  },
};

export const wrongApp = 'Check the Slack app token';
export const wrongBot = 'Check the Slack bot token';
export const mismatch = 'The Slack tokens belong to different apps';
export const missing = (scope: string) => `Missing Slack permission: ${scope}`;
