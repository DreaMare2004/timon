/** The routes behind the "Open a terminal" button and "Show in system explorer" of the Files widget. */
import type { Router } from 'express';
import {
  hostHasGui,
  isTerminalEnabled,
  openTerminal,
  terminalCommand,
  terminalStatus,
} from './terminal.js';
import { timon } from './timon.js';

export function registerRoutes(app: Router): void {
  timon.agents.normalizeAgentNameParam(app);
  app.post('/api/agents/:name/files/reveal', async (req, res) => {
    // `client: 'desktop'` is the Electron app saying it can show the path on
    // the user's desktop itself when this daemon has no session to do it in.
    const body = (req.body ?? {}) as { path?: unknown; client?: unknown };
    const rel = typeof body.path === 'string' ? body.path : '';
    try {
      res.json(await timon.agents.revealAgentPath(req.params.name, rel, { clientCanOpen: body.client === 'desktop' }));
    } catch (err) {
      if (err instanceof timon.agents.RevealUnavailableError) {
        res.status(409).json({ error: err.message, code: err.code });
        return;
      }
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.get('/api/terminal', (_req, res) => {
    res.json(terminalStatus());
  });

  app.post('/api/terminal/open', (req, res) => {
    // 501, not 500: this host does not implement a desktop terminal.
    // 409 would imply a temporary conflict; retrying will not grow a `gui`.
    if (!hostHasGui()) {
      res.status(501).json({ ok: false, error: 'host has no gui capability', reason: 'no_gui' });
      return;
    }
    if (!isTerminalEnabled()) {
      res.status(403).json({ error: 'terminal opening is disabled (TIMON_TERMINAL_ENABLED)' });
      return;
    }
    const cwd = (req.body ?? {}).cwd;
    if (typeof cwd !== 'string' || !cwd.trim()) {
      res.status(400).json({ error: 'cwd is required' });
      return;
    }
    // The path comes from the client: only open what Timon already knows.
    if (!timon.projects.isKnownCwd(cwd)) {
      res.status(400).json(timon.kit.apiError('path_unknown', 'path unknown to Timon (neither an agent cwd nor a task worktree)'));
      return;
    }
    const out = openTerminal(cwd);
    if (!out.ok) { res.status(500).json(out); return; }
    // Immediate reply: the process hands off to the existing instance and
    // exits, so waiting on its status would not prove the window opened.
    res.json({ ok: true, cwd, command: terminalCommand() });
  });
}
