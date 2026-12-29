/** The state of the daemon's own service, and the two gestures that end this process. */
import type { Router } from 'express';
import { timon } from './timon.js';

/**
 * Restarting takes every live mission with it, so it is `settings:write`, which
 * the mission token cap does not hold. Reading follows the card (TODO #645).
 * `control` is a parameter for the test: the real ones would stop the daemon.
 */
const READ_SELF = ['settings:write', 'widget:orchestrator-self', 'plugin:orchestrator-self', 'plugin:@timon/orchestrator-self'];

export function registerRoutes(app: Router): void {
  const { rejectIfDenied, rejectUnlessAny } = timon.identity;
  const { service } = timon;

  app.get('/api/orchestrator/self', (req, res) => {
    if (rejectUnlessAny(req, res, READ_SELF)) return;
    try { res.json({ orchestrator: service.status() }); }
    catch (err) { res.status(500).json({ error: (err as Error).message }); }
  });

  app.post('/api/orchestrator/self/restart', (req, res) => {
    if (rejectIfDenied(req, res, 'settings:write')) return;
    // Answers BEFORE triggering the restart: the restart kills this process.
    res.json({ restarting: true });
    service.restart();
  });

  app.post('/api/orchestrator/self/rebuild', (req, res) => {
    if (rejectIfDenied(req, res, 'settings:write')) return;
    try {
      service.rebuild();
      res.json({ started: true });
    } catch (err) { res.status(400).json({ error: (err as Error).message }); }
  });
}
