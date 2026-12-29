/**
 * Routes of the nightly dream pass and of the project scoring: the paths, the
 * status codes and the payloads they always had.
 */
import type { Router } from 'express';
import { timon } from './timon.js';

export function registerRoutes(app: Router): void {
  const { dreams, projects } = timon;
  const { apiError } = timon.kit;
  const { viewerFromRequest } = timon.identity;

  app.post('/api/projects/score', (req, res) => {
    const force = req.query.force !== '0';
    dreams.runScoringNow(force)
      .then((r) => res.json({ ok: true, ...r }))
      .catch((err) => res.status(500).json(apiError('project_scoring_failed', (err as Error).message, { detail: (err as Error).message })));
  });

  app.get('/api/dreams', (req, res) => {
    try {
      const status = typeof req.query.status === 'string' ? req.query.status : undefined;
      res.json(dreams.list(viewerFromRequest(req), status));
    } catch (err) { res.status(500).json(apiError('dreams_read_failed', (err as Error).message, { detail: (err as Error).message })); }
  });

  app.post('/api/dreams/:id/decide', (req, res) => {
    const id = Number(req.params.id);
    const body = (req.body ?? {}) as { status?: string; snooze_days?: number };
    const status = body.status;
    if (status !== 'accepted' && status !== 'rejected' && status !== 'snoozed') {
      res.status(400).json(apiError('dream_status_invalid', 'status must be accepted|rejected|snoozed'));
      return;
    }
    const snoozeUntil = status === 'snoozed'
      ? Date.now() + (Number(body.snooze_days) || 14) * 86400_000
      : null;
    const row = dreams.decide(viewerFromRequest(req), id, status, snoozeUntil);
    if (!row) { res.status(404).json(apiError('dream_not_found', 'dream not found')); return; }
    res.json({ ok: true, dream: row });
  });

  app.post('/api/dreams/run', (_req, res) => {
    dreams.runDreamNow()
      .then((r) => res.json({ ok: true, ...r }))
      .catch((err) => res.status(500).json(apiError('dream_run_failed', (err as Error).message, { detail: (err as Error).message })));
  });

  app.get('/api/dreams/instructions', (_req, res) => {
    res.json({ text: dreams.readDreamInstructionsRaw() });
  });

  app.put('/api/dreams/instructions', timon.http.textBody('256kb'), (req, res) => {
    try {
      const text = typeof req.body === 'string' ? req.body : '';
      dreams.writeDreamInstructions(text);
      res.json({ ok: true });
    } catch (err) { res.status(500).json(apiError('dream_instructions_save_failed', (err as Error).message, { detail: (err as Error).message })); }
  });

  app.get('/api/dreams/config', (_req, res) => {
    res.json({ enabled: dreams.isDreamEnabled() });
  });

  app.put('/api/dreams/config', (req, res) => {
    try {
      const enabled = (req.body as { enabled?: unknown } | undefined)?.enabled;
      if (typeof enabled !== 'boolean') { res.status(400).json(apiError('enabled_required', 'enabled (boolean) required')); return; }
      dreams.setDreamEnabled(enabled);
      res.json({ enabled });
    } catch (err) { res.status(500).json(apiError('dream_config_save_failed', (err as Error).message, { detail: (err as Error).message })); }
  });

  app.get('/api/projects/scores', (req, res) => {
    try {
      // Project sharing: a member scores only the projects it sees.
      const visible = projects.visibleProjectSlugs(viewerFromRequest(req));
      const rows = projects.listProjectRows().filter((r) => visible === null || visible.has(r.slug));
      const scores = rows.map((r) => {
        const meta = projects.readMeta(r.slug);
        return {
          slug: r.slug,
          name: meta.name || r.name || r.slug,
          color: meta.color || projects.autoColorFor(meta.name || r.slug),
          icon: meta.icon ?? null,
          kind: r.kind ?? null,
          status: r.status,
          revenue_potential: r.revenue_potential,
          revenue_locked: r.revenue_locked === 1,
          progress: r.progress,
          score_rationale: r.score_rationale,
          score_updated_at: r.score_updated_at,
        };
      });
      res.json({ projects: scores });
    } catch (err) {
      res.status(500).json(apiError('project_scores_read_failed', (err as Error).message, { detail: (err as Error).message }));
    }
  });
}
