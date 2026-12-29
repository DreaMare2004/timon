/**
 * Routes of the page watches ("tell me when this page changes"). Every route is
 * the extension's, on its own token (`tcx_…`, checked by the gate in
 * `chrome-extension/auth.ts` before anything else); a watch belongs to the
 * account the token was granted to, and another account's watch is a 404.
 *
 *   GET    /api/chrome-extension/watches               the account's watches
 *   POST   /api/chrome-extension/watches               create one
 *   PATCH  /api/chrome-extension/watches/:id           pause or resume
 *   DELETE /api/chrome-extension/watches/:id
 *   POST   /api/chrome-extension/watches/:id/check     read it now (daemon-read watches)
 *   GET    /api/chrome-extension/watches/:id/history   the last readings
 *   POST   /api/chrome-extension/watches/:id/reading   what the person's Chrome read (browser-read watches)
 *   POST   /api/chrome-extension/watches/:id/ack       the alerts the extension has shown
 */
import type { Request, Response, Router } from 'express';
import type { z as Zod } from 'zod';
import type { WatchRow } from '../../../orchestrator/src/chrome-extension/watch-store.js';
import { timon } from './timon.js';

const { z } = timon.kit;

const intervals = timon.chrome.WATCH_INTERVALS as readonly number[];

const publicUrl = z.string().max(2048).refine((value) => {
  try {
    const url = new URL(value);
    return (url.protocol === 'http:' || url.protocol === 'https:') && !url.username && !url.password && !!url.hostname;
  } catch {
    return false;
  }
}, 'an http(s) address without credentials');

const CreateBody = z.object({
  name: z.string().trim().min(1).max(120),
  url: publicUrl,
  mode: z.enum(timon.chrome.WATCH_MODES),
  target: z.enum(timon.chrome.WATCH_TARGETS),
  selector: z.string().trim().min(1).max(timon.chrome.SELECTOR_MAX).optional(),
  condition: z.enum(timon.chrome.WATCH_CONDITIONS),
  value: z.string().trim().min(1).max(200).optional(),
  interval_min: z.number().int().refine((n) => intervals.includes(n), 'one of the offered frequencies'),
  /** `null` or absent: a notification only. */
  agent: z.string().min(1).max(128).nullable().optional(),
  /** What the person's Chrome already read, for a browser-read watch: the baseline. */
  reading: z.object({ text: z.string().max(timon.chrome.TEXT_MAX) }).strict().optional(),
}).strict().superRefine((b, ctx) => {
  const need = (ok: boolean, path: string, message: string): void => { if (!ok) ctx.addIssue({ code: 'custom', path: [path], message }); };
  need(b.target === 'page' || !!b.selector, 'selector', 'an element or a price needs a selector');
  need(!b.selector || timon.chrome.parseSelector(b.selector) !== null, 'selector', 'this selector is not supported');
  need(b.condition === 'change' || !!b.value, 'value', 'this condition needs a value');
  need(b.condition !== 'below' || (b.target !== 'page' && Number.isFinite(Number((b.value ?? '').replace(',', '.')))), 'condition', 'below needs a price or an element, and a number');
  need(b.mode === 'browser' || b.reading === undefined, 'reading', 'only a browser-read watch carries a reading');
});

const PatchBody = z.object({ paused: z.boolean() }).strict();
const ReadingBody = z.union([
  z.object({ text: z.string().max(timon.chrome.TEXT_MAX) }).strict(),
  z.object({ error: z.enum(['element_not_found', 'login_required', 'fetch_failed', 'not_html']) }).strict(),
]);
const AckBody = z.object({ seq: z.number().int().min(0) }).strict();
const WatchId = z.string().uuid();

function invalid(res: Response, issues?: Zod.ZodIssue[]): void {
  res.status(400).json({ ...timon.kit.apiError('invalid_request', 'invalid request'), ...(issues ? { issues: issues.map((i) => `${i.path.join('.')}: ${i.message}`) } : {}) });
}

function view(row: WatchRow, now: number = Date.now()) {
  return {
    id: row.id, name: row.name, url: row.url, mode: row.mode, target: row.target, selector: row.selector, condition: row.condition, value: row.cond_value,
    interval_min: row.interval_min, agent: row.agent, paused: row.paused === 1, created_at: row.created_at,
    next_check_at: row.next_check_at, last_check_at: row.last_check_at, last_excerpt: row.last_excerpt, last_number: row.last_number,
    last_met: row.last_met === null ? null : row.last_met === 1, last_error: row.last_error,
    // A browser-read watch is due when Chrome has not read it for an interval: the extension reads it next time it can.
    due: row.paused === 0 && row.next_check_at <= now,
    alert: { seq: row.alert_seq, pending: row.alert_seq > row.alert_acked, at: row.alert_at },
  };
}

/** The watch of the account behind the token, or a 404 (someone else's is the same answer as none). */
function ownWatch(req: Request, res: Response): WatchRow | null {
  const id = WatchId.safeParse(req.params.id);
  const row = id.success ? timon.chrome.getWatchOf(timon.chrome.extensionGrant(req)!.user.id, id.data) : undefined;
  if (!row) {
    res.status(404).json(timon.kit.apiError('watch_not_found', 'watch not found'));
    return null;
  }
  return row;
}

export function registerWatchRoutes(app: Router): void {
  app.get('/api/chrome-extension/watches', (req, res) => {
    res.json({ watches: timon.chrome.listWatches(timon.chrome.extensionGrant(req)!.user.id).map((row) => view(row)) });
  });

  app.post('/api/chrome-extension/watches', async (req, res) => {
    const body = CreateBody.safeParse(req.body ?? {});
    if (!body.success) return invalid(res, body.error.issues);
    const b = body.data;
    const grant = timon.chrome.extensionGrant(req)!;
    if (b.agent) {
      if (!timon.agents.names().includes(b.agent)) {
        res.status(404).json(timon.kit.apiError('agent_not_found', 'agent not found'));
        return;
      }
      // Firing starts a conversation with that agent: the account must be allowed to start one.
      if (!timon.identity.requestHasPermission(req, 'missions:spawn')) {
        res.status(403).json(timon.kit.apiError('spawn_not_allowed', 'Starting a conversation is not allowed for this account.'));
        return;
      }
    }
    // A page Timon reads itself is read once before the watch exists: an unreadable one is refused with the reason,
    // so the panel can offer to read it in the person's own Chrome instead.
    let first = b.reading ? { ok: true as const, text: b.reading.text } : null;
    if (b.mode === 'daemon') {
      const read = await timon.chrome.readDaemon({ url: b.url, target: b.target, selector: b.selector ?? null });
      if (!read.ok) {
        res.status(422).json({ ...timon.kit.apiError('watch_unreadable', 'this page cannot be read by Timon'), reason: read.error });
        return;
      }
      first = read;
    }
    let row: WatchRow;
    try {
      row = timon.chrome.insertWatch({
        userId: grant.user.id, name: b.name, url: b.url, mode: b.mode, target: b.target, selector: b.selector ?? null, condition: b.condition,
        condValue: b.value ?? null, intervalMin: b.interval_min, agent: b.agent ?? null,
      });
    } catch (err) {
      if (err instanceof timon.chrome.WatchLimitError) {
        res.status(429).json(timon.kit.apiError('watches_limit', 'Too many watches: delete one first.'));
        return;
      }
      throw err;
    }
    if (first) await timon.chrome.settle(row, first);
    res.status(201).json({ watch: view(timon.chrome.getWatchOf(grant.user.id, row.id) ?? row) });
  });

  app.patch('/api/chrome-extension/watches/:id', (req, res) => {
    const row = ownWatch(req, res);
    if (!row) return;
    const body = PatchBody.safeParse(req.body ?? {});
    if (!body.success) return invalid(res, body.error.issues);
    timon.chrome.setPaused(row.id, body.data.paused);
    res.json({ watch: view(timon.chrome.getWatchOf(row.user_id, row.id)!) });
  });

  app.delete('/api/chrome-extension/watches/:id', (req, res) => {
    const row = ownWatch(req, res);
    if (!row) return;
    timon.chrome.deleteWatch(row.id);
    res.json({ ok: true });
  });

  app.post('/api/chrome-extension/watches/:id/check', async (req, res) => {
    const row = ownWatch(req, res);
    if (!row) return;
    if (row.mode !== 'daemon') {
      res.status(409).json(timon.kit.apiError('watch_browser_mode', 'This watch is read by your own Chrome.'));
      return;
    }
    // The same claim the tick makes: a check already running is not doubled.
    if (!timon.chrome.claimWatch(row.id, Date.now())) {
      res.json({ watch: view(row) });
      return;
    }
    await timon.chrome.settle(row, await timon.chrome.readDaemon(row));
    res.json({ watch: view(timon.chrome.getWatchOf(row.user_id, row.id)!) });
  });

  app.get('/api/chrome-extension/watches/:id/history', (req, res) => {
    const row = ownWatch(req, res);
    if (!row) return;
    res.json({
      readings: timon.chrome.listReadings(row.id).map((r) => ({ at: r.at, excerpt: r.excerpt, number: r.number, triggered: r.triggered === 1, error: r.error })),
    });
  });

  app.post('/api/chrome-extension/watches/:id/reading', async (req, res) => {
    const row = ownWatch(req, res);
    if (!row) return;
    if (row.mode !== 'browser') {
      res.status(409).json(timon.kit.apiError('watch_browser_mode', 'This watch is read by Timon, not by your Chrome.'));
      return;
    }
    const body = ReadingBody.safeParse(req.body ?? {});
    if (!body.success) return invalid(res, body.error.issues);
    await timon.chrome.settle(row, 'text' in body.data ? { ok: true, text: body.data.text } : { ok: false, error: body.data.error });
    res.json({ watch: view(timon.chrome.getWatchOf(row.user_id, row.id)!) });
  });

  app.post('/api/chrome-extension/watches/:id/ack', (req, res) => {
    const row = ownWatch(req, res);
    if (!row) return;
    const body = AckBody.safeParse(req.body ?? {});
    if (!body.success) return invalid(res, body.error.issues);
    timon.chrome.ackAlert(row.id, body.data.seq);
    res.json({ ok: true });
  });
}
