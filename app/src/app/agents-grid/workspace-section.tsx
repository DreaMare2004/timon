'use client';

/**
 * A workspace's section in the Projects view of /agents: its header (what the
 * Workspaces view's card used to show), its projects as cards, its sleeping
 * projects folded into chips, and a drop zone that moves a dragged project
 * into it. The "Resting workspaces" block lists the workspaces whose projects
 * all sleep, one compact row each, a click unfolding the section.
 *
 * In the list layout a section shows every project as a row, the sleeping ones
 * included: a list is read top to bottom, there is nothing to fold.
 *
 * A section is a light block one step above the page, rounded, with no
 * border; its cards and chips stand one step above it, their hover one more:
 * every level goes the same way, lighter in dark, a deeper warm grey in light.
 */
import { useState, type DragEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { Archive, ChevronDown, MoreHorizontal, Pencil, Trash2, Waypoints } from 'lucide-react';
import { AgentAvatar, agentIdentity } from '@/components/agent-avatar';
import { defaultLookFor } from '@/components/mascot/agent-look';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { accentVars } from '@/lib/accent-color';
import { agentLabel } from '@/lib/agent-label';
import { t } from '@/lib/i18n';
import { autoColor, isIconUrl } from '@/lib/project-visual';
import { cn } from '@/lib/utils';
import type { PoleRecord } from '@/app/agents/agents-client';
import { WorkspaceMenuSlot } from '@/app/agents/workspace-menu';
import { NO_WORKSPACE, workspaceCanvasHref } from '@/app/agents/workspace-selection';
import type { ProjectSection, SectionMember } from './project-sections';
import type { Agent, Project } from './types';

/** The type a dragged project carries: only this view's sections accept it. */
export const PROJECT_DRAG_TYPE = 'application/x-timon-project';

export type SectionGroup = SectionMember & {
  project: Project;
  main: Agent | null;
  secondaries: Agent[];
};

/** What the header counts, worked out by the view from the live states. */
export type SectionStats = {
  agents: number;
  working: number;
  lead: Agent | null;
  /** Missions started per day over the last seven days, oldest first; empty when the daemon gives none. */
  missionsPerDay: number[];
};

/** Whether a drag carries a project card of this view. */
export function draggedProject(event: DragEvent): boolean {
  return Array.from(event.dataTransfer.types).includes(PROJECT_DRAG_TYPE);
}

/** Starts dragging a project: its slug is all a section needs to move it. */
export function startProjectDrag(event: DragEvent, slug: string): void {
  event.dataTransfer.setData(PROJECT_DRAG_TYPE, slug);
  event.dataTransfer.setData('text/plain', slug);
  event.dataTransfer.effectAllowed = 'move';
}

/** The seven days as a small line: enough to see a workspace wake up or go quiet. */
function MissionCurve({ perDay }: { perDay: number[] }) {
  if (perDay.length < 2) return null;
  const total = perDay.reduce((sum, n) => sum + n, 0);
  const max = Math.max(1, ...perDay);
  const w = 56;
  const h = 18;
  const step = w / (perDay.length - 1);
  const y = (n: number) => h - 2 - (n / max) * (h - 4);
  const points = perDay.map((n, i) => `${(i * step).toFixed(1)},${y(n).toFixed(1)}`).join(' ');
  const label = t('projectSections.curve', { count: total });
  return (
    <svg role="img" aria-label={label} width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="shrink-0 overflow-visible text-muted-foreground">
      <title>{label}</title>
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={w} cy={y(perDay[perDay.length - 1] ?? 0)} r={2} fill="currentColor" />
    </svg>
  );
}

/** A project's small round face, for its chip: its logo, else its initials in its colour. */
function MiniProjectFace({ project }: { project: Project }) {
  const color = project.color || autoColor(project.name || project.slug);
  return (
    <span
      aria-hidden
      style={accentVars(color)}
      className="grid size-6 shrink-0 place-items-center overflow-hidden rounded-full bg-[var(--accent-soft)] text-[10px] font-semibold uppercase text-[var(--accent)] dark:bg-[var(--accent-soft-dark)] dark:text-[var(--accent-dark)]"
    >
      {isIconUrl(project.icon)
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={project.icon as string} alt="" className="size-full object-cover" />
        : project.icon
          ? <span className="text-[13px] leading-none">{project.icon}</span>
          : (project.name || project.slug).slice(0, 2)}
    </span>
  );
}

/** The workspace's colour dot; the box of "To sort" for the projects no workspace holds. */
export function WorkspaceDot({ workspace }: { workspace: PoleRecord | null }) {
  if (!workspace) return <Archive aria-hidden className="size-4 shrink-0 text-muted-foreground" />;
  return (
    <span
      aria-hidden
      className="size-3 shrink-0 rounded-full ring-1 ring-foreground/20"
      style={{ backgroundColor: workspace.color || 'hsl(var(--primary))' }}
    />
  );
}

function SectionHeader({ section, stats, projectCount, projectsBySlug, canManage, onEdit, onDelete }: {
  section: ProjectSection<SectionGroup>;
  stats: SectionStats;
  projectCount: number;
  projectsBySlug: ReadonlyMap<string, Project>;
  canManage: boolean;
  onEdit: (workspace: PoleRecord) => void;
  onDelete: (workspace: PoleRecord) => void;
}) {
  const workspace = section.workspace as PoleRecord | null;
  const name = workspace?.name ?? t('projectSections.unsorted');
  const href = workspaceCanvasHref(workspace?.slug ?? NO_WORKSPACE);
  const lead = stats.lead;
  return (
    <header className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-1">
      <div className="flex min-w-0 flex-1 basis-full items-center gap-2 sm:basis-auto">
        <WorkspaceDot workspace={workspace} />
        <h2 className="min-w-0 truncate text-[15px] font-semibold leading-tight">{name}</h2>
        <div className="ml-auto flex shrink-0 items-center gap-1 sm:hidden">
          <HeaderActions workspace={workspace} name={name} href={href} canManage={canManage} onEdit={onEdit} onDelete={onDelete} />
        </div>
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[12px] tabular-nums text-muted-foreground">
        <span>{t('projectSections.counts', { projects: projectCount, agents: stats.agents })}</span>
        {stats.working > 0 && (
          <span className="inline-flex items-center gap-1.5 text-foreground">
            <span aria-hidden className="relative grid size-2 place-items-center">
              {/* Neutral like the rest of the header: the motion says "at work", no colour needed. */}
              <span className="absolute inset-0 animate-ping rounded-full bg-foreground/30 motion-reduce:animate-none" />
              <span className="size-2 rounded-full bg-foreground/60" />
            </span>
            {t('projectSections.working', { count: stats.working })}
          </span>
        )}
        {lead && (
          <span className="inline-flex min-w-0 items-center gap-1.5" title={t('projectSections.lead', { name: agentLabel(lead) })}>
            <AgentAvatar
              identity={agentIdentity(
                { ...lead, look: lead.look ?? defaultLookFor(lead.role ?? '') },
                projectsBySlug.get(lead.project?.toLowerCase() ?? ''),
              )}
              size="sm"
              live={false}
              roleBadge={false}
            />
            <span className="min-w-0 truncate">{agentLabel(lead)}</span>
          </span>
        )}
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-1">
        <MissionCurve perDay={stats.missionsPerDay} />
        <div className="hidden items-center gap-1 sm:flex">
          <HeaderActions workspace={workspace} name={name} href={href} canManage={canManage} onEdit={onEdit} onDelete={onDelete} />
        </div>
      </div>
    </header>
  );
}

function HeaderActions({ workspace, name, href, canManage, onEdit, onDelete }: {
  workspace: PoleRecord | null;
  name: string;
  href: string;
  canManage: boolean;
  onEdit: (workspace: PoleRecord) => void;
  onDelete: (workspace: PoleRecord) => void;
}) {
  return <>
    <Button asChild variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-foreground">
      <Link
        href={href}
        prefetch={false}
        // The canvas is a view of the same route: the address changes without a server round trip.
        onNavigate={(event) => {
          event.preventDefault();
          window.history.pushState(null, '', href);
        }}
        title={t('projectSections.openInCanvas', { name })}
        aria-label={t('projectSections.openInCanvas', { name })}
      >
        <Waypoints aria-hidden className="size-4" />
      </Link>
    </Button>
    {workspace && canManage && (
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            title={t('agentsViews.workspaceActions', { name })}
            aria-label={t('agentsViews.workspaceActions', { name })}
            className="size-8 text-muted-foreground hover:text-foreground"
          >
            <MoreHorizontal aria-hidden className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => onEdit(workspace)}>
            <Pencil aria-hidden />{t('projectSections.edit')}
          </DropdownMenuItem>
          <WorkspaceMenuSlot pole={workspace} focused={false} canManage={canManage} />
          <DropdownMenuItem variant="destructive" onSelect={() => onDelete(workspace)}>
            <Trash2 aria-hidden />{t('confirmDialog.delete')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    )}
  </>;
}

export function WorkspaceSection({ section, stats, projectsBySlug, canManage, onEdit, onDelete, onDropProject, renderCard, initiallyUnfolded = false, layout = 'cards' }: {
  section: ProjectSection<SectionGroup>;
  /** `list`: one row per project, sleeping ones included. */
  layout?: 'cards' | 'list';
  /** Its sleeping projects start as cards: a resting workspace opened from its row. */
  initiallyUnfolded?: boolean;
  stats: SectionStats;
  projectsBySlug: ReadonlyMap<string, Project>;
  canManage: boolean;
  onEdit: (workspace: PoleRecord) => void;
  onDelete: (workspace: PoleRecord) => void;
  /** A project card was dropped on this section. */
  onDropProject: (slug: string, section: ProjectSection<SectionGroup>) => void;
  /** The project's card, already wrapped to be dragged. */
  renderCard: (group: SectionGroup) => ReactNode;
}) {
  const [unfolded, setUnfolded] = useState(initiallyUnfolded);
  const [over, setOver] = useState(false);
  const projectCount = section.awake.length + section.sleeping.length;
  const name = section.workspace?.name ?? t('projectSections.unsorted');
  const list = layout === 'list';
  const cards = unfolded || list ? [...section.awake, ...section.sleeping] : section.awake;

  const accept = (event: DragEvent) => {
    if (!canManage || !draggedProject(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (!over) setOver(true);
  };

  return (
    <section
      aria-label={name}
      data-project-section={section.key}
      onDragEnter={accept}
      onDragOver={accept}
      onDragLeave={(event) => {
        // Leaving for one of its own children is no leave.
        if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return;
        setOver(false);
      }}
      onDrop={(event) => {
        setOver(false);
        if (!canManage || !draggedProject(event)) return;
        event.preventDefault();
        const slug = event.dataTransfer.getData(PROJECT_DRAG_TYPE);
        if (slug) onDropProject(slug, section);
      }}
      // The page's first step, its cards the second (`--timon-step-*`): one
      // way in both themes, each workspace one block, with no border.
      className={cn(
        'flex flex-col gap-3 rounded-2xl bg-[var(--timon-step-1)] p-3 transition-shadow motion-reduce:transition-none',
        over && 'ring-2 ring-primary/50',
      )}
    >
      <SectionHeader
        section={section}
        stats={stats}
        projectCount={projectCount}
        projectsBySlug={projectsBySlug}
        canManage={canManage}
        onEdit={onEdit}
        onDelete={onDelete}
      />

      {cards.length > 0 && (
        <div className={list ? 'flex flex-col gap-1.5' : 'grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(min(100%,290px),1fr))]'}>
          {cards.map((g) => renderCard(g))}
        </div>
      )}

      {projectCount === 0 && (
        <p className="rounded-xl bg-[var(--timon-step-2)] px-4 py-5 text-center text-[12.5px] text-muted-foreground">
          {canManage ? t('projectSections.emptyDrop') : t('projectSections.empty')}
        </p>
      )}

      {section.sleeping.length > 0 && !list && (
        <div className="flex flex-wrap items-center gap-1.5 px-1">
          {!unfolded && section.sleeping.map((g) => (
            <button
              key={g.project.slug}
              type="button"
              draggable={canManage}
              onDragStart={(event) => startProjectDrag(event, g.project.slug)}
              onClick={() => setUnfolded(true)}
              title={t('projectSections.asleepSince')}
              className="inline-flex max-w-[14rem] items-center gap-1.5 rounded-full bg-[var(--timon-step-2)] py-1 pl-1 pr-3 text-[12px] text-muted-foreground transition-colors hover:bg-[var(--timon-step-3)] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <MiniProjectFace project={g.project} />
              <span className="min-w-0 truncate">{g.project.name || g.project.slug}</span>
            </button>
          ))}
          <button
            type="button"
            aria-expanded={unfolded}
            onClick={() => setUnfolded((v) => !v)}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronDown aria-hidden className={cn('size-3.5 transition-transform motion-reduce:transition-none', unfolded && 'rotate-180')} />
            {unfolded
              ? t('projectSections.fold', { count: section.sleeping.length })
              : t('projectSections.show', { count: section.sleeping.length })}
          </button>
        </div>
      )}
    </section>
  );
}

/** The workspaces whose projects all sleep: one line each, a click unfolds the section under it. */
export function RestingWorkspaces({ sections, renderSection, allOpen = false }: {
  sections: ProjectSection<SectionGroup>[];
  renderSection: (section: ProjectSection<SectionGroup>) => ReactNode;
  /** The list layout: every resting section shown in full, no row to click. */
  allOpen?: boolean;
}) {
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set());
  if (sections.length === 0) return null;
  if (allOpen) {
    return (
      <section aria-labelledby="resting-workspaces" className="flex flex-col gap-2 pt-4">
        <h2 id="resting-workspaces" className="px-3 text-[12px] font-medium text-muted-foreground">
          {t('projectSections.resting')}
        </h2>
        {sections.map((section) => <div key={section.key}>{renderSection(section)}</div>)}
      </section>
    );
  }
  const toggle = (key: string) => setOpen((prev) => {
    const next = new Set(prev);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    return next;
  });
  return (
    <section aria-labelledby="resting-workspaces" className="flex flex-col gap-2 pt-4">
      <h2 id="resting-workspaces" className="px-3 text-[12px] font-medium text-muted-foreground">
        {t('projectSections.resting')}
      </h2>
      <ul className="flex flex-col gap-1.5">
        {sections.map((section) => {
          const workspace = section.workspace as PoleRecord | null;
          const name = workspace?.name ?? t('projectSections.unsorted');
          const expanded = open.has(section.key);
          return (
            <li key={section.key} className="flex flex-col gap-1.5">
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => toggle(section.key)}
                className="flex min-w-0 items-center gap-2.5 rounded-xl bg-card px-3 py-2.5 text-left text-[13px] transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <WorkspaceDot workspace={workspace} />
                <span className="min-w-0 truncate font-medium">{name}</span>
                <span className="ml-auto shrink-0 text-[12px] tabular-nums opacity-70">
                  {t('projectSections.restingCount', { count: section.sleeping.length })}
                </span>
                <ChevronDown aria-hidden className={cn('size-4 shrink-0 transition-transform motion-reduce:transition-none', expanded && 'rotate-180')} />
              </button>
              {expanded && renderSection(section)}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
