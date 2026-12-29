/** The progress of the productions under way, at the path the chat card polls. */
import type { Router } from 'express';
import { readVideoFactoryProgress } from './progress.js';
import { timon } from './timon.js';

export function registerRoutes(app: Router): void {
  app.get('/api/video-factory/progress', (req, res) => {
    if (timon.identity.rejectUnlessAny(req, res, ['projects:manage', 'widget:video-factory', 'plugin:video-factory', 'plugin:@timon/video-factory'])) return;
    res.json(readVideoFactoryProgress());
  });
}
