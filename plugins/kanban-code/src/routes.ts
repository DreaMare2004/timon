/**
 * Module `kanban-code` — the "code" half of the Kanban: git worktrees per task,
 * integration. Tier `dev`, requires the `git` binary.
 *
 * Routes extracted verbatim from `index.ts` (step 1.4). The project's git
 * routes (status, checkout, remote, an agent's repo) moved to `@timon/git`
 * (TODO #275).
 *
 * Every route here writes (TODO #787): identity 401, `kanban:write` 403, a
 * strict body 400, then a task the caller cannot see 404 — the order of the
 * task routes, so a refused caller learns neither the shape nor the task.
 */
import type { Response, Router } from 'express';
import { timon } from './timon.js';

export function registerRoutes(app: Router): void {
  const answer = (res: Response, err: unknown): void => {
    if (!(err instanceof timon.code.WorktreeServiceError)) throw err;
    // One literal per code: the translation check reads them.
    if (err.code === 'busy') res.status(409).json(timon.kit.apiError('worktree_busy', err.message));
    else if (err.code === 'invalid') res.status(400).json(timon.kit.apiError('worktree_invalid', err.message, { detail: err.message }));
    else res.status(500).json(timon.kit.apiError('worktree_failed', err.message, { detail: err.message }));
  };

  app.post('/api/tasks/:id/worktree', async (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, 'kanban:write')) return;
    const parsed = timon.code.parseWorktreeCreateBody(req.body);
    if (!parsed.ok) { res.status(400).json(timon.kit.apiError('task_body_invalid', parsed.error, { detail: parsed.error })); return; }
    const scope = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req));
    const task = scope.getTask(req.params.id);
    if (!task) { res.status(404).json(timon.kit.apiError('not_found', 'not found')); return; }
    if (timon.kanban.rejectCrossProject(req, res, task)) return;
    const base = parsed.value.base;
    try {
      res.json({ worktree: await timon.code.createTaskWorktree(task, base, scope.getTask) });
    } catch (err) { answer(res, err); }
  });

  app.delete('/api/tasks/:id/worktree', async (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    // A merger disposes of its own worktree as part of closing (the
    // `timon-worktree` skill runs `timon worktree dispose` after
    // `timon task done`: the removal refuses a task that is not DONE): its own
    // task needs no `kanban:write`, like the close.
    if (!timon.kanban.isOwnMissionTask(req, req.params.id) && timon.identity.rejectIfDenied(req, res, 'kanban:write')) return;
    const task = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req)).getTask(req.params.id);
    if (!task) { res.status(404).json(timon.kit.apiError('not_found', 'not found')); return; }
    if (timon.kanban.rejectCrossProject(req, res, task)) return;
    try {
      // Idempotent: no worktree to dispose is fine (`disposed: false`). A
      // `force` query from an older client is ignored: nothing is forced.
      res.json({ ok: true, ...(await timon.code.disposeTaskWorktree(task)) });
    } catch (err) { answer(res, err); }
  });

  // TIM-0113 — the board's "Detach the worktree": folder removed, branch kept.
  app.post('/api/tasks/:id/worktree/detach', async (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    if (timon.identity.rejectIfDenied(req, res, 'kanban:write')) return;
    const parsed = timon.code.parseWorktreeDetachBody(req.body);
    if (!parsed.ok) { res.status(400).json(timon.kit.apiError('task_body_invalid', parsed.error, { detail: parsed.error })); return; }
    const scope = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req));
    const task = scope.getTask(req.params.id);
    if (!task) { res.status(404).json(timon.kit.apiError('task_not_found', 'Task not found.')); return; }
    if (timon.kanban.rejectCrossProject(req, res, task)) return;
    try {
      res.json({ ok: true, ...(await timon.code.detachTaskWorktree(task, {
        discard: parsed.value.discard,
        canDetach: (owner) => scope.getTask(owner.id) !== undefined && timon.kanban.crossProjectRefusal(req, owner) === null,
      })) });
    } catch (err) { answer(res, err); }
  });

  app.post('/api/tasks/:id/merged-sha', (req, res) => {
    if (!timon.identity.requireAuth(req, res)) return;
    // A mission may record the sha of the task it runs, like its closing.
    // `timon task done --merged-sha` sends it inside the closing PUT instead, so a
    // refused closing never leaves a sha behind; this route stays for others.
    if (!timon.kanban.isOwnMissionTask(req, req.params.id) && timon.identity.rejectIfDenied(req, res, 'kanban:write')) return;
    const parsed = timon.code.parseMergedShaBody(req.body);
    if (!parsed.ok) { res.status(400).json(timon.kit.apiError('task_body_invalid', parsed.error, { detail: parsed.error })); return; }
    const scope = timon.kanban.scopedDb(timon.identity.viewerFromRequest(req));
    const task = scope.getTask(req.params.id);
    if (!task) { res.status(404).json(timon.kit.apiError('not_found', 'not found')); return; }
    if (timon.kanban.rejectCrossProject(req, res, task)) return;
    const sha = typeof parsed.value.sha === 'string' ? parsed.value.sha : undefined;
    if (!sha || !/^[0-9a-f]{7,40}$/i.test(sha)) {
      res.status(400).json(timon.kit.apiError('sha_invalid', 'sha (7-40 hex chars) required'));
      return;
    }
    // A merge that is not proven is refused before a wrong sha lands on the
    // task (TODO #1012).
    // The sha of a PR task is the tip it published: none before `pr open`.
    const prRefusal = timon.kanban.pullRequestCloseRefusal(task);
    if (prRefusal) { res.status(409).json(timon.kit.apiError('pr_not_opened', prRefusal, { detail: prRefusal })); return; }
    const refusal = timon.kanban.mergeCloseRefusal(task, sha);
    if (refusal) { res.status(409).json(timon.kit.apiError('merge_not_proven', refusal, { detail: refusal })); return; }
    timon.kanban.db.setTaskMergedSha(task.id, sha);
    res.json({ task: scope.getTask(task.id) });
  });
}
