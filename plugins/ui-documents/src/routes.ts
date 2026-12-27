/**
 * Routes of the HTML documents (ADR-MCPUI D3). Every one names who may call
 * it, by `auth.kind`, never by `isSuperadmin` alone: the daemon token is a
 * superadmin with a global view, and it is neither a mission nor a browser.
 *
 *  - create: a mission's own token (origin `agent`), or its owner's session
 *    (origin `user`, display only);
 *  - views (no HTML): a session that reads the mission, or that mission's token;
 *  - the HTML itself: a session only. The iframe's navigation request leaves
 *    the Timon page, same site, so the `Lax` cookie goes with it; a token in
 *    the URL would put a secret where logs and history keep it;
 *  - the reply: the owner's session only — never a mission's token (an agent
 *    does not answer its own card), never another account's superadmin;
 *  - dismiss: the owner's session, or the token of the mission that created it.
 */
import { randomUUID } from 'node:crypto';
import type { Request, Response, Router } from 'express';
import type { MissionRow, PermissionModel, UiDocumentReader } from '../../../orchestrator/src/system-api/documents.js';
import { timon } from './timon.js';

export type UiDocumentRouteOptions = {
  /** How long an agent's call waits for the answer; tests shorten it. */
  waitMs?: (model: PermissionModel | null) => number;
  /** Tests stand in for a live mission's backend, and for the agent a late answer goes to. */
  permissionModel?: (missionId: string) => PermissionModel | null;
  deliverLate?: (missionId: string, text: string) => void;
};

type Read = { mission: MissionRow; reader: UiDocumentReader };

/** The mission as its reader sees it, or the refusal already sent. Another account's mission is a 404. */
function readMission(req: Request, res: Response, missionId: string): Read | null {
  const auth = req.auth;
  if (!auth) { res.status(401).json({ error: 'unauthorized' }); return null; }
  if (timon.identity.isPersonAuth(auth) && auth.user) {
    const mission = timon.documents.mission(timon.identity.viewerFromRequest(req), missionId);
    if (!mission) { res.status(404).json(timon.kit.apiError('not_found', 'not_found')); return null; }
    return { mission, reader: { kind: 'session' } };
  }
  if (auth.kind === 'api-token' && auth.missionId) {
    // The token's own mission, read through its viewer like any other read.
    const mission = auth.missionId === missionId ? timon.documents.mission(timon.identity.viewerFromRequest(req), missionId) : undefined;
    if (!mission) { res.status(404).json(timon.kit.apiError('not_found', 'not_found')); return null; }
    return { mission, reader: { kind: 'mission', missionId: mission.id } };
  }
  timon.identity.forbidden(req, res, { kind: 'scope', reason: 'a document is read from a browser session or by its own mission' });
  return null;
}

export function registerRoutes(app: Router, opts: UiDocumentRouteOptions = {}): void {
  const waitMs = opts.waitMs ?? timon.documents.defaultProposalWaitMs;
  const permissionModel = opts.permissionModel ?? timon.documents.missionPermissionModel;

  app.post('/api/ui-documents', async (req, res) => {
    const auth = req.auth;
    if (!auth) { res.status(401).json({ error: 'unauthorized' }); return; }
    const card = timon.documents.splitCardMessage(req.body);
    if (!card.ok) { res.status(400).json({ error: 'invalid_request', message: card.defect }); return; }
    const parsed = timon.documents.CreateBody.safeParse(card.rest);
    if (!parsed.success) {
      res.status(400).json({ error: 'invalid_request', message: 'expected { title, html | path, reply?, height?, mission_id?, message? }' });
      return;
    }
    const body = parsed.data;
    let mission: MissionRow | undefined;
    let origin: { kind: 'agent' | 'user'; id: string };
    let reader: UiDocumentReader;
    if (auth.kind === 'api-token' && auth.missionId) {
      if (body.mission_id && body.mission_id !== auth.missionId) {
        timon.identity.forbidden(req, res, { kind: 'scope', reason: 'an agent shows a document in its own mission only' });
        return;
      }
      mission = timon.documents.mission(timon.identity.viewerFromRequest(req), auth.missionId);
      if (!mission) { res.status(404).json(timon.kit.apiError('not_found', 'not_found')); return; }
      origin = { kind: 'agent', id: mission.agent_name };
      reader = { kind: 'mission', missionId: mission.id };
    } else if (timon.identity.isPersonAuth(auth) && auth.user) {
      if (!body.mission_id) { res.status(400).json({ error: 'invalid_request', message: 'mission_id is required' }); return; }
      mission = timon.documents.mission(timon.identity.viewerFromRequest(req), body.mission_id);
      if (!mission) { res.status(404).json(timon.kit.apiError('not_found', 'not_found')); return; }
      if (mission.owner_user_id !== auth.user.id) {
        timon.identity.forbidden(req, res, { kind: 'scope', reason: 'only the owner of a mission shows a document in it' });
        return;
      }
      // The owner showing a page to themself expects no answer from it (D3).
      if (body.reply) {
        res.status(400).json({ error: 'invalid_request', message: 'a document shown by its owner is display only' });
        return;
      }
      // Posted as the agent's prose: an owner's own document has no agent to speak for.
      if (card.message) {
        res.status(400).json({ error: 'invalid_request', message: 'message is an agent\'s explanation of its card' });
        return;
      }
      origin = { kind: 'user', id: auth.user.id };
      reader = { kind: 'session' };
    } else {
      // The daemon token is not a mission, and no browser carries it.
      timon.identity.forbidden(req, res, { kind: 'scope', reason: 'a document is shown by a mission\'s agent or by its owner\'s session' });
      return;
    }
    if (!mission.owner_user_id) {
      res.status(409).json({ error: 'no_owner', message: 'this mission has no owner account to show the document to' });
      return;
    }
    let html: string;
    if (body.html !== undefined) {
      html = body.html;
    } else {
      try {
        html = timon.documents.readHtml(mission, body.path!, origin.kind === 'agent');
      } catch (err) {
        if (err instanceof timon.documents.HtmlFileError) {
          res.status(err.status).json({ error: err.code, ...(err.detail ? { message: err.detail } : {}) });
          return;
        }
        throw err;
      }
    }
    const created = timon.documents.createUiDocument({
      id: randomUUID(), mission, origin, title: body.title, html, height: body.height ?? null, expectsReply: body.reply === true,
      message: card.message,
    });
    if (!created.ok) {
      res.status(created.status).json({
        error: created.error,
        ...(created.error === 'too_many_documents' ? { message: `at most ${timon.documents.MAX_DOCUMENTS_PER_MISSION} documents per mission` } : {}),
        ...(created.error === 'document_too_large' ? { message: `at most ${timon.documents.MAX_HTML_BYTES} bytes of HTML` } : {}),
      });
      return;
    }
    // The content stays out of the audit trail: it may quote a secret.
    timon.identity.auditRequest(req, 'ui.document.create', created.row.id);
    const id = created.row.id;
    // What the daemon has to tell the agent about this card goes with every answer.
    const told = (message?: string) => {
      const lines = message && created.note ? `${message} ${created.note}` : message ?? created.note;
      return lines ? { message: lines } : {};
    };
    if (created.row.status !== 'pending') {
      res.status(201).json({ id, status: created.row.status, document: timon.documents.projectUiDocument(created.row, reader), ...told() });
      return;
    }
    if (timon.documents.isAutonomousMission(mission)) {
      // Not waited for, not forgotten either: an answer given while the mission runs reaches it.
      res.status(202).json({ id, status: 'pending', ...told(timon.documents.UNATTENDED_REPLY) });
      return;
    }
    req.setTimeout(0);
    res.setTimeout(0);
    // The agent's call gone (MCP timeout, process death): the answer goes out as a message.
    const gone = new AbortController();
    res.on('close', () => gone.abort());
    const settled = await timon.documents.waitForDocumentReply(id, waitMs(permissionModel(mission.id)), gone.signal);
    if (res.writableEnded || res.destroyed) return;
    if (!settled || settled.status === 'pending') {
      res.status(202).json({ id, status: 'pending', ...told(timon.documents.PENDING_REPLY) });
      return;
    }
    const view = timon.documents.projectUiDocument(settled, reader);
    res.json({ id, status: settled.status, ...('reply' in view ? { reply: view.reply } : {}), ...told(timon.documents.documentReplyText(settled)) });
  });

  // The owner's answer, from the card: what the document's `submit` sent.
  app.post('/api/ui-documents/:id/reply', (req, res) => {
    const auth = req.auth;
    if (!auth) { res.status(401).json({ error: 'unauthorized' }); return; }
    if (!timon.identity.isPersonAuth(auth) || !auth.user) {
      // A mission's token never answers its own card; the daemon token is no browser.
      timon.identity.forbidden(req, res, { kind: 'scope', reason: 'a document is answered from its owner\'s browser session' });
      return;
    }
    const id = timon.documents.DocumentId.safeParse(req.params.id);
    const row = id.success ? timon.documents.get(id.data.toLowerCase()) : undefined;
    // Another account's document answers like a missing one, superadmin included: its owner alone replies.
    if (!row || row.owner_user_id !== auth.user.id) { res.status(404).json(timon.kit.apiError('not_found', 'not_found')); return; }
    // Nesting first, without recursion: zod walks what it is given.
    if (timon.documents.nestingDepth(req.body) > timon.documents.MAX_REPLY_DEPTH + 1) { res.status(400).json({ error: 'reply_too_deep' }); return; }
    const parsed = timon.documents.ReplyBody.safeParse(req.body ?? {});
    if (!parsed.success) { res.status(400).json({ error: 'invalid_request', message: 'expected { reply: object }' }); return; }
    const text = JSON.stringify(parsed.data.reply);
    if (Buffer.byteLength(text, 'utf8') > timon.documents.MAX_REPLY_BYTES) {
      res.status(400).json({ error: 'reply_too_large', message: `at most ${timon.documents.MAX_REPLY_BYTES} bytes of JSON` });
      return;
    }
    const outcome = timon.documents.resolveUiDocument(row.id, { status: 'answered', reply: text }, { kind: 'user', id: auth.user.id }, {
      deliver: opts.deliverLate,
    });
    if (!outcome.ok) {
      res.status(outcome.error === 'not_found' ? 404 : 409).json({ error: outcome.error });
      return;
    }
    // The reply stays out of the audit trail, like the HTML.
    timon.identity.auditRequest(req, 'ui.document.reply', row.id);
    res.json({ document: timon.documents.projectUiDocument(outcome.row, { kind: 'session' }), delivered: outcome.delivered });
  });

  // Closed without an answer by its owner, or taken back by the mission that showed it.
  app.post('/api/ui-documents/:id/dismiss', (req, res) => {
    const auth = req.auth;
    if (!auth) { res.status(401).json({ error: 'unauthorized' }); return; }
    const id = timon.documents.DocumentId.safeParse(req.params.id);
    const row = id.success ? timon.documents.get(id.data.toLowerCase()) : undefined;
    let by: { kind: 'user' | 'agent'; id: string | null };
    let reader: UiDocumentReader;
    if (timon.identity.isPersonAuth(auth) && auth.user) {
      if (!row || row.owner_user_id !== auth.user.id) { res.status(404).json(timon.kit.apiError('not_found', 'not_found')); return; }
      by = { kind: 'user', id: auth.user.id };
      reader = { kind: 'session' };
    } else if (auth.kind === 'api-token' && auth.missionId) {
      if (!row || row.mission_id !== auth.missionId || row.origin_kind !== 'agent') { res.status(404).json(timon.kit.apiError('not_found', 'not_found')); return; }
      by = { kind: 'agent', id: row.origin_id };
      reader = { kind: 'mission', missionId: auth.missionId };
    } else {
      timon.identity.forbidden(req, res, { kind: 'scope', reason: 'a document is closed by its owner\'s session or by the mission that showed it' });
      return;
    }
    if (req.body && typeof req.body === 'object' && Object.keys(req.body as object).length) {
      res.status(400).json({ error: 'invalid_request', message: 'expected an empty body' });
      return;
    }
    const outcome = timon.documents.resolveUiDocument(row.id, { status: 'dismissed' }, by, { deliver: opts.deliverLate });
    if (!outcome.ok) { res.status(outcome.error === 'not_found' ? 404 : 409).json({ error: outcome.error }); return; }
    timon.identity.auditRequest(req, 'ui.document.dismiss', row.id);
    res.json({ document: timon.documents.projectUiDocument(outcome.row, reader) });
  });

  app.get('/api/ui-documents', (req, res) => {
    const q = timon.documents.ListQuery.safeParse(req.query);
    if (!q.success) {
      if (!req.auth) { res.status(401).json({ error: 'unauthorized' }); return; }
      res.status(400).json({ error: 'invalid_request', message: 'expected ?mission_id=' });
      return;
    }
    const read = readMission(req, res, q.data.mission_id);
    if (!read) return;
    const rows = timon.documents.list(read.mission.id, q.data.limit ?? timon.documents.MAX_DOCUMENTS_PER_MISSION);
    res.json({ documents: rows.map((row) => timon.documents.projectUiDocument(row, read.reader)) });
  });

  app.get('/api/ui-documents/:id', (req, res) => {
    if (!req.auth) { res.status(401).json({ error: 'unauthorized' }); return; }
    const id = timon.documents.DocumentId.safeParse(req.params.id);
    const row = id.success ? timon.documents.get(id.data.toLowerCase()) : undefined;
    if (!row) {
      // Same answer as a document of another account, once the caller is known to be a reader at all.
      if (timon.identity.isPersonAuth(req.auth) || (req.auth.kind === 'api-token' && req.auth.missionId)) {
        res.status(404).json(timon.kit.apiError('not_found', 'not_found'));
      } else {
        timon.identity.forbidden(req, res, { kind: 'scope', reason: 'a document is read from a browser session or by its own mission' });
      }
      return;
    }
    const read = readMission(req, res, row.mission_id);
    if (!read) return;
    // Whether an answer given now still reaches the agent: the card says so when it would not (D7).
    const deliverable = row.status === 'pending' && row.origin_kind === 'agent' ? timon.documents.replyDeliverable(row) : undefined;
    res.json({ document: timon.documents.projectUiDocument(row, read.reader), ...(deliverable === undefined ? {} : { deliverable }) });
  });

  // The HTML. A session only: neither the mission's token (an agent has no
  // business rendering it) nor the daemon token (no browser carries it).
  app.get('/api/ui-documents/:id/document', (req, res) => {
    const auth = req.auth;
    if (!auth) { res.status(401).json({ error: 'unauthorized' }); return; }
    if (!timon.identity.isPersonAuth(auth) || !auth.user) {
      timon.identity.forbidden(req, res, { kind: 'scope', reason: 'a document is opened from a browser session' });
      return;
    }
    const id = timon.documents.DocumentId.safeParse(req.params.id);
    const row = id.success ? timon.documents.get(id.data.toLowerCase()) : undefined;
    const mission = row ? timon.documents.mission(timon.identity.viewerFromRequest(req), row.mission_id) : undefined;
    if (!row || !mission) { res.status(404).json(timon.kit.apiError('not_found', 'not_found')); return; }
    const body = row.bridge === 'timon' ? timon.documents.injectBootstrap(row.html) : row.html;
    res.status(200).set(timon.documents.documentHeaders()).send(body);
  });
}
