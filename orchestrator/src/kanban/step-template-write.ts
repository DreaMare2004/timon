/** Writing a Kanban step template: what is judged beyond the shape, for the routes and for the proposals. */
import type { Request } from 'express';
import type { KanbanStepTemplateWriteOptions } from '../kanban-step-templates.js';
import { isPrivilegedCaller, overrideAuthority, pipelineLlmRefusal } from '../users/privileged-overrides.js';

/** The writer's own override grid judges the models a template selects. */
export function writeOptions(req: Request): KanbanStepTemplateWriteOptions {
  if (isPrivilegedCaller(req)) return {};
  const authority = overrideAuthority(req);
  return { authorize: (t) => pipelineLlmRefusal([t], authority) };
}
