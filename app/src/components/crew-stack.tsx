'use client';

/** The people and agents who run a pipeline, as overlapping faces: in the series planner and in a project's settings. */

import type { ReactNode } from 'react';
import { AgentAvatar, type AgentIdentity } from '@/components/agent-avatar';
import type { SeriesPlanRole } from '@/components/series-plan-form';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { UserAvatar } from '@/components/user-avatar';
import { hasKey, t } from '@/lib/i18n';
import { memberRoles, type CrewMember, type CrewStepRef } from '@/lib/series-plan-crew';
import { cn } from '@/lib/utils';

const FOCUS_RING = 'outline-none focus-visible:ring-2 focus-visible:ring-primary/50';

/** One face of a bloc's crew, as the card draws it: its tooltip lines name
 *  the step(s) it runs and the model each runs with. */
export type CrewFace = { key: string; name: string; lines: string[]; changed: boolean; face: ReactNode };

/** Past this many faces, the last ones fold into a `+N`: a narrow card keeps
 *  the Customise button on the row. */
const CREW_SHOWN = 4;

/** The tooltip of a face: the name, then one line per step. */
const CREW_TIP = 'max-w-72 rounded-md bg-popover px-2.5 py-1.5 text-[11.5px] leading-snug text-popover-foreground shadow-elev-2';

function CrewTip({ label, name, lines, children }: { label: string; name: string; lines: readonly string[]; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span role="img" tabIndex={0} aria-label={label} className={cn('block rounded-full', FOCUS_RING)}>{children}</span>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={6} className={CREW_TIP}>
        <span className="block font-semibold">{name}</span>
        {lines.map((line) => <span key={line} className="block text-muted-foreground">{line}</span>)}
      </TooltipContent>
    </Tooltip>
  );
}

/**
 * The agents (and people) who will run a bloc's pipeline, as overlapping
 * faces between the Pipeline menu and the Customise button. Read-only; each
 * face is reachable by keyboard and named for a screen reader with what its
 * tooltip says. A face whose model a change for this series touches wears the
 * accent ring, the signal of the Customised dot. A project's default
 * pipeline shows its crew the same way (`project-default-pipeline-setting.tsx`).
 */
export function CrewStack({ bloc, faces }: { bloc: string; faces: readonly CrewFace[] }) {
  if (faces.length === 0) return null;
  const folds = faces.length > CREW_SHOWN;
  const shown = folds ? faces.slice(0, CREW_SHOWN - 1) : faces;
  const hidden = folds ? faces.slice(CREW_SHOWN - 1) : [];
  const ring = (changed: boolean) => cn('rounded-full ring-2', changed ? 'ring-primary' : 'ring-transparent');
  const more = t('taskForm.seriesPlan.crew.more', { count: hidden.length });
  const moreLabel = t('taskForm.seriesPlan.crew.moreLabel', { count: hidden.length, names: hidden.map((f) => f.name).join(', ') });
  return (
    <TooltipProvider delayDuration={200} skipDelayDuration={200}>
      <ul
        aria-label={t('taskForm.seriesPlan.crew.label', { bloc })}
        className="m-0 flex h-8 flex-none list-none items-center p-0 pl-0.5"
        data-testid="bloc-crew"
      >
        {shown.map((f) => (
          <li key={f.key} className="-ml-2 first:ml-0 hover:z-10 focus-within:z-10 max-[520px]:-ml-3 max-[520px]:first:ml-0" data-crew-member={f.key} data-changed={f.changed ? 'true' : undefined}>
            <CrewTip label={[f.name, ...f.lines].join('. ')} name={f.name} lines={f.lines}>
              <span className={cn('block', ring(f.changed))}>{f.face}</span>
            </CrewTip>
          </li>
        ))}
        {hidden.length > 0 && (
          <li className="-ml-2 max-[520px]:-ml-3" data-crew-more={hidden.length} data-changed={hidden.some((f) => f.changed) ? 'true' : undefined}>
            <CrewTip label={moreLabel} name={more} lines={hidden.map((f) => f.name)}>
              <span className={cn('grid size-6 place-items-center bg-muted text-[10px] font-semibold text-muted-foreground', ring(hidden.some((f) => f.changed)))}>
                {more}
              </span>
            </CrewTip>
          </li>
        )}
      </ul>
    </TooltipProvider>
  );
}

/** A step's name in a tooltip: its kind for the built-in kinds, else its id
 *  (a step made from a template has the generic kind of its task). */
function crewStepLabel(ref: CrewStepRef): string {
  if (ref.kind === 'mission') return t('taskForm.seriesPlan.crew.pilot');
  const key = `kanbanPipelines.kind.${ref.kind}`;
  return ['code', 'review', 'merge', 'doc', 'human'].includes(ref.kind) && hasKey(key) ? t(key) : ref.step;
}

/**
 * The faces of a bloc's crew: each member's name, a line per step with the
 * model it runs with (the bloc's pick, else what the Models tab inherits),
 * and whether a change for this series touches it. `model` null: the lines
 * name the steps only (no series, no model picked yet).
 */
export function crewFaces(
  members: readonly CrewMember[],
  identityOf: (name: string) => AgentIdentity,
  model: (role: SeriesPlanRole) => string | null,
  changedRole: (role: SeriesPlanRole) => boolean,
): CrewFace[] {
  return members.map((m) => {
    const changed = memberRoles(m).some(changedRole);
    const lines = m.steps.map((s) => {
      if (m.type === 'person') return t('taskForm.seriesPlan.crew.personStep', { step: crewStepLabel(s) });
      const runs = s.role ? model(s.role) : null;
      const line = runs ? t('taskForm.seriesPlan.crew.step', { step: crewStepLabel(s), model: runs }) : crewStepLabel(s);
      return s.shared > 1 ? t('taskForm.seriesPlan.crew.shared', { line, count: s.shared }) : line;
    });
    if (changed) lines.push(t('taskForm.seriesPlan.crew.changed'));
    if (m.type === 'person') {
      const name = m.person.you ? t('taskForm.seriesPlan.crew.you') : m.person.name ?? t('taskForm.seriesPlan.crew.someone');
      return {
        key: m.key, name, lines, changed,
        face: <UserAvatar user={{ name, email: '', avatar_url: m.person.avatar_url }} className="size-6" />,
      };
    }
    const identity = identityOf(m.name);
    return {
      key: `agent:${m.name}`, name: identity.label, lines, changed,
      face: <AgentAvatar identity={identity} size="sm" roleBadge={false} live={false} />,
    };
  });
}
