/** The chat's Files card. The tree is the app's (`AgentFiles`): its files open, and are dragged, into the app's own viewer. */
import { createElement } from 'react';
import { AgentFiles, useChatProject, whileZoneVisible, type ClientContext } from '@timon/system';
import { t } from './strings.js';

const PICTO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3.5H7.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8z"/><path d="M14 3.5V8h4.5"/><path d="M9 12.5h6M9 16h4"/></svg>';

function FilesCard() {
  const chat = useChatProject();
  return chat && <AgentFiles agentId={chat.agentId} />;
}

export function apply(ctx: ClientContext): void {
  ctx.effect(() => whileZoneVisible('chat.panel.files', () => ctx.slots.register({
    slot: 'chat.left.widget',
    key: 'Files',
    widget: {
      title: t('widget.title'), description: t('widget.description'), icon: PICTO,
      // The places a person gave the card while it was a module, then part of others.
      formerIds: ['plugin:@timon/files-widget:Files', 'plugin:@timon/kanban-code:Files', 'plugin:@timon/agents:Files'],
    },
  }, FilesCard)));
}
