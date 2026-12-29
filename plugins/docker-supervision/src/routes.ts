/**
 * State and control of a project's containers, at the paths the interface,
 * the CLI and the agents already call.
 */
import type { Router } from 'express';
import { act, getStatus, isDockerAction, listStatuses, rebuild } from './docker.js';
import { timon } from './timon.js';

/**
 * Reading follows the card of the chat and the project cards of
 * `/agents`, which show the same status. Driving the containers is a project
 * edit, like pushing its code: seeing the card is not enough.
 */
const READ_DOCKER = ['projects:manage', 'widget:docker-supervision', 'plugin:docker-supervision', 'plugin:@timon/docker-supervision', 'page:/agents'];

export function registerRoutes(app: Router): void {
  const { rejectIfDenied, rejectUnlessAny, viewerFromRequest } = timon.identity;
  const { apiError } = timon.kit;

  app.get('/api/docker', (req, res) => {
    if (rejectUnlessAny(req, res, READ_DOCKER)) return;
    // Project sharing: one entry per project, only those the caller sees.
    const visible = timon.projects.visibleProjectSlugs(viewerFromRequest(req));
    try { res.json({ services: listStatuses().filter((s) => visible === null || visible.has(s.slug)) }); }
    catch (err) { res.status(500).json(apiError('docker_status_failed', (err as Error).message, { detail: (err as Error).message })); }
  });

  app.get('/api/docker/:slug', (req, res) => {
    if (rejectUnlessAny(req, res, READ_DOCKER)) return;
    try { res.json({ docker: getStatus(req.params.slug) }); }
    catch (err) { res.status(400).json(apiError('docker_status_failed', (err as Error).message, { detail: (err as Error).message })); }
  });

  app.post('/api/docker/:slug/rebuild', (req, res) => {
    if (rejectIfDenied(req, res, 'projects:manage')) return;
    const body = (req.body ?? {}) as { container?: unknown };
    const target = typeof body.container === 'string' && body.container ? body.container : undefined;
    try {
      rebuild(req.params.slug, target);
      res.json({ started: true });
    } catch (err) { res.status(400).json(apiError('docker_rebuild_failed', (err as Error).message, { detail: (err as Error).message })); }
  });

  app.post('/api/docker/:slug/:action', (req, res) => {
    if (rejectIfDenied(req, res, 'projects:manage')) return;
    const { action } = req.params;
    if (!isDockerAction(action)) {
      res.status(400).json(apiError('docker_action_invalid', 'action must be start|stop|restart'));
      return;
    }
    const body = (req.body ?? {}) as { container?: unknown };
    const target = typeof body.container === 'string' && body.container ? body.container : undefined;
    try { res.json({ docker: act(req.params.slug, action, target) }); }
    catch (err) { res.status(400).json(apiError('docker_action_failed', (err as Error).message, { detail: (err as Error).message })); }
  });
}
