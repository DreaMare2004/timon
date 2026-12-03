'use client';

/**
 * The project's overview: its description, what waits for a person (one row
 * per problem, its gesture as an icon), the state of the index, git and the
 * containers, then the missions its agents run.
 */

import type { ReactElement } from 'react';
import { CheckCircle2, CloudUpload, GitBranch, MessageSquare, Play, ScanSearch, SquareTerminal, Upload, Zap } from 'lucide-react';
import { DockerIcon } from '@/components/brand-icons';
import { AgentAvatar, agentIdentity } from '@/components/agent-avatar';
import { useAccess } from '@/hooks/use-me';
import { STATE_VISUALS } from '@/lib/agent-state';
import { chatHref } from '@/lib/chat-island-params';
import { t } from '@/lib/i18n';
import { humanAge } from '@/app/agents-grid/types';
import type { ProblemKind, ProjectProblem } from '@/app/agents-grid/project-health';
import { ActionError, ChatAction, IconAction, PanelRow, PanelSection, RowGlyph } from './panel-rows';
import { dockerSignal } from '@/plugins-client/project-signals/docker-readings';
import { gitSignal } from '@/plugins-client/project-signals/git-readings';
import { indexSignal } from '@/plugins-client/project-signals/grepai-readings';
import type { ProjectTabProps } from './project-tabs';

const PROBLEM_GLYPH: Record<ProblemKind, ReactElement> = {
  'docker-stopped': <DockerIcon />,
  'git-push': <Upload />,
  commands: <SquareTerminal />,
  'git-unpublished': <CloudUpload />,
  'watcher-stopped': <ScanSearch />,
  'never-indexed': <ScanSearch />,
};

function problemTitle(problem: ProjectProblem): string {
  switch (problem.kind) {
    case 'docker-stopped': return t('projectPanel.problem.dockerStopped', { count: problem.count });
    case 'git-push': return t('projectPanel.problem.gitPush', { count: problem.count });
    case 'commands': return t('projectPanel.problem.commands', { count: problem.count });
    case 'git-unpublished': return t('projectPanel.problem.gitUnpublished');
    case 'watcher-stopped': return t('projectPanel.problem.watcherStopped');
    case 'never-indexed': return t('projectPanel.problem.neverIndexed');
  }
}

export function OverviewTab({ project, data, lead, onPublish, onClose }: ProjectTabProps): ReactElement {
  const manage = useAccess('projects:manage');
  const speech = project?.speech.trim() ?? '';
  const docker = dockerSignal(data.docker);
  const index = indexSignal(data.watcher);
  const git = gitSignal(data.git);
  const idle = data.busy !== null;

  function action(problem: ProjectProblem): ReactElement | null {
    switch (problem.kind) {
      case 'docker-stopped':
        return (
          <IconAction label={t('agentsGrid.startProjectContainers')} tone="warn" disabled={idle} onClick={() => void data.dockerAct('start')}>
            <Play aria-hidden />
          </IconAction>
        );
      case 'git-push':
        return (
          <IconAction label={manage.denied ?? t('agentsGrid.gitPush', { count: problem.count })} tone="warn" disabled={idle || !manage.allowed} onClick={() => void data.gitAct('push')}>
            <Upload aria-hidden />
          </IconAction>
        );
      case 'commands':
        // The commands are decided in the conversation of the mission that asked: the project's lead holds it.
        return lead ? (
          <ChatAction href={chatHref(lead)} label={t('projectPanel.openConversation')} onOpen={onClose}>
            <MessageSquare aria-hidden />
          </ChatAction>
        ) : null;
      case 'git-unpublished':
        return (
          <IconAction
            label={manage.denied ?? (data.git?.gh_available ? t('agentsGrid.createRemoteAndPush') : t('agentsGrid.ghCliMissing'))}
            tone="alert"
            disabled={idle || !manage.allowed || !data.git?.gh_available}
            onClick={onPublish}
          >
            <CloudUpload aria-hidden />
          </IconAction>
        );
      case 'watcher-stopped':
        return (
          <IconAction label={t('agentsGrid.restartGrepaiWatcher')} tone="alert" disabled={idle} onClick={() => void data.grepai('start')}>
            <Play aria-hidden />
          </IconAction>
        );
      case 'never-indexed':
        return (
          <IconAction label={t('agentsGrid.indexProject')} tone="warn" disabled={idle} onClick={() => void data.grepai('init')}>
            <Zap aria-hidden />
          </IconAction>
        );
    }
  }

  return (
    <div className="flex flex-col gap-5" data-project-panel-overview="">
      <p className={speech ? 'm-0 whitespace-pre-line text-[13px] leading-relaxed text-foreground/90' : 'm-0 text-[13px] text-muted-foreground'}>
        {speech || t('projectPanel.noDescription')}
      </p>

      <PanelSection title={t('projectPanel.todo')}>
        {data.problems.length ? data.problems.map((problem) => (
          <PanelRow
            key={problem.kind}
            data-project-problem={problem.kind}
            leading={<RowGlyph tone={problem.severity}>{PROBLEM_GLYPH[problem.kind]}</RowGlyph>}
            title={<span className="truncate">{problemTitle(problem)}</span>}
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
        <PanelRow
          leading={<RowGlyph tone={index.tone}><ScanSearch /></RowGlyph>}
          title={t('projectPanel.index')}
          status={<span className="block truncate" title={index.text}>{index.text}</span>}
        />
        <PanelRow
          leading={<RowGlyph tone={git.tone}><GitBranch /></RowGlyph>}
          title={t('projectPanel.repository')}
          status={<span className="block truncate" title={git.text}>{git.text}</span>}
        />
        {docker && (
          <PanelRow
            leading={<RowGlyph tone={docker.tone}><DockerIcon /></RowGlyph>}
            title={t('projectPanel.containers')}
            status={<span className="block truncate" title={docker.text}>{docker.text}</span>}
          />
        )}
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
