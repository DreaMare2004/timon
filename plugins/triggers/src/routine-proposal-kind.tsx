/**
 * A routine an agent set up, in the conversation: what it does, when, and with
 * which agent, then "Turn on" or "Not now". The daemon switches it on while it
 * claims the card (`applyOnServer`), after checking that the routine is still
 * the one shown here; the browser writes nothing.
 *
 * So the card shows everything a run is made of. What is out of the ordinary
 * (extra tools, a project…) has its line only when there is some: the usual
 * routine reads in three.
 */

import { createElement, type ReactElement } from 'react';
import { dateTimeFormat, scopedToPackage, useAgentLabels, type ApplyResult, type ProposalKindRenderer } from '@timon/system';
import { formatList, t } from '@timon/ui';
import { scheduleText } from './automation-text.js';

type ShownRoutine = {
  name: string;
  agent: string;
  prompt: string;
  taskType: string;
  cron: string;
  timeZone: string | null;
  project: string | null;
  strictAgent: boolean;
  skills: string[];
  mcpServers: string[];
  tools: string[];
};

const text = (value: unknown): string | null => (typeof value === 'string' && value ? value : null);
const names = (value: unknown): string[] => (Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : []);

export function parseRoutineProposal(payload: unknown): ShownRoutine | null {
  if (typeof payload !== 'object' || payload === null) return null;
  const p = payload as Record<string, unknown>;
  const [name, agent, prompt, cron] = [text(p.name), text(p.agent), text(p.prompt), text(p.cron)];
  if (!name || !agent || !prompt || !cron) return null;
  return {
    name, agent, prompt, cron, taskType: text(p.taskType) ?? 'chore', timeZone: text(p.timeZone), project: text(p.project),
    strictAgent: p.strictAgent === true, skills: names(p.skills), mcpServers: names(p.mcpServers), tools: names(p.tools),
  };
}

/** The hours are the daemon's: its zone is named only when this browser reads another clock. */
function whenText(routine: ShownRoutine): string {
  const when = scheduleText(routine.cron);
  const here = dateTimeFormat({}).resolvedOptions().timeZone;
  return routine.timeZone && routine.timeZone !== here ? t('routineProposal.inZone', { when, zone: routine.timeZone }) : when;
}

function details(routine: ShownRoutine): string[] {
  return [
    ...(routine.project ? [t('routineProposal.project', { project: routine.project })] : []),
    ...(routine.taskType !== 'chore' ? [t('routineProposal.taskType', { type: routine.taskType })] : []),
    ...(routine.tools.length ? [t('routineProposal.tools', { names: formatList(routine.tools) })] : []),
    ...(routine.skills.length ? [t('routineProposal.skills', { names: formatList(routine.skills) })] : []),
    ...(routine.mcpServers.length ? [t('routineProposal.mcpServers', { names: formatList(routine.mcpServers) })] : []),
    ...(routine.strictAgent ? [t('routineProposal.strictAgent')] : []),
  ];
}

function RoutinePreview({ payload }: { payload: unknown; titleOf: (id: string) => string }): ReactElement {
  const labelOf = useAgentLabels();
  const routine = parseRoutineProposal(payload);
  if (!routine) return <p className="text-[12.5px] text-muted-foreground">{t('layoutProposal.unknownKind')}</p>;
  const lines = details(routine);
  return (
    <div className="flex min-w-0 flex-col gap-2 text-[13px]" data-routine-proposal>
      <div className="flex min-w-0 flex-col gap-0.5 [overflow-wrap:anywhere]">
        <span className="font-medium">{routine.name}</span>
        <span className="tabular-nums">{whenText(routine)}</span>
        <span className="text-muted-foreground">{t('routineProposal.agent', { agent: labelOf(routine.agent) })}</span>
      </div>
      <p className="max-h-48 overflow-y-auto whitespace-pre-wrap rounded-lg bg-muted/50 px-2.5 py-2 text-[12.5px] [overflow-wrap:anywhere]">{routine.prompt}</p>
      {lines.length > 0 && (
        <ul className="flex flex-col gap-0.5 text-[12px] text-muted-foreground [overflow-wrap:anywhere]">
          {lines.map((line) => <li key={line}>{line}</li>)}
        </ul>
      )}
    </div>
  );
}

/** The daemon switched it on while claiming the card: nothing left to write. */
async function applyRoutine(): Promise<ApplyResult> {
  return { ok: true, missing: [] };
}

/** `plugin`: the package that paints it, whose styles it wears (`scope.tsx`). */
export function routineProposalRenderer(plugin: string): ProposalKindRenderer {
  return {
    Preview: scopedToPackage(plugin, RoutinePreview),
    replacementKey: (payload) => payload && typeof payload === 'object' && 'routineId' in payload ? text(payload.routineId) : null,
    apply: applyRoutine,
    applyLabel: 'routineProposal.turnOn',
    labels: {
      badge: 'routineProposal.badge',
      title: 'routineProposal.title',
      titleFrom: 'routineProposal.title',
      applied: 'routineProposal.applied',
      stateApplied: 'routineProposal.stateApplied',
      dismiss: 'routineProposal.notNow',
      stale: 'routineProposal.stale',
      forbidden: 'routineProposal.forbidden',
      policyRefused: 'routineProposal.policyRefused',
    },
  };
}
