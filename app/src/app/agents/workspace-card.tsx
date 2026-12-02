'use client';

/**
 * A workspace's card, as the Workspaces view shows it: its name and colour,
 * its counts, its projects and the heads of its agents, a link to the canvas
 * filtered on it, and its menu.
 */
import { useId } from 'react';
import Link from 'next/link';
import { Archive, ArrowUpRight, Layers, MoreHorizontal, Palette, Pencil, Trash2 } from 'lucide-react';
import { AgentAvatar, agentIdentity } from '@/components/agent-avatar';
import { defaultLookFor } from '@/components/mascot/agent-look';
import { ProjectLogo } from '@/components/project-badge';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import type { Agent, Project } from '../agents-grid/types';
import type { PoleRecord } from './agents-client';
import { NO_WORKSPACE, workspaceCanvasHref } from './workspace-selection';
import { agentLabel } from '@/lib/agent-label';

const PREVIEW_LIMIT = 4;

export type WorkspaceData = { workspaces: PoleRecord[]; projects: Project[]; agents: Agent[] };
export type WorkspaceMembers = { projects: Project[]; agents: Agent[] };
export type WorkspaceDialog =
  | { mode: 'create-workspace'; pole?: undefined }
  | { mode: 'rename-workspace' | 'color-workspace'; pole: PoleRecord };

export function WorkspaceCard({ workspace, members, projectsBySlug, onEdit, onDelete, deleting, onOpen, fill = false }: {
  workspace?: PoleRecord;
  members: WorkspaceMembers;
  projectsBySlug: ReadonlyMap<string, Project>;
  onEdit?: (dialog: WorkspaceDialog) => void;
  onDelete?: (workspace: PoleRecord) => void;
  deleting: boolean;
  /** Opens the workspace in place of following the link (the canvas's drawer chooses it and closes). */
  onOpen?: (key: string) => void;
  /** The card takes the height it is given, its content scrolling within it (a carousel's page). */
  fill?: boolean;
}) {
  const titleId = useId();
  const name = workspace?.name ?? t('agentsViews.unassigned');
  const color = workspace?.color;
  const href = workspaceCanvasHref(workspace?.slug ?? NO_WORKSPACE);
  const moreAgents = members.agents.length - PREVIEW_LIMIT;

  return (
    <article className={cn('group relative flex min-w-0 rounded-xl bg-card text-card-foreground', fill && 'h-full shadow-elev-2')}>
      <Link
        href={href}
        prefetch={false}
        onNavigate={(event) => {
          event.preventDefault();
          if (onOpen) onOpen(workspace?.slug ?? NO_WORKSPACE);
          else window.history.pushState(null, '', href);
        }}
        aria-labelledby={titleId}
        data-card-scroll={fill ? '' : undefined}
        className={cn(
          'flex min-w-0 flex-1 flex-col gap-4 rounded-xl p-4 outline-none transition-colors hover:bg-foreground/[0.035] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
          fill && 'min-h-0 overflow-y-auto overscroll-y-contain scrollbar-thin',
        )}
      >
        <div className={cn('flex items-start gap-2.5 pr-7', onEdit && 'pr-14')}>
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-foreground/[0.06] text-muted-foreground" aria-hidden>
            {color ? <span className="size-3.5 rounded-full ring-1 ring-foreground/20" style={{ backgroundColor: color }} />
              : workspace ? <Layers className="size-4" /> : <Archive className="size-4" />}
          </span>
          <h2 id={titleId} className="min-w-0 self-center text-base font-semibold leading-tight [overflow-wrap:anywhere]">{name}</h2>
        </div>
        <ArrowUpRight aria-hidden className={cn('absolute right-5 top-6 size-4 text-muted-foreground group-hover:text-foreground', onEdit && 'right-14')} />

        <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm tabular-nums text-muted-foreground">
          <span>{t('agentsPage.poleProjects', { count: members.projects.length })}</span>
          <span>{t('agentsViews.agentCount', { count: members.agents.length })}</span>
        </div>

        {members.projects.length > 0 && (
          <ul className="flex flex-col gap-2 text-sm" aria-label={t('agentsViews.projects')}>
            {members.projects.map((project) => (
              <li key={project.slug} className="flex min-w-0 items-start gap-2">
                <span className="grid h-5 w-5 shrink-0 place-items-center text-muted-foreground" aria-hidden>
                  <ProjectLogo icon={project.icon} size="md" />
                </span>
                <span className="min-w-0 [overflow-wrap:anywhere]">{project.name || project.slug}</span>
              </li>
            ))}
          </ul>
        )}

        {members.agents.length > 0 && (
          <ul className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
            {members.agents.slice(0, PREVIEW_LIMIT).map((agent) => (
              <li key={agent.name} title={agentLabel(agent)}>
                <AgentAvatar
                  identity={agentIdentity(
                    { ...agent, look: agent.look ?? defaultLookFor(agent.role ?? '') },
                    projectsBySlug.get(agent.project?.toLowerCase() ?? ''),
                  )}
                  size="md"
                  live={false}
                  roleBadge={false}
                />
                <span className="sr-only">{agentLabel(agent)}</span>
              </li>
            ))}
            {moreAgents > 0 && (
              <li className="grid size-[34px] shrink-0 place-items-center rounded-full bg-foreground/[0.06] text-xs font-medium tabular-nums text-muted-foreground">
                <span aria-hidden>{t('agentsViews.moreCount', { count: moreAgents })}</span>
                <span className="sr-only">{t('agentsViews.moreAgents', { count: moreAgents })}</span>
              </li>
            )}
          </ul>
        )}
      </Link>

      {workspace && onEdit && onDelete && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              title={t('agentsViews.workspaceActions', { name })}
              aria-label={t('agentsViews.workspaceActions', { name })}
              disabled={deleting}
              className="absolute right-3 top-3 size-10 text-muted-foreground"
            >
              <MoreHorizontal aria-hidden className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => onEdit({ mode: 'rename-workspace', pole: workspace })}>
              <Pencil aria-hidden />{t('agentsViews.rename')}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onEdit({ mode: 'color-workspace', pole: workspace })}>
              <Palette aria-hidden />{t('agentsViews.changeColor')}
            </DropdownMenuItem>
            <DropdownMenuItem className="text-destructive" onSelect={() => onDelete(workspace)}>
              <Trash2 aria-hidden />{t('confirmDialog.delete')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </article>
  );
}
