/** State and control of the index watchers, at the paths the interface, the CLI and the agents already call. */
import type { Router } from 'express';
import { getStatus, initProject, listStatuses, rebuildProject, startWatcher, stopWatcher, tailWatcherLog } from './watchers.js';
import { timon } from './timon.js';

/**
 * Reading follows the card of the chat and the project cards of
 * `/agents`, which show the same status. Driving the watchers is a project
 * edit, like pushing its code: seeing the card is not enough.
 */
const READ_GREPAI = ['projects:manage', 'widget:grepai', 'plugin:grepai', 'plugin:@timon/grepai', 'page:/agents'];

export function registerRoutes(app: Router): void {
  const { rejectIfDenied, rejectUnlessAny, viewerFromRequest } = timon.identity;
  const { apiError } = timon.kit;

  app.get('/api/grepai', (req, res) => {
    if (rejectUnlessAny(req, res, READ_GREPAI)) return;
    // Project sharing: one watcher per project, only those the caller sees.
    const visible = timon.projects.visibleProjectSlugs(viewerFromRequest(req));
    try { res.json({ watchers: listStatuses().filter((w) => visible === null || visible.has(w.slug)) }); }
    catch (err) { res.status(500).json(apiError('grepai_status_failed', (err as Error).message, { detail: (err as Error).message })); }
  });

  app.get('/api/grepai/:slug', (req, res) => {
    if (rejectUnlessAny(req, res, READ_GREPAI)) return;
    try { res.json({ watcher: getStatus(req.params.slug), log: tailWatcherLog(req.params.slug) }); }
    catch (err) { res.status(400).json(apiError('grepai_status_failed', (err as Error).message, { detail: (err as Error).message })); }
  });

  app.post('/api/grepai/:slug/start', async (req, res) => {
    if (rejectIfDenied(req, res, 'projects:manage')) return;
    try { res.json({ watcher: await startWatcher(req.params.slug) }); }
    catch (err) { res.status(400).json(apiError('grepai_start_failed', (err as Error).message, { detail: (err as Error).message })); }
  });

  app.post('/api/grepai/:slug/init', async (req, res) => {
    if (rejectIfDenied(req, res, 'projects:manage')) return;
    try { res.json({ watcher: await initProject(req.params.slug) }); }
    catch (err) { res.status(400).json(apiError('grepai_init_failed', (err as Error).message, { detail: (err as Error).message })); }
  });

  app.post('/api/grepai/:slug/rebuild', async (req, res) => {
    if (rejectIfDenied(req, res, 'projects:manage')) return;
    try { res.json({ watcher: await rebuildProject(req.params.slug) }); }
    catch (err) { res.status(400).json(apiError('grepai_rebuild_failed', (err as Error).message, { detail: (err as Error).message })); }
  });

  app.post('/api/grepai/:slug/stop', async (req, res) => {
    if (rejectIfDenied(req, res, 'projects:manage')) return;
    try { res.json({ watcher: await stopWatcher(req.params.slug) }); }
    catch (err) { res.status(400).json(apiError('grepai_stop_failed', (err as Error).message, { detail: (err as Error).message })); }
  });
}
