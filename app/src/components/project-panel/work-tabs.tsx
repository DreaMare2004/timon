'use client';

/**
 * The Agents tab of a project's panel: its agents, one row each, with the
 * way to their conversation. Git and Services are the project's state lines
 * (`signal-tab.tsx`).
 */

import type { ReactElement } from 'react';
import { MessageSquare } from 'lucide-react';
import { AgentAvatar, agentIdentity } from '@/components/agent-avatar';
import { STATE_VISUALS } from '@/lib/agent-state';
import { chatHref } from '@/lib/chat-island-params';
import { t } from '@/lib/i18n';
import { resolveRole } from '@/lib/roles';
import { ChatAction, PanelRow, PanelSection } from './panel-rows';
import type { ProjectTabProps } from './project-tabs';

export function AgentsTab({ project, data, onClose }: ProjectTabProps): ReactElement {
  const states = new Map(data.missions.map((m) => [m.name, m.state]));
  return (
    <PanelSection title={t('projectPanel.agents')}>
      {data.agents.length ? data.agents.map((agent) => {
        const identity = agentIdentity(agent, project ? { color: project.color || null, icon: project.icon || null } : null);
        const lead = agent.role === 'orchestrator' || agent.orchestrator === true;
        const role = lead ? t('projectPanel.orchestrator') : resolveRole(agent.role)?.label ?? t('projectPanel.noRole');
        const state = states.get(agent.name);
        return (
          <PanelRow
            key={agent.name}
            data-project-agent={agent.name}
            leading={<AgentAvatar identity={identity} size="md" live={false} />}
            title={<span className="truncate">{identity.label}</span>}
            status={(
              <span className="flex min-w-0 items-center gap-1.5">
                {state && <span aria-hidden className="size-1.5 shrink-0 rounded-full" style={{ background: STATE_VISUALS[state].colorVar }} />}
                <span className="truncate">{role} · {state ? t(STATE_VISUALS[state].labelKey) : t('projectPanel.idle')}</span>
              </span>
            )}
            action={(
              <ChatAction href={chatHref(agent.name)} label={t('projectPanel.openChat', { name: identity.label })} onOpen={onClose}>
                <MessageSquare aria-hidden />
              </ChatAction>
            )}
          />
        );
      }) : (
        <PanelRow title={<span className="font-normal text-muted-foreground">{t('projectPanel.noAgent')}</span>} />
      )}
    </PanelSection>
  );
}
