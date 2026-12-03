'use client';

/**
 * The Agents, Git and Services tabs of a project's panel: the state and the
 * gestures a project's card offered (the conversations of its agents, push,
 * publish, fetch, the index watcher and the containers), one row each.
 */

import type { ReactElement } from 'react';
import { CloudUpload, ExternalLink, GitBranch, MessageSquare, Play, RefreshCw, RotateCw, ScanSearch, Square, Upload, Zap } from 'lucide-react';
import { DockerIcon, GithubIcon } from '@/components/brand-icons';
import { AgentAvatar, agentIdentity } from '@/components/agent-avatar';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { useAccess } from '@/hooks/use-me';
import { STATE_VISUALS } from '@/lib/agent-state';
import { chatHref } from '@/lib/chat-island-params';
import { t } from '@/lib/i18n';
import { MENU_FOLLOWS } from '@/lib/menu-colours';
import { resolveRole } from '@/lib/roles';
import { cn } from '@/lib/utils';
import { ActionError, ChatAction, IconAction, LinkAction, PanelRow, PanelSection, RowGlyph } from './panel-rows';
import { dockerSignal } from '@/plugins-client/project-signals/docker-readings';
import { gitSignal } from '@/plugins-client/project-signals/git-readings';
import { indexSignal } from '@/plugins-client/project-signals/grepai-readings';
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

export function GitTab({ data, onPublish }: ProjectTabProps): ReactElement {
  const manage = useAccess('projects:manage');
  const git = data.git;
  const signal = gitSignal(git);
  const busy = data.busy;
  const remote = git && git.state !== 'no-cwd' && git.state !== 'not-a-repo' && git.state !== 'no-remote';
  const pending = git?.ahead ?? 0;
  // The octocat only for a GitHub remote: a GitLab repository under it would be a misreading.
  const remoteGlyph = /github\.com/.test(git?.remote ?? '') ? <GithubIcon /> : <GitBranch />;

  const fetchItem = (
    <DropdownMenuItem disabled={busy !== null || !manage.allowed} onSelect={() => void data.gitAct('fetch')}>
      <RefreshCw aria-hidden className={cn(MENU_FOLLOWS, busy === 'git:fetch' && 'animate-spin')} />
      {t('agentsGrid.gitFetch')}
    </DropdownMenuItem>
  );

  return (
    <div className="flex flex-col gap-5">
      <PanelSection title={t('projectPanel.repository')}>
        <PanelRow
          data-project-git=""
          leading={<RowGlyph tone={signal.tone}><GitBranch /></RowGlyph>}
          title={<span className="truncate">{git?.branch ? t('projectPanel.branch', { name: git.branch }) : t('projectPanel.repository')}</span>}
          status={<span className="block truncate" title={signal.text}>{signal.text}</span>}
          action={git?.state === 'no-remote' ? (
            <IconAction
              label={manage.denied ?? (!git.gh_available ? t('agentsGrid.ghCliMissing') : !git.has_commits ? t('agentsGrid.noCommitToPublish') : t('agentsGrid.createRemoteAndPush'))}
              tone="alert"
              disabled={busy !== null || !manage.allowed || !git.has_commits || !git.gh_available}
              onClick={onPublish}
            >
              <CloudUpload aria-hidden />
            </IconAction>
          ) : remote && pending > 0 ? (
            <IconAction label={manage.denied ?? t('agentsGrid.gitPush', { count: pending })} tone="warn" disabled={busy !== null || !manage.allowed} onClick={() => void data.gitAct('push')}>
              <Upload aria-hidden />
            </IconAction>
          ) : remote ? (
            <IconAction label={manage.denied ?? t('agentsGrid.gitFetch')} disabled={busy !== null || !manage.allowed} onClick={() => void data.gitAct('fetch')}>
              <RefreshCw aria-hidden className={cn(busy === 'git:fetch' && 'animate-spin')} />
            </IconAction>
          ) : null}
          menu={remote && pending > 0 ? fetchItem : null}
          menuLabel={t('projectPanel.more')}
        />
        {git && git.state !== 'no-cwd' && git.state !== 'not-a-repo' && (
          <PanelRow
            leading={<RowGlyph tone={remote ? 'ok' : 'idle'}>{remoteGlyph}</RowGlyph>}
            title={t('projectPanel.remote')}
            status={<span className="block truncate" title={git.remote ?? undefined}>{git.remote_name ?? t('projectPanel.noRemote')}</span>}
            action={git.remote_web ? (
              <LinkAction href={git.remote_web} label={t('projectPanel.openRemote')}>
                <ExternalLink aria-hidden />
              </LinkAction>
            ) : null}
          />
        )}
      </PanelSection>
      <ActionError error={data.error} />
    </div>
  );
}

export function ServicesTab({ data }: ProjectTabProps): ReactElement {
  const { watcher, docker, busy } = data;
  const index = indexSignal(watcher);
  const containers = dockerSignal(docker);
  const up = docker?.containers.filter((c) => c.state === 'running').length ?? 0;

  const indexAction = watcher?.state === 'running' ? (
    <IconAction label={t('agentsGrid.stopGrepaiWatcher')} disabled={busy !== null} onClick={() => void data.grepai('stop')}>
      <Square aria-hidden />
    </IconAction>
  ) : watcher?.state === 'not-indexed' ? (
    <IconAction label={t('agentsGrid.indexProject')} tone="warn" disabled={busy !== null} onClick={() => void data.grepai('init')}>
      <Zap aria-hidden />
    </IconAction>
  ) : watcher?.state === 'stopped' ? (
    <IconAction label={t('agentsGrid.restartGrepaiWatcher')} tone="alert" disabled={busy !== null} onClick={() => void data.grepai('start')}>
      <Play aria-hidden />
    </IconAction>
  ) : null;

  const stackAction = docker && containers && docker.state !== 'no-docker' ? (
    docker.state === 'running' ? (
      <IconAction label={t('agentsGrid.restartContainers')} disabled={busy !== null} onClick={() => void data.dockerAct('restart')}>
        <RotateCw aria-hidden className={cn(busy === 'docker:restart' && 'animate-spin')} />
      </IconAction>
    ) : (
      <IconAction label={t('agentsGrid.startProjectContainers')} tone="warn" disabled={busy !== null} onClick={() => void data.dockerAct('start')}>
        <Play aria-hidden />
      </IconAction>
    )
  ) : null;

  const stackMenu = docker && containers && docker.state !== 'no-docker' ? (
    <>
      {docker.state !== 'running' && (
        <DropdownMenuItem disabled={busy !== null || docker.state === 'stopped'} onSelect={() => void data.dockerAct('restart')}>
          <RotateCw aria-hidden className={MENU_FOLLOWS} />
          {t('agentsGrid.restartContainers')}
        </DropdownMenuItem>
      )}
      {up > 0 && (
        <DropdownMenuItem disabled={busy !== null} onSelect={() => void data.dockerAct('stop')}>
          <Square aria-hidden className={MENU_FOLLOWS} />
          {t('agentsGrid.stopContainers')}
        </DropdownMenuItem>
      )}
      {docker.url && (
        <DropdownMenuItem asChild>
          <a href={docker.url} target="_blank" rel="noreferrer">
            <ExternalLink aria-hidden className={MENU_FOLLOWS} />
            {t('agentsGrid.openUrl', { url: docker.url })}
          </a>
        </DropdownMenuItem>
      )}
    </>
  ) : null;

  return (
    <div className="flex flex-col gap-5">
      <PanelSection title={t('projectPanel.index')}>
        <PanelRow
          data-project-index=""
          leading={<RowGlyph tone={index.tone}><ScanSearch /></RowGlyph>}
          title={t('agentsGrid.grepaiIndex')}
          status={<span className="block truncate" title={index.text}>{index.text}</span>}
          action={indexAction}
        />
      </PanelSection>
      <PanelSection title={t('projectPanel.containers')}>
        {containers && docker ? (
          <>
            <PanelRow
              data-project-containers=""
              leading={<RowGlyph tone={containers.tone}><DockerIcon /></RowGlyph>}
              title={t('agentsGrid.dockerContainers')}
              status={<span className="block truncate" title={containers.text}>{containers.text}</span>}
              action={stackAction}
              menu={stackMenu}
              menuLabel={t('projectPanel.more')}
            />
            {docker.containers.map((container) => (
              <PanelRow
                key={container.id}
                leading={<RowGlyph tone={container.state === 'running' ? 'ok' : 'idle'}><DockerIcon /></RowGlyph>}
                title={<span className="truncate">{container.service ?? container.name}</span>}
                status={[container.state, container.health].filter(Boolean).join(' · ')}
                action={container.url ? (
                  <LinkAction href={container.url} label={t('agentsGrid.openUrl', { url: container.url })}>
                    <ExternalLink aria-hidden />
                  </LinkAction>
                ) : null}
              />
            ))}
          </>
        ) : (
          <PanelRow title={<span className="font-normal text-muted-foreground">{t('projectPanel.noContainers')}</span>} />
        )}
      </PanelSection>
      <ActionError error={data.error} />
    </div>
  );
}
