/**
 * Writing a Kanban pipeline: the right it takes, what is judged beyond the
 * shape, and how a refusal names the step. The routes and the proposals of the
 * agents go through the same.
 */
import type { Request } from 'express';
import type { KanbanPipelineWriteOptions, KanbanPipelineIssue } from '../kanban-pipelines.js';
import { isPrivilegedCaller, overrideAuthority, pipelineLlmRefusal } from '../users/privileged-overrides.js';

/** The right that writes a Kanban pipeline (`users/permission-catalog.ts`). */
export const KANBAN_PIPELINES_MANAGE = 'kanban-pipelines:manage';

/**
 * What a write judges beyond the shape: the backends the steps select, under
 * the writer's own override grid (`pipelineLlmRefusal`). `kanban-pipelines:manage`
 * is delegable apart from `agents:privileged-config`, so holding it must not
 * select a backend the task routes would refuse the same account.
 */
export function writeOptions(req: Request): KanbanPipelineWriteOptions {
  if (isPrivilegedCaller(req)) return {};
  const authority = overrideAuthority(req);
  return { authorize: (def) => pipelineLlmRefusal(def.steps, authority) };
}

type RouteIssue = KanbanPipelineIssue & { step?: string };

/**
 * The step id an issue's path points into, read from what the caller sent
 * (`steps.<i>`), so a person reads "step review" rather than an index. Only a
 * string id that the schema would accept is repeated: never a free value.
 */
function stepIdAt(steps: unknown, index: unknown): string | undefined {
  if (!Array.isArray(steps) || typeof index !== 'number') return undefined;
  const step: unknown = steps[index];
  if (!step || typeof step !== 'object') return undefined;
  const id = (step as { id?: unknown }).id;
  // The step id rule of `pipeline-definition.ts`.
  return typeof id === 'string' && /^[a-z][a-z0-9_-]{0,39}$/.test(id) ? id : undefined;
}

export function locatedIssues(issues: KanbanPipelineIssue[], steps: unknown): RouteIssue[] {
  return issues.map((issue) => {
    // When the id itself is what is refused (a duplicate, a reserved one),
    // the path's index locates the step: the id is not repeated.
    const step = issue.path[0] === 'steps' && issue.path[2] !== 'id' ? stepIdAt(steps, issue.path[1]) : undefined;
    return step ? { ...issue, step } : issue;
  });
}

export function describeIssues(issues: RouteIssue[]): string {
  return issues.map((issue) => {
    const where = issue.path.length ? issue.path.join('.') : '';
    const label = issue.step ? `step "${issue.step}" (${where})` : where;
    return label ? `${label}: ${issue.message}` : issue.message;
  }).join('; ');
}
