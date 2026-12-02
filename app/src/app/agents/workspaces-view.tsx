'use client';

import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useAgentsContentClass } from './agents-widget-rails';
import { PoleDialog } from './pole-dialog';
import { WorkspaceCard } from './workspace-card';
import { useWorkspaceDirectory } from './workspace-directory';
import { NO_WORKSPACE } from './workspace-selection';

export function WorkspacesView() {
  const contentClass = useAgentsContentClass();
  const { canManage, data, failed, reload, directory, dialog, setDialog, deleting, remove } = useWorkspaceDirectory();

  return (
    <div className={cn(contentClass, 'absolute inset-x-0 bottom-[9rem] top-0 overflow-y-auto overflow-x-hidden pb-4 scrollbar-thin lg:bottom-28 2xl:bottom-16')}>
      <section className="mx-auto flex max-w-[90rem] flex-col gap-4" aria-label={t('agentsViews.workspaces')}>
        <h1 className="min-h-8 text-xl font-semibold tracking-tight max-lg:pl-10">{t('agentsViews.workspaces')}</h1>
        {failed ? (
          <div className="flex flex-wrap items-center gap-3">
            <p role="alert" className="text-sm text-muted-foreground">{t('agentsViews.workspacesFailed')}</p>
            <Button type="button" size="sm" variant="outline" onClick={reload}>{t('chatEntry.retry')}</Button>
          </div>
        ) : !data || !directory ? (
          <p role="status" className="text-sm text-muted-foreground">{t('agentsViews.workspacesLoading')}</p>
        ) : (
          <>
            {data.workspaces.length === 0 && <p className="text-sm text-muted-foreground">{t('agentsViews.workspacesEmpty')}</p>}
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-3">
              {data.workspaces.map((workspace) => (
                <WorkspaceCard
                  key={workspace.slug}
                  workspace={workspace}
                  members={directory.byWorkspace.get(workspace.slug)!}
                  projectsBySlug={directory.projectsBySlug}
                  onEdit={canManage ? setDialog : undefined}
                  onDelete={canManage ? remove : undefined}
                  deleting={deleting}
                />
              ))}
              <WorkspaceCard
                members={directory.byWorkspace.get(NO_WORKSPACE)!}
                projectsBySlug={directory.projectsBySlug}
                deleting={false}
              />
              {canManage && (
                <button
                  type="button"
                  onClick={() => setDialog({ mode: 'create-workspace' })}
                  className="group flex min-h-28 items-center justify-center gap-2.5 rounded-xl bg-card px-4 py-5 text-sm font-medium text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <Plus className="size-5 shrink-0 text-primary group-hover:text-current" aria-hidden />
                  {t('agentsViews.createWorkspace')}
                </button>
              )}
            </div>
          </>
        )}
      </section>
      {dialog && data && (
        <PoleDialog {...dialog} agents={data.agents.map((agent) => agent.name)} onClose={() => setDialog(null)} onSaved={reload} />
      )}
    </div>
  );
}
