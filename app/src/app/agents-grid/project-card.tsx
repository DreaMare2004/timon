'use client';

/**
 * Project card of the Projects view of `/agents`: a project's health at a
 * glance, in the language of the redesigned Agents page (a `bg-card` surface,
 * rounded, no border, no shadow, a steady height).
 *
 * Top to bottom: the avatar (a ring moves while an agent of the project is in
 * a mission), the name and a status line (health dot, last activity), one row
 * of three pastilles (index, git, containers), the agents at work, and ONE
 * amber line naming what waits for a person. On the right of the header, one
 * main action, the most urgent one (`readProject`), then the "…" menu holding
 * every other gesture. The card carries no labelled button: a narrow column
 * would truncate the project's name for it.
 *
 * A click on the card opens the project's window, through the same component
 * every other surface opens it with.
 *
 * The list layout (`layout="row"`) shows the same reading on one compact line:
 * avatar, name and activity, the pastilles, the problems, the main action and
 * the "…" menu. Same state, same gestures: only the arrangement changes.
 */

import { useState, type MouseEvent, type ReactElement, type ReactNode } from 'react';
import { toast } from 'sonner';
import {
  CloudUpload,
  ExternalLink,
  Eye,
  EyeOff,
  GitBranch,
  Loader2,
  MessageSquare,
  MoreHorizontal,
  Pencil,
  Play,
  RefreshCw,
  RotateCw,
  ScanSearch,
  Square,
  SquareTerminal,
  Upload,
  Zap,
} from 'lucide-react';
import { ChatLink } from '@/components/chat/chat-link';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ProjectEditDialog } from '@/components/project-edit-dialog';
import { DockerIcon, GithubIcon } from '@/components/brand-icons';
import {
  GitRemoteCreateDialog,
  type CreateRemoteOptions,
} from '@/components/git-remote-create-dialog';
import { cn } from '@/lib/utils';
import { t } from '@/lib/i18n';
import { chatHref } from '@/lib/chat-island-params';
import { useAccess } from '@/hooks/use-me';
import { responseErrorText } from '@/lib/permission-refusal';
import { autoColor, isIconUrl } from '@/lib/project-visual';
import { accentVars } from '@/lib/accent-color';
import { STATE_VISUALS, type ActiveState } from '@/lib/agent-state';
import { setGitRemote, useGit, type GitRemote } from '@/lib/git-store';
import { apiErrorMessage } from '@/lib/api-error';
import { openTerminalWindow } from '@/lib/terminal-web';
import { agentLabel } from '@/lib/agent-label';
import { cwdValue } from './cwd-value';
import { GREPAI_STALE_AFTER_MS, humanAge, type Agent, type Docker, type Project, type Watcher } from './types';
import { readProject, type ProblemKind, type ProjectProblem, type SignalTone } from './project-health';

export type ProjectCardProps = {
  project: Project;
  main: Agent | null;
  secondaries: Agent[];
  /** Live state by agent name (thinking / needs_action / done). */
  stateByAgent: Map<string, ActiveState>;
  watcher: Watcher | null;
  docker: Docker | null;
  onWatcher: (w: Watcher) => void;
  onDocker: (d: Docker) => void;
  /** Hidden project, shown only because "show hidden" is on. */
  hidden: boolean;
  onToggleHidden: () => void;
  /** The record was written or deleted: the parent reloads its list. */
  onEdited: () => void;
  /** Commands its agents asked the user to decide, still waiting. */
  pendingCommands?: number;
  /** Agents with a running mission on the project (`/api/projects/activity`). */
  inMission?: readonly string[];
  /** Last known activity, epoch ms; null or absent when none is known. */
  lastActivity?: number | null;
  /** `row`: one compact line of the list layout. */
  layout?: 'card' | 'row';
};

const DOT: Record<'ok' | 'warn' | 'alert' | 'idle', string> = {
  ok: 'bg-emerald-500',
  warn: 'bg-amber-500',
  alert: 'bg-red-500',
  idle: 'bg-muted-foreground/40',
};

const PASTILLE: Record<SignalTone, string> = {
  ok: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  neutral: 'bg-foreground/[0.05] text-muted-foreground',
  warn: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
  alert: 'bg-red-500/10 text-red-600 dark:text-red-400',
};

const HEALTH_LABEL: Record<'ok' | 'warn' | 'alert' | 'idle', () => string> = {
  ok: () => t('agentsGrid.card.health.ok'),
  warn: () => t('agentsGrid.card.health.warn'),
  alert: () => t('agentsGrid.card.health.alert'),
  idle: () => t('agentsGrid.card.health.idle'),
};

/** Hidden on a pointer that hovers until the card is hovered or focused; always there on touch. */
const ON_HOVER = '[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:data-[state=open]:opacity-100';

/** What a problem is called on the card's amber line and in the To do band. */
export function problemText(problem: ProjectProblem): string {
  switch (problem.kind) {
    case 'docker-stopped': return t('agentsGrid.card.problem.dockerStopped', { count: problem.count });
    case 'git-push': return t('agentsGrid.card.problem.gitPush', { count: problem.count });
    case 'commands': return t('agentsGrid.card.problem.commands', { count: problem.count });
    case 'git-unpublished': return t('agentsGrid.card.problem.gitUnpublished');
    case 'watcher-stopped': return t('agentsGrid.card.problem.watcherStopped');
    case 'never-indexed': return t('agentsGrid.card.problem.neverIndexed');
  }
}

function ProjectAvatar({ project, small = false }: { project: Project; small?: boolean }) {
  if (isIconUrl(project.icon)) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={project.icon as string} alt="" className="size-full rounded-full object-cover" />
    );
  }
  if (project.icon) return <span className={cn('leading-none', small ? 'text-[16px]' : 'text-[20px]')}>{project.icon}</span>;
  return (
    <span className={cn('font-semibold uppercase text-[var(--accent)] dark:text-[var(--accent-dark)]', small ? 'text-[11px]' : 'text-[13px]')}>
      {(project.name || project.slug).slice(0, 2)}
    </span>
  );
}

function Pastille({ tone, detail, children }: { tone: SignalTone; detail: string; children: ReactNode }) {
  return (
    <span
      role="img"
      title={detail}
      aria-label={detail}
      className={cn('inline-flex h-6 min-w-0 max-w-[10rem] shrink items-center gap-1 rounded-md px-1.5 text-[11px] font-medium tabular-nums', PASTILLE[tone])}
    >
      {children}
    </span>
  );
}

function indexDetail(watcher: Watcher | null): string {
  if (!watcher || watcher.state === 'no-cwd') return cwdValue(watcher);
  const age = watcher.index_age_ms !== null ? humanAge(watcher.index_age_ms) : null;
  if (watcher.state === 'running') {
    return watcher.index_age_ms !== null && watcher.index_age_ms > GREPAI_STALE_AFTER_MS
      ? t('agentsGrid.staleSince', { age: age ?? '' })
      : t('agentsGrid.upToDate', { age: age ? ` · ${age}` : '' });
  }
  if (watcher.state === 'not-indexed') return t('agentsGrid.neverIndexed');
  return t('agentsGrid.watcherStopped', { age: age ? ` · ${age}` : '' });
}

function gitDetail(git: GitRemote | null): string {
  if (!git) return '…';
  if (git.state === 'no-cwd') return cwdValue(git);
  if (git.state === 'not-a-repo') return t('agentsGrid.notGitRepository');
  if (git.state === 'no-remote') {
    return git.has_commits ? t('agentsGrid.unpublishedLocalOnly') : t('agentsGrid.unpublishedNoCommits');
  }
  const pending = git.ahead ?? 0;
  // The remote is only named when there is room for confusion.
  const namedRemote =
    git.remote_name && (git.remote_count > 1 || git.remote_name !== 'origin') ? git.remote_name : null;
  return [
    git.branch ?? '—',
    pending > 0 ? t('agentsGrid.pendingPush', { count: pending }) : t('agentsGrid.upToDate', { age: '' }),
    namedRemote,
    git.dirty ? t('agentsGrid.uncommitted', { count: git.dirty }) : null,
  ].filter(Boolean).join(' · ');
}

/** The short text of the git pastille: the branch and what it has to push, or "unpublished". */
function gitShort(git: GitRemote | null): string | null {
  if (!git) return null;
  if (git.state === 'no-remote' && git.has_commits) return t('agentsGrid.card.unpublished');
  if (git.state !== 'ahead' && git.state !== 'synced' && git.state !== 'no-upstream') return null;
  const ahead = git.ahead ?? 0;
  return [git.branch, ahead > 0 ? `↑${ahead}` : null].filter(Boolean).join(' ') || null;
}

function dockerDetail(docker: Docker): string {
  if (docker.state === 'no-docker') return t('agentsGrid.daemonUnreachable');
  const total = docker.containers.length;
  const up = docker.containers.filter((c) => c.state === 'running').length;
  const host = docker.url?.replace(/^https?:\/\//, '') ?? null;
  if (docker.state === 'running') {
    return t('agentsGrid.dockerRunning', { host: host ?? t('agentsGrid.containerCount', { count: total }) });
  }
  return docker.state === 'partial'
    ? t('agentsGrid.dockerPartial', { up, total })
    : t('agentsGrid.dockerStopped', { count: total });
}

const PRIMARY_ICON: Record<ProblemKind, ReactElement> = {
  'docker-stopped': <Play aria-hidden className="size-4" />,
  'git-push': <Upload aria-hidden className="size-4" />,
  commands: <SquareTerminal aria-hidden className="size-4" />,
  'git-unpublished': <CloudUpload aria-hidden className="size-4" />,
  'watcher-stopped': <Play aria-hidden className="size-4" />,
  'never-indexed': <Zap aria-hidden className="size-4" />,
};

export function ProjectCard({
  project,
  main,
  secondaries,
  stateByAgent,
  watcher,
  docker,
  onWatcher,
  onDocker,
  hidden,
  onToggleHidden,
  onEdited,
  pendingCommands = 0,
  inMission = [],
  lastActivity = null,
  layout = 'card',
}: ProjectCardProps) {
  const { data: git } = useGit('remote', project.cwd ? project.slug : null);
  const [busy, setBusy] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  // Publish, push and fetch are `projects:manage` (TODO #525).
  const manage = useAccess('projects:manage');
  const [editOpen, setEditOpen] = useState(false);
  // The card renders again with every poll of its signals: "active … ago" follows.
  const now = Date.now();

  const name = project.name || project.slug;
  const color = project.color || autoColor(name);
  const reading = readProject({ watcher, git, docker, pendingCommands, lastActivity, now });
  const primary = reading.primary;

  // The ring says someone works: a running mission, or a live state on one of its agents.
  const liveStates = [main, ...secondaries]
    .map((a) => (a ? stateByAgent.get(a.name) : undefined))
    .filter((s): s is ActiveState => s === 'thinking' || s === 'needs_action');
  const ringState: ActiveState | null = liveStates.includes('needs_action')
    ? 'needs_action'
    : liveStates.length > 0 || inMission.length > 0 ? 'thinking' : null;

  function fail(message: string) {
    toast.error(message);
  }

  async function grepaiAct(action: 'start' | 'stop' | 'init') {
    setBusy(`grepai:${action}`);
    try {
      const r = await fetch(`/api/ui/grepai/${encodeURIComponent(project.slug)}/${action}`, { method: 'POST' });
      const j = (await r.json()) as { watcher?: Watcher; error?: string };
      if (!r.ok) throw new Error(apiErrorMessage(j, { status: r.status }));
      if (j.watcher) onWatcher(j.watcher);
    } catch (e) {
      fail((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function dockerAct(action: 'start' | 'stop' | 'restart') {
    setBusy(`docker:${action}`);
    try {
      const r = await fetch(`/api/ui/docker/${encodeURIComponent(project.slug)}/${action}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      });
      const j = (await r.json()) as { docker?: Docker; error?: string };
      if (!r.ok) throw new Error(apiErrorMessage(j, { status: r.status }));
      if (j.docker) onDocker(j.docker);
    } catch (e) {
      fail((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function gitAct(action: 'push' | 'fetch' | 'create-remote', body: unknown = {}): Promise<boolean> {
    setBusy(`git:${action}`);
    if (action === 'create-remote') setCreateError(null);
    let ok = false;
    try {
      const r = await fetch(`/api/ui/git-remote/${encodeURIComponent(project.slug)}/${action}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      const j = (await r.json()) as { git?: GitRemote; error?: string };
      if (!r.ok) throw new Error(responseErrorText(j, `HTTP ${r.status}`));
      if (j.git) {
        setGitRemote(project.slug, j.git);
        ok = true;
      }
    } catch (e) {
      // The publish dialog shows its own error, so "name already taken" is read where it is fixed.
      if (action === 'create-remote') setCreateError((e as Error).message);
      else fail((e as Error).message);
    } finally {
      setBusy(null);
    }
    return ok;
  }

  // Same rule as the chat rail: close only on success, otherwise "name already
  // taken" forces retyping the description and visibility.
  const submitCreate = async (opts: CreateRemoteOptions) => {
    if (await gitAct('create-remote', opts)) setCreateOpen(false);
  };

  function openCreate() {
    setCreateError(null);
    setCreateOpen(true);
  }

  function openTerminal() {
    if (!project.cwd) return;
    if (!openTerminalWindow({ scope: { kind: 'project', slug: project.slug }, cwd: project.cwd })) {
      fail(t('agentsGrid.card.terminalRefused'));
    }
  }

  /** Why a git gesture is refused, or null when it is offered. */
  const pushRefusal = manage.denied ?? null;
  const publishRefusal = manage.denied
    ?? (!git?.gh_available ? t('agentsGrid.ghCliMissing') : !git?.has_commits ? t('agentsGrid.noCommitToPublish') : null);

  type Primary = { label: string; refusal: string | null; busyKey: string | null; run: () => void } | { label: string; href: string };
  function primaryOf(kind: ProblemKind): Primary {
    switch (kind) {
      case 'docker-stopped':
        return { label: t('agentsGrid.startProjectContainers'), refusal: null, busyKey: 'docker:start', run: () => void dockerAct('start') };
      case 'git-push':
        return { label: t('agentsGrid.gitPush', { count: git?.ahead ?? 0 }), refusal: pushRefusal, busyKey: 'git:push', run: () => void gitAct('push') };
      case 'commands':
        // They are decided in the conversation of the agent that asked: the orchestrator's leads there.
        return main
          ? { label: t('agentsGrid.card.decideCommands', { name: agentLabel(main) }), href: chatHref(main.name) }
          : { label: t('agentsGrid.card.decideCommandsHere'), refusal: null, busyKey: null, run: () => setEditOpen(true) };
      case 'git-unpublished':
        return { label: t('agentsGrid.createRemoteAndPush'), refusal: publishRefusal, busyKey: 'git:create-remote', run: openCreate };
      case 'watcher-stopped':
        return { label: t('agentsGrid.restartGrepaiWatcher'), refusal: null, busyKey: 'grepai:start', run: () => void grepaiAct('start') };
      case 'never-indexed':
        return { label: t('agentsGrid.indexProject'), refusal: null, busyKey: 'grepai:init', run: () => void grepaiAct('init') };
    }
  }

  // A click anywhere on the card opens the project, except on its own controls
  // and in what it portals (menu, dialogs): React bubbles those through here too.
  function onCardClick(event: MouseEvent<HTMLElement>) {
    const target = event.target as HTMLElement;
    if (!event.currentTarget.contains(target)) return;
    if (target.closest('a, button, [role="menuitem"], input, textarea')) return;
    setEditOpen(true);
  }

  const docked = docker && docker.state !== 'none' && docker.state !== 'no-cwd' ? docker : null;
  const gitText = gitShort(git);
  const isGithub = /github\.com/.test(git?.remote ?? '');
  const lastSeen = lastActivity ? t('agentsGrid.card.activeAgo', { age: humanAge(Math.max(0, now - lastActivity)) }) : t('agentsGrid.card.noActivity');
  const healthLabel = HEALTH_LABEL[reading.health]();
  const problemsLine = reading.problems.map(problemText).join(' · ');
  const hasRemote = git?.state === 'ahead' || git?.state === 'synced' || git?.state === 'no-upstream';
  const upContainers = docked?.containers.filter((c) => c.state === 'running').length ?? 0;
  const anyBusy = busy !== null;

  const p = primary ? primaryOf(primary.kind) : null;
  const primaryTone = primary?.severity === 'alert'
    ? 'text-red-600 hover:bg-red-500/10 dark:text-red-400'
    : 'text-amber-700 hover:bg-amber-500/15 dark:text-amber-400';
  const primaryClass = cn(
    'inline-flex size-8 shrink-0 items-center justify-center rounded-md outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40',
    primaryTone,
  );

  const row = layout === 'row';

  const avatar = (
    <span
      className={cn(
        'relative grid shrink-0 place-items-center overflow-visible rounded-full bg-[var(--accent-soft)] shadow-[0_0_0_1.5px_var(--accent-border)] dark:bg-[var(--accent-soft-dark)] dark:shadow-[0_0_0_1.5px_var(--accent-border-dark)]',
        row ? 'size-8' : 'size-10',
      )}
      style={accentVars(color)}
      aria-hidden
    >
      <span className="grid size-full place-items-center overflow-hidden rounded-full">
        <ProjectAvatar project={project} small={row} />
      </span>
      {ringState && (
        <span
          data-project-ring={ringState}
          className="pointer-events-none absolute inset-[-4px] animate-[ping_1.7s_ease-out_infinite] rounded-full opacity-70 motion-reduce:animate-none"
          style={{ border: `1.5px solid ${STATE_VISUALS[ringState].colorVar}` }}
        />
      )}
    </span>
  );

  const identity = (
    <div className={cn('flex min-w-0 flex-col gap-0.5', row ? 'flex-1 md:w-56 md:flex-none' : 'flex-1')}>
      <button
        type="button"
        onClick={() => setEditOpen(true)}
        title={t('agentsGrid.card.open', { name })}
        className="flex min-w-0 items-center gap-1.5 rounded text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className={cn('truncate font-semibold leading-tight tracking-tight', row ? 'text-[13px]' : 'text-[14px]')}>{name}</span>
        {hidden && <EyeOff aria-label={t('agentsGrid.card.hidden')} className="size-3.5 shrink-0 text-muted-foreground" />}
      </button>
      <span className="flex min-w-0 items-center gap-1.5 text-[11.5px] text-muted-foreground">
        <span role="img" aria-label={healthLabel} title={healthLabel} className={cn('size-2 shrink-0 rounded-full', DOT[reading.health])} />
        <span className="truncate tabular-nums">{lastSeen}</span>
        {row && inMission.length > 0 && (
          <span className="truncate" title={inMission.join(', ')}>· {t('agentsGrid.card.atWork', { count: inMission.length })}</span>
        )}
      </span>
    </div>
  );

  const actions = (
    <div className={cn('flex shrink-0 items-center', row ? '-mr-1' : '-mr-1 -mt-1')}>
      {p && primary && ('href' in p ? (
        <ChatLink href={p.href} title={p.label} aria-label={p.label} data-project-primary={primary.kind} className={primaryClass}>
          {PRIMARY_ICON[primary.kind]}
        </ChatLink>
      ) : (
        <button
          type="button"
          onClick={p.run}
          disabled={anyBusy || p.refusal !== null}
          title={p.refusal ?? p.label}
          aria-label={p.refusal ? `${p.label} — ${p.refusal}` : p.label}
          data-project-primary={primary.kind}
          className={primaryClass}
        >
          {p.busyKey && busy === p.busyKey ? <Loader2 aria-hidden className="size-4 animate-spin" /> : PRIMARY_ICON[primary.kind]}
        </button>
      ))}

      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            title={t('agentsGrid.card.actions', { name })}
            aria-label={t('agentsGrid.card.actions', { name })}
            className={cn(
              'inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none transition-[opacity,color,background-color] hover:bg-foreground/[0.06] hover:text-foreground focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring',
              ON_HOVER,
            )}
          >
            <MoreHorizontal aria-hidden className="size-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-52">
          {main && (
            <DropdownMenuItem asChild>
              <ChatLink href={chatHref(main.name)}>
                <MessageSquare aria-hidden />{t('agentsGrid.openAgent', { name: agentLabel(main) })}
              </ChatLink>
            </DropdownMenuItem>
          )}
          {git?.remote_web && (
            <DropdownMenuItem asChild>
              <a href={git.remote_web} target="_blank" rel="noreferrer">
                {isGithub ? <GithubIcon /> : <GitBranch aria-hidden />}{t('agentsGrid.card.openCode')}
              </a>
            </DropdownMenuItem>
          )}
          {project.cwd && (
            <DropdownMenuItem onSelect={openTerminal}>
              <SquareTerminal aria-hidden />{t('agentsGrid.card.openTerminal')}
            </DropdownMenuItem>
          )}
          {docked?.url && (
            <DropdownMenuItem asChild>
              <a href={docked.url} target="_blank" rel="noreferrer">
                <ExternalLink aria-hidden />{t('agentsGrid.openUrl', { url: docked.url.replace(/^https?:\/\//, '') })}
              </a>
            </DropdownMenuItem>
          )}

          {watcher?.state === 'running' && (
            <DropdownMenuItem disabled={anyBusy} onSelect={() => void grepaiAct('stop')}>
              <Square aria-hidden />{t('agentsGrid.stopGrepaiWatcher')}
            </DropdownMenuItem>
          )}
          {watcher?.state === 'stopped' && primary?.kind !== 'watcher-stopped' && (
            <DropdownMenuItem disabled={anyBusy} onSelect={() => void grepaiAct('start')}>
              <Play aria-hidden />{t('agentsGrid.restartGrepaiWatcher')}
            </DropdownMenuItem>
          )}
          {watcher?.state === 'not-indexed' && primary?.kind !== 'never-indexed' && (
            <DropdownMenuItem disabled={anyBusy} onSelect={() => void grepaiAct('init')}>
              <Zap aria-hidden />{t('agentsGrid.indexProject')}
            </DropdownMenuItem>
          )}

          {hasRemote && (git?.ahead ?? 0) > 0 && primary?.kind !== 'git-push' && (
            <DropdownMenuItem disabled={anyBusy || pushRefusal !== null} onSelect={() => void gitAct('push')}>
              <Upload aria-hidden />{t('agentsGrid.gitPush', { count: git?.ahead ?? 0 })}
            </DropdownMenuItem>
          )}
          {git?.state === 'no-remote' && primary?.kind !== 'git-unpublished' && (
            <DropdownMenuItem disabled={anyBusy || publishRefusal !== null} onSelect={openCreate}>
              <CloudUpload aria-hidden />{t('agentsGrid.createRemoteAndPush')}
            </DropdownMenuItem>
          )}
          {hasRemote && (
            <DropdownMenuItem disabled={anyBusy || pushRefusal !== null} onSelect={() => void gitAct('fetch')}>
              <RefreshCw aria-hidden />{t('agentsGrid.gitFetch')}
            </DropdownMenuItem>
          )}

          {docked && docked.state !== 'no-docker' && (
            <>
              {docked.state !== 'running' && primary?.kind !== 'docker-stopped' && (
                <DropdownMenuItem disabled={anyBusy} onSelect={() => void dockerAct('start')}>
                  <Play aria-hidden />{t('agentsGrid.startProjectContainers')}
                </DropdownMenuItem>
              )}
              {docked.state !== 'stopped' && (
                <DropdownMenuItem disabled={anyBusy} onSelect={() => void dockerAct('restart')}>
                  <RotateCw aria-hidden />{t('agentsGrid.restartContainers')}
                </DropdownMenuItem>
              )}
              {upContainers > 0 && (
                <DropdownMenuItem disabled={anyBusy} onSelect={() => void dockerAct('stop')}>
                  <Square aria-hidden />{t('agentsGrid.stopContainers')}
                </DropdownMenuItem>
              )}
            </>
          )}

          <DropdownMenuItem onSelect={onToggleHidden}>
            {hidden ? <Eye aria-hidden /> : <EyeOff aria-hidden />}
            {hidden ? t('agentsGrid.showProject') : t('agentsGrid.hideProject')}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setEditOpen(true)}>
            <Pencil aria-hidden />{t('agentsGrid.card.edit')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );

  const pastilles = (
    <div className={cn('flex min-w-0 items-center gap-1.5', row && 'hidden shrink-0 sm:flex')} data-project-signals>
      <Pastille tone={reading.signals.index} detail={`${t('agentsGrid.grepaiIndex')} — ${indexDetail(watcher)}`}>
        <ScanSearch aria-hidden className="size-3.5 shrink-0" />
      </Pastille>
      <Pastille tone={reading.signals.git} detail={`${t('agentsGrid.gitPublication')} — ${gitDetail(git)}`}>
        {isGithub ? <GithubIcon className="size-3.5 shrink-0" /> : <GitBranch aria-hidden className="size-3.5 shrink-0" />}
        {gitText && <span className="truncate">{gitText}</span>}
      </Pastille>
      {docked && reading.signals.docker && (
        <Pastille tone={reading.signals.docker} detail={`${t('agentsGrid.dockerContainers')} — ${dockerDetail(docked)}`}>
          <DockerIcon className="size-3.5 shrink-0" />
        </Pastille>
      )}
    </div>
  );

  const dialogs = (
    <>
      {git && (
        <GitRemoteCreateDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          defaultName={git.default_repo_name ?? project.slug}
          branch={git.branch}
          commits={git.ahead}
          ghAccount={git.gh_account}
          busy={busy === 'git:create-remote'}
          error={createError}
          onSubmit={submitCreate}
        />
      )}

      {editOpen && (
        <ProjectEditDialog slug={project.slug} onSaved={onEdited} onClose={() => setEditOpen(false)} />
      )}
    </>
  );

  if (row) {
    return (
      <article
        data-agents-context-local
        data-project-card={project.slug}
        data-project-layout="row"
        onClick={onCardClick}
        className={cn(
          'group relative flex min-h-14 min-w-0 cursor-pointer items-center gap-3 rounded-xl bg-card px-3 py-2 text-card-foreground transition-colors hover:bg-foreground/[0.035]',
          hidden && 'bg-card/60',
        )}
      >
        {avatar}
        {identity}
        {pastilles}
        <p
          role={problemsLine ? 'status' : undefined}
          className="hidden min-w-0 flex-1 truncate text-[11.5px] font-medium text-amber-700 dark:text-amber-400 md:block"
          title={problemsLine || undefined}
        >
          {problemsLine}
        </p>
        {actions}
        {dialogs}
      </article>
    );
  }

  return (
    <article
      data-agents-context-local
      data-project-card={project.slug}
      onClick={onCardClick}
      className={cn(
        'group relative flex min-h-[9.5rem] min-w-0 cursor-pointer flex-col gap-2 rounded-xl bg-card p-3.5 text-card-foreground transition-colors hover:bg-foreground/[0.035]',
        // A hidden project shown again reads as set aside, not as faded out.
        hidden && 'bg-card/60',
      )}
    >
      <div className="flex items-start gap-3">
        {avatar}
        {identity}
        {actions}
      </div>

      {pastilles}

      {inMission.length > 0 && (
        <p className="truncate text-[11.5px] text-muted-foreground" title={inMission.join(', ')}>
          {t('agentsGrid.card.atWork', { count: inMission.length })}
        </p>
      )}

      {problemsLine && (
        <p role="status" className="mt-auto truncate text-[11.5px] font-medium text-amber-700 dark:text-amber-400" title={problemsLine}>
          {problemsLine}
        </p>
      )}

      {dialogs}
    </article>
  );
}
