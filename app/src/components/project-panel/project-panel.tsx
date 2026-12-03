'use client';

/**
 * A project's side panel: the product's window of a project
 * (`project-edit-dialog.tsx`), for its editing and its creation.
 *
 * A surface of the whole app, not of a page: the agents grid, a project's
 * card, the canvas and the chat's project menu open it through the same host,
 * and it stands over the page at the right of the window, the page left where
 * it was. On a phone it is the pages' drawer from the bottom (`BottomSheet`),
 * holding the same content.
 *
 * - Editing: the project's head (logo, name, workspace, last activity, its
 *   "…" menu with the deletion), then its tabs, Overview, Agents, Git,
 *   Services and Settings (`project-tabs.ts`). Git and Services are the
 *   project's state lines (`project.signal`), hidden while none of their
 *   lines has anything to say about the project.
 * - Creation: the same panel, empty, in one step: the fields as rows, then
 *   Create. Once created, the panel stays open on the new project's overview.
 */

import { useCallback, useEffect, useId, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { MoreHorizontal, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useProjectEditDialog, type ProjectEditFields } from '@/components/project-edit-dialog-context';
import { MOBILE_MQ } from '@/hooks/use-mobile';
import { t } from '@/lib/i18n';
import { NativeViewCover } from '@/lib/native-view-cover';
import { isAsleep } from '@/app/agents-grid/project-health';
import { humanAge } from '@/app/agents-grid/types';
import { BottomSheet } from '@/app/agents/bottom-sheet';
import { PageFrameProbe } from '@/app/agents/page-frame';
import { ActionTip, IconAction } from './panel-rows';
import { OverviewTab } from './overview-tab';
import type { ProjectTab } from './project-tabs';
import { EMPTY_FIELDS, ProjectFieldRows, ProjectMark, SettingsTab, type ProjectField } from './settings-tab';
import { SignalTab } from './signal-tab';
import { useProjectPanelData, type ProjectPanelData } from './use-project-panel-data';
import { AgentsTab } from './work-tabs';

/** The module whose line the Git tab holds; every other line is a service of the project. */
const GIT_MODULE = '@timon/git';

/** The product's tabs, in their order. Plugin tabs (`project.panel.tab`, to come) go after them. */
export const PROJECT_PANEL_TABS: readonly ProjectTab[] = [
  { id: 'overview', label: () => t('projectPanel.tabs.overview'), Panel: OverviewTab },
  { id: 'agents', label: () => t('projectPanel.tabs.agents'), Panel: AgentsTab },
  { id: 'git', label: () => t('projectPanel.tabs.git'), lines: (entry) => entry.pluginId === GIT_MODULE },
  { id: 'services', label: () => t('projectPanel.tabs.services'), lines: (entry) => entry.pluginId !== GIT_MODULE },
  { id: 'settings', label: () => t('projectPanel.tabs.settings'), Panel: SettingsTab },
];

/** A phone: the panel becomes the drawer from the bottom. Read at once, the panel only opens on a gesture. */
function usePhone(): boolean {
  const query = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(MOBILE_MQ).matches;
  const [phone, setPhone] = useState(query);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia(MOBILE_MQ);
    const sync = () => setPhone(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);
  return phone;
}

export function ProductProjectPanel(): ReactElement | null {
  const host = useProjectEditDialog();
  const phone = usePhone();
  const slug = host?.slug ?? null;
  const initialTab = host?.initialTab ?? 'overview';
  const data = useProjectPanelData(slug);
  const [tab, setTab] = useState(initialTab);
  // The line tabs that have something to show, as they say once mounted.
  const [painted, setPainted] = useState<ReadonlySet<string>>(() => new Set());
  const paint = useCallback((id: string, on: boolean) => {
    setPainted((was) => {
      if (was.has(id) === on) return was;
      const next = new Set(was);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);
  const [draft, setDraft] = useState<ProjectEditFields>(EMPTY_FIELDS);
  // A creation opens on its name: the slug follows it.
  const [field, setField] = useState<ProjectField | null>('name');

  // A creation that succeeds lands on the new project's overview (the host drops the opener's tab then).
  useEffect(() => {
    setTab(initialTab);
  }, [slug, initialTab]);

  // A line tab whose lines all went quiet (the containers removed) hands over to the overview.
  const shown = (entry: ProjectTab) => !entry.lines || painted.has(entry.id) || entry.id === initialTab;
  const current = PROJECT_PANEL_TABS.find((entry) => entry.id === tab);
  const lost = current?.lines !== undefined && !painted.has(current.id) && current.id !== initialTab;
  useEffect(() => {
    if (lost) setTab('overview');
  }, [lost]);

  if (!host) return null;
  const creating = slug === null;
  const fields = creating ? draft : host.project ?? { ...EMPTY_FIELDS, slug };
  const close = host.close;
  const lead = data.agents.find((a) => a.role === 'orchestrator' || a.orchestrator === true)?.name ?? null;
  const name = fields.name.trim() || (creating ? t('projectPanel.newProject') : slug ?? '');
  const busy = host.busy !== null;

  const create = () => { void host.save(draft); };
  const asleep = isAsleep(data.lastActivity || null, Date.now());

  const head = (title: ReactNode) => (
    <PanelHead
      fields={fields}
      title={title}
      line={creating ? t('projectPanel.notCreated') : activityLine(data)}
      workspace={creating ? draft.workspace.trim() || null : data.workspace?.name ?? null}
      workspaceColor={creating ? null : data.workspace?.color ?? null}
      menu={host.remove ? (
        <DropdownMenu modal={false}>
          <ActionTip label={t('projectPanel.more')}>
            <DropdownMenuTrigger asChild>
              <Button type="button" size="icon" variant="ghost" className="size-8 text-muted-foreground" aria-label={t('projectPanel.more')} data-project-panel-menu="">
                <MoreHorizontal aria-hidden className="size-4" />
              </Button>
            </DropdownMenuTrigger>
          </ActionTip>
          <DropdownMenuContent align="end" className="min-w-40">
            <DropdownMenuItem variant="destructive" disabled={busy} onSelect={() => { void host.remove?.(); }}>
              <Trash2 aria-hidden />
              {host.busy === 'delete' ? t('projectsPage.deleting') : t('projectPanel.delete')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
      onClose={phone ? null : close}
    />
  );

  const body = creating ? (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-1">
        <ProjectFieldRows
          fields={draft}
          onFields={setDraft}
          creating
          open={field}
          onOpen={setField}
          onCommit={() => setField(null)}
          onCancel={() => setField(null)}
          busy={host.busy === 'save'}
        />
      </div>
      <div className="flex shrink-0 justify-end gap-2 px-4 pb-4 pt-2">
        <Button type="button" variant="ghost" onClick={close} disabled={busy}>{t('common.cancel')}</Button>
        <Button type="button" onClick={create} disabled={busy} data-project-create="">
          {host.busy === 'save' ? t('projectPanel.creating') : t('projectPanel.create')}
        </Button>
      </div>
    </>
  ) : (
    <Tabs value={tab} onValueChange={setTab} className="flex min-h-0 flex-1 flex-col">
      <TabsList aria-label={t('projectPanel.sections')} className="mx-4 flex h-auto shrink-0 justify-start gap-0.5 overflow-x-auto rounded-xl bg-muted p-1">
        {PROJECT_PANEL_TABS.filter(shown).map((entry) => (
          <TabsTrigger key={entry.id} value={entry.id} data-project-tab={entry.id} className="rounded-lg px-2.5 py-1 text-[13px]">
            {entry.label()}
          </TabsTrigger>
        ))}
      </TabsList>
      {PROJECT_PANEL_TABS.map((entry) => (
        <TabsContent
          key={entry.id}
          value={entry.id}
          // A line tab stays mounted, hidden, to know whether its lines have anything to show.
          forceMount={entry.lines ? true : undefined}
          className="mt-0 min-h-0 flex-1 overflow-y-auto px-4 pb-5 pt-4 focus-visible:ring-inset focus-visible:ring-offset-0 data-[state=inactive]:hidden"
        >
          {entry.lines ? (
            <SignalTab slug={slug ?? ''} lines={entry.lines} asleep={asleep} onPainted={(on) => paint(entry.id, on)} />
          ) : (
            <entry.Panel
              slug={slug ?? ''}
              project={host.project}
              data={data}
              lead={lead}
              onClose={close}
            />
          )}
        </TabsContent>
      ))}
    </Tabs>
  );

  return (
    <>
      {phone ? (
        <PhoneFrame title={name} onClose={close}>
          {head(null)}
          {body}
        </PhoneFrame>
      ) : (
        <SideFrame onClose={close}>
          {head(<DialogPrimitive.Title asChild><h2 className="m-0 truncate text-[15px] font-semibold leading-tight">{name}</h2></DialogPrimitive.Title>)}
          {body}
        </SideFrame>
      )}
    </>
  );
}

function activityLine(data: ProjectPanelData): string {
  return data.lastActivity
    ? t('projectPanel.activeAgo', { age: humanAge(Math.max(0, Date.now() - data.lastActivity)) })
    : t('projectPanel.neverActive');
}

/** The project's head: its mark, its name, its workspace and last activity, its menu and the close button. */
function PanelHead({ fields, title, line, workspace, workspaceColor, menu, onClose }: {
  fields: ProjectEditFields;
  /** The name, as the frame's title; `null` where the frame already names the project (the phone's drawer). */
  title: ReactNode;
  line: string;
  workspace: string | null;
  workspaceColor: string | null;
  menu: ReactNode;
  onClose: (() => void) | null;
}): ReactElement {
  return (
    <div className="flex shrink-0 items-center gap-3 px-4 pb-3 pt-4" data-project-panel-head="">
      <ProjectMark fields={fields} size={44} />
      <div className="min-w-0 flex-1 space-y-1">
        {title}
        <div className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
          <span
            aria-hidden
            className="size-2 shrink-0 rounded-full"
            style={{ background: workspace ? workspaceColor || 'hsl(var(--primary))' : 'hsl(var(--muted-foreground) / 0.5)' }}
          />
          <span className="min-w-0 truncate" data-project-panel-workspace="">{workspace ?? t('projectPanel.noWorkspace')}</span>
          <span aria-hidden>·</span>
          <span className="shrink-0 tabular-nums">{line}</span>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-0.5 self-start">
        {menu}
        {onClose && (
          <IconAction label={t('projectPanel.close')} onClick={onClose} data-project-panel-close="">
            <X aria-hidden />
          </IconAction>
        )}
      </div>
    </div>
  );
}

/**
 * The panel on a wide screen: a raised island at the right of the window,
 * over a light scrim; the page stays where it was. Escape and a click outside
 * close it, except an Escape given to an open field, which folds the field.
 */
function SideFrame({ onClose, children }: { onClose: () => void; children: ReactNode }): ReactElement {
  return (
    <DialogPrimitive.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="timon-window-layer fixed inset-0 z-50 bg-black/10 data-[state=open]:animate-in data-[state=open]:fade-in-0 dark:bg-black/40" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          data-project-panel=""
          onOpenAutoFocus={(event) => {
            // Radix would focus the first button, the head's "…", and ring it as if
            // the person had tabbed there: the open field takes the focus, else the panel.
            event.preventDefault();
            const panel = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
            (panel?.querySelector<HTMLElement>('[data-project-field-editor] input') ?? panel)?.focus();
          }}
          onEscapeKeyDown={(event) => {
            if (document.activeElement?.closest('[data-project-field-editor]')) event.preventDefault();
          }}
          className="timon-below-window-band fixed bottom-2 right-2 top-2 z-50 flex w-[min(460px,calc(100vw-1rem))] flex-col overflow-hidden rounded-2xl bg-popover text-popover-foreground shadow-elev-3 outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-right-8 data-[state=open]:duration-200"
        >
          <NativeViewCover />
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/** The panel on a phone: the pages' drawer from the bottom, nearly as tall as the page, under the dialogs it opens. */
function PhoneFrame({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }): ReactElement {
  const id = useId();
  const frame = useRef<HTMLSpanElement>(null);
  // Portalled with its probe: a card's own box (a blur, a transform) would otherwise be what the probe measures.
  return createPortal(
    <>
      <PageFrameProbe ref={frame} />
      <BottomSheet
        id={id}
        name="project-panel"
        title={title}
        onClose={onClose}
        frame={frame}
        dragFrom="head"
        fill={0.9}
        under
        initialFocus={(panel) => panel.querySelector<HTMLElement>('[data-project-field-editor] input') ?? panel}
      >
        <div className="flex min-h-0 flex-1 flex-col" data-project-panel="">{children}</div>
      </BottomSheet>
    </>,
    document.body,
  );
}
