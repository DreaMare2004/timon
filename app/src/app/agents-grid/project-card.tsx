'use client';

/**
 * Project card of the Projects view of `/agents`: a project's health at a
 * glance, in the language of the redesigned Agents page (a `bg-card` surface,
 * rounded, no border, no shadow, a steady height).
 *
 * Top to bottom: the avatar (a ring moves while an agent of the project is in
 * a mission), the name and a status line (health dot, last activity), the
 * project's state lines (`project.signal`: git, the containers, a plugin's
 * CI…, each with its own gestures), the agents at work, and ONE amber line
 * naming what waits for a person. On the right of the header, one main
 * action, the most urgent one (`readProject`), then the "…" menu holding the
 * project's own gestures. The card carries no labelled button: a narrow
 * column would truncate the project's name for it.
 *
 * A click on the card opens the project's window, through the same component
 * every other surface opens it with.
 *
 * The list layout (`layout="row"`) shows the same reading on one compact line:
 * avatar, name and activity, the state lines, the problems, the main action
 * and the "…" menu. Same state, same gestures: only the arrangement changes.
 */

import { useState, type MouseEvent } from 'react';
import { toast } from 'sonner';
import {
  CircleAlert,
  Eye,
  EyeOff,
  Loader2,
  MessageSquare,
  MoreHorizontal,
  Pencil,
  SquareTerminal,
} from 'lucide-react';
import { ChatLink } from '@/components/chat/chat-link';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ProjectEditDialog } from '@/components/project-edit-dialog';
import { ProjectSignalSlot } from '@/components/project-signal/project-signal';
import { useReportedProblems } from '@/components/project-signal/problems';
import { cn } from '@/lib/utils';
import { t } from '@/lib/i18n';
import { chatHref } from '@/lib/chat-island-params';
import { autoColor, isIconUrl } from '@/lib/project-visual';
import { accentVars } from '@/lib/accent-color';
import { STATE_VISUALS, type ActiveState } from '@/lib/agent-state';
import { openTerminalWindow } from '@/lib/terminal-web';
import { agentLabel } from '@/lib/agent-label';
import { humanAge, type Agent, type Project } from './types';
import { commandsProblem, readProject } from './project-health';

export type ProjectCardProps = {
  project: Project;
  main: Agent | null;
  secondaries: Agent[];
  /** Live state by agent name (thinking / needs_action / done). */
  stateByAgent: Map<string, ActiveState>;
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
  /** `hidden`: the view's Indications button hid every project's state lines. */
  signals?: 'shown' | 'hidden';
};

const DOT: Record<'ok' | 'warn' | 'alert' | 'idle', string> = {
  ok: 'bg-emerald-500',
  warn: 'bg-amber-500',
  alert: 'bg-red-500',
  idle: 'bg-muted-foreground/40',
};

const HEALTH_LABEL: Record<'ok' | 'warn' | 'alert' | 'idle', () => string> = {
  ok: () => t('agentsGrid.card.health.ok'),
  warn: () => t('agentsGrid.card.health.warn'),
  alert: () => t('agentsGrid.card.health.alert'),
  idle: () => t('agentsGrid.card.health.idle'),
};


/** Hidden on a pointer that hovers until the card is hovered or focused; always there on touch. */
const ON_HOVER = '[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:data-[state=open]:opacity-100';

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

export function ProjectCard({
  project,
  main,
  secondaries,
  stateByAgent,
  hidden,
  onToggleHidden,
  onEdited,
  pendingCommands = 0,
  inMission = [],
  lastActivity = null,
  layout = 'card',
  signals: signalsMode = 'shown',
}: ProjectCardProps) {
  const [busy, setBusy] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const reported = useReportedProblems(project.slug);
  // The card renders again with every poll of its signals: "active … ago" follows.
  const now = Date.now();

  const name = project.name || project.slug;
  const color = project.color || autoColor(name);
  // The commands are decided in the conversation of the agent that asked: the orchestrator's leads there.
  const commands = commandsProblem(pendingCommands, {
    icon: <SquareTerminal aria-hidden />,
    action: main
      ? { label: t('agentsGrid.card.decideCommands', { name: agentLabel(main) }), href: chatHref(main.name) }
      : { label: t('agentsGrid.card.decideCommandsHere'), run: () => setEditOpen(true) },
  });
  const reading = readProject({ reported, own: [commands], lastActivity, now });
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

  function openTerminal() {
    if (!project.cwd) return;
    if (!openTerminalWindow({ scope: { kind: 'project', slug: project.slug }, cwd: project.cwd })) {
      fail(t('agentsGrid.card.terminalRefused'));
    }
  }

  /** Runs the main action; its line toasts its own failures, a rejection left over is said here. */
  async function runPrimary(run: () => unknown) {
    setBusy(true);
    try {
      await run();
    } catch (e) {
      fail((e as Error).message);
    } finally {
      setBusy(false);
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

  const lastSeen = lastActivity ? t('agentsGrid.card.activeAgo', { age: humanAge(Math.max(0, now - lastActivity)) }) : t('agentsGrid.card.noActivity');
  const healthLabel = HEALTH_LABEL[reading.health]();
  const problemsLine = reading.problems.map((problem) => problem.label).join(' · ');
  const action = primary?.action ?? null;
  const refusal = action?.refusal ?? null;
  const primaryTone = primary?.tone === 'broken'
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
      {primary && action && (action.href && !action.run ? (
        <ChatLink href={action.href} title={action.label} aria-label={action.label} data-project-primary={primary.key} className={primaryClass}>
          {primary.icon ?? <CircleAlert aria-hidden />}
        </ChatLink>
      ) : action.run ? (
        <button
          type="button"
          onClick={() => { if (action.run) void runPrimary(action.run); }}
          disabled={busy || refusal !== null}
          title={refusal ?? action.label}
          aria-label={refusal ? `${action.label} — ${refusal}` : action.label}
          data-project-primary={primary.key}
          className={primaryClass}
        >
          {busy ? <Loader2 aria-hidden className="size-4 animate-spin" /> : primary.icon ?? <CircleAlert aria-hidden />}
        </button>
      ) : null)}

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
          {project.cwd && (
            <DropdownMenuItem onSelect={openTerminal}>
              <SquareTerminal aria-hidden />{t('agentsGrid.card.openTerminal')}
            </DropdownMenuItem>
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

  // The project's state lines, each with its gestures; nothing while no line has something to say.
  // Hidden lines still report: the view mounts every project's lines for its band.
  const signals = signalsMode === 'hidden' ? null : (
    <ProjectSignalSlot
      project={project.slug}
      mode="card"
      asleep={reading.asleep}
      className={cn(row && 'hidden w-60 shrink-0 sm:flex')}
    />
  );

  const dialogs = editOpen ? (
    <ProjectEditDialog slug={project.slug} onSaved={onEdited} onClose={() => setEditOpen(false)} />
  ) : null;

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
        {signals}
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

      {signals}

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
