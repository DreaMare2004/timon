'use client';

/**
 * The project's overview: its description, what waits for a person (one row
 * per problem its state lines report, its gesture as an icon), the lines
 * themselves (`project.signal`: git, the containers, a plugin's CI…, each
 * with its gestures), then the missions its agents run.
 */

import type { ReactElement } from 'react';
import { CheckCircle2, CircleAlert, MessageSquare, SquareTerminal } from 'lucide-react';
import { AgentAvatar, agentIdentity } from '@/components/agent-avatar';
import { ProjectSignalSlot } from '@/components/project-signal/project-signal';
import { STATE_VISUALS } from '@/lib/agent-state';
import { chatHref } from '@/lib/chat-island-params';
import { t } from '@/lib/i18n';
import { humanAge } from '@/app/agents-grid/types';
import { isAsleep, type ProjectProblem } from '@/app/agents-grid/project-health';
import { ActionError, ChatAction, IconAction, LinkAction, PanelRow, PanelSection, RowGlyph } from './panel-rows';
import type { ProjectTabProps } from './project-tabs';

/** The commands waiting are decided in the conversation of the mission that asked: the project's lead holds it. */
function commandsAction(lead: string | null, onClose: () => void): ReactElement | null {
  return lead ? (
    <ChatAction href={chatHref(lead)} label={t('projectPanel.openConversation')} onOpen={onClose}>
      <MessageSquare aria-hidden />
    </ChatAction>
  ) : null;
}

export function OverviewTab({ slug, project, data, lead, onClose }: ProjectTabProps): ReactElement {
  const speech = project?.speech.trim() ?? '';
  const idle = data.busy !== null;
  const asleep = isAsleep(data.lastActivity || null, Date.now());

  function action(problem: ProjectProblem): ReactElement | null {
    if (problem.key === 'timon:commands') return commandsAction(lead, onClose);
    const gesture = problem.action;
    if (!gesture) return null;
    const tone = problem.tone === 'broken' ? 'alert' : 'warn';
    if (gesture.run) {
      const run = gesture.run;
      return (
        <IconAction label={gesture.refusal ?? gesture.label} tone={tone} disabled={idle || !!gesture.refusal} onClick={() => { void Promise.resolve(run()).catch(() => undefined); }}>
          {problem.icon ?? <CircleAlert aria-hidden />}
        </IconAction>
      );
    }
    if (!gesture.href) return null;
    return /^https?:\/\//i.test(gesture.href) ? (
      <LinkAction href={gesture.href} label={gesture.label}>{problem.icon ?? <CircleAlert aria-hidden />}</LinkAction>
    ) : (
      <ChatAction href={gesture.href} label={gesture.label} onOpen={onClose}>{problem.icon ?? <CircleAlert aria-hidden />}</ChatAction>
    );
  }

  return (
    <div className="flex flex-col gap-5" data-project-panel-overview="">
      <p className={speech ? 'm-0 whitespace-pre-line text-[13px] leading-relaxed text-foreground/90' : 'm-0 text-[13px] text-muted-foreground'}>
        {speech || t('projectPanel.noDescription')}
      </p>

      <PanelSection title={t('projectPanel.todo')}>
        {data.problems.length ? data.problems.map((problem) => (
          <PanelRow
            key={problem.key}
            data-project-problem={problem.key}
            leading={<RowGlyph tone={problem.tone === 'broken' ? 'alert' : 'warn'}>{problem.key === 'timon:commands' ? <SquareTerminal /> : problem.icon ?? <CircleAlert />}</RowGlyph>}
            title={<span className="truncate">{problem.label}</span>}
            action={action(problem)}
          />
        )) : (
          <PanelRow
            leading={<RowGlyph tone="ok"><CheckCircle2 /></RowGlyph>}
            title={t('projectPanel.nothingToDo')}
            status={t('projectPanel.nothingToDoStatus')}
          />
        )}
      </PanelSection>
      <ActionError error={data.error} />

      <PanelSection title={t('projectPanel.status')}>
        <ProjectSignalSlot project={slug} mode="panel" asleep={asleep} />
      </PanelSection>

      <PanelSection title={t('projectPanel.missions')}>
        {data.missions.length ? data.missions.map((mission) => {
          const agent = data.agents.find((a) => a.name === mission.name) ?? { name: mission.name, emoji: mission.emoji, color: mission.color, icon_url: mission.icon_url };
          const identity = agentIdentity(agent, project ? { color: project.color || null, icon: project.icon || null } : null);
          const state = t(STATE_VISUALS[mission.state].labelKey);
          const since = mission.started_at ?? mission.at;
          return (
            <PanelRow
              key={mission.mission_id}
              data-project-mission={mission.mission_id}
              leading={<AgentAvatar identity={identity} size="sm" roleBadge={false} live={false} />}
              title={<span className="truncate">{identity.label}</span>}
              status={since ? t('projectPanel.missionSince', { state, age: humanAge(Math.max(0, Date.now() - since)) }) : state}
              action={(
                <ChatAction href={chatHref(mission.name, mission.mission_id)} label={t('projectPanel.openChat', { name: identity.label })} onOpen={onClose}>
                  <MessageSquare aria-hidden />
                </ChatAction>
              )}
            />
          );
        }) : (
          <PanelRow title={<span className="font-normal text-muted-foreground">{t('projectPanel.noMission')}</span>} />
        )}
      </PanelSection>
    </div>
  );
}
