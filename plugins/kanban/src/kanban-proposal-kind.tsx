/**
 * An agent proposes a Kanban pipeline or a step template
 * (`kanban_pipeline_propose`, `kanban_step_propose`). The shared proposal card
 * shows it read-only; Create (or Apply, for a change) is claimed by the
 * daemon, which stores it inside the claim with this person's own rights
 * (`applyOnServer`): the browser writes nothing. "Open in the editor" hands
 * it to the pipelines page as an unsaved draft instead, and leaves the card
 * as it is.
 */

import { createElement, type ReactElement } from 'react';
import { scopedToPackage, type ApplyResult, type ProposalKindRenderer } from '@timon/system';
import { t } from '@timon/ui';
import { parseKanbanProposal, type KanbanProposal, type ProposalHandoff } from './kanban-proposal-model.js';
import { PipelineProposalPreview, TemplateProposalPreview } from './kanban-proposal-preview.js';
import { handOff, handoffHref } from './proposal-handoff.js';
import { templateBody } from './step-library-api.js';

function KanbanProposalPreview({ payload }: { payload: unknown; titleOf: (id: string) => string }): ReactElement {
  const proposal = parseKanbanProposal(payload);
  if (!proposal) return <p className="text-[12.5px] text-muted-foreground">{t('layoutProposal.unknownKind')}</p>;
  return proposal.target === 'pipeline' ? <PipelineProposalPreview proposal={proposal} /> : <TemplateProposalPreview proposal={proposal} />;
}

/** "New pipeline “Careful”", "Change of the step “Audit”"… */
export function kanbanProposalTitle(payload: unknown): string | null {
  const p = parseKanbanProposal(payload);
  if (!p) return null;
  const key = `kanbanPipelines.proposal.title.${p.target}.${p.op}`;
  return t(key, { name: p.proposed.name });
}

/** What "Open in the editor" hands the pipelines page. */
export function handoffOf(p: KanbanProposal): ProposalHandoff {
  const baseCreatedAt = p.op === 'update' ? p.baseCreatedAt : null;
  if (p.target === 'pipeline') {
    return {
      target: 'pipeline', id: p.op === 'update' ? p.id : null, version: p.baseVersion ?? p.proposed.version, baseCreatedAt,
      name: p.proposed.name, steps: p.proposed.steps, ...(p.proposed.landing ? { landing: p.proposed.landing } : {}),
    };
  }
  return { target: 'step', id: p.op === 'update' ? p.id : null, version: p.op === 'update' ? p.baseVersion : null, baseCreatedAt, body: templateBody(p.proposed) };
}

/** The daemon stored it while claiming the card: nothing left to write. */
async function applyKanbanProposal(): Promise<ApplyResult> {
  return { ok: true, missing: [] };
}

export const KANBAN_PROPOSAL_RENDERER: ProposalKindRenderer = {
  Preview: scopedToPackage('kanban', KanbanProposalPreview),
  apply: applyKanbanProposal,
  applyLabelOf: (payload) => (parseKanbanProposal(payload)?.op === 'update' ? 'kanbanPipelines.proposal.apply' : 'kanbanPipelines.proposal.create'),
  titleOf: kanbanProposalTitle,
  secondary: {
    label: 'kanbanPipelines.proposal.openInEditor',
    run: (payload, navigate) => {
      const p = parseKanbanProposal(payload);
      if (!p) return;
      const next = handoffOf(p);
      handOff(next);
      navigate(handoffHref(next));
    },
  },
  labels: {
    badge: 'kanbanPipelines.proposal.badge',
    applied: 'kanbanPipelines.proposal.applied',
    stateApplied: 'kanbanPipelines.proposal.stateApplied',
    dismiss: 'kanbanPipelines.proposal.dismiss',
    stale: 'kanbanPipelines.proposal.stale',
    forbidden: 'kanbanPipelines.proposal.forbidden',
  },
};
