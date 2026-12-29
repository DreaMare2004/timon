/**
 * Routes of the memory: rules, raw facts, agent and project memories, promotion
 * proposals, agent docs. The paths, the status codes and the payloads they
 * always had; each declares who may call it.
 */
import { createHash } from 'node:crypto';
import type { Request, Response, Router } from 'express';
import { summarizeAuditRuns } from './audit-runs.js';
import { schema, timon, type Timon } from './timon.js';

type SharedPlace = Parameters<NonNullable<ReturnType<Timon['identity']['placesVisibleTo']>>>[0];

/**
 * SECU-USERS U-2: agent memory, docs and learnings are secret-bearing
 * (SECURITY.md §6.5) and belong to no owned table, so nothing else scopes
 * them. Reads need `agents:read` (or `manage`); writes are `agents:manage`
 * for an agent and `projects:manage` for a project's shared memory.
 */
const AGENT_READ = ['agents:read', 'agents:manage'] as const;

/** `{ content }` from the CLI and MCP; `text/plain` from the UI, where an
 *  empty body arrives as `{}` or nothing: the editor saving an emptied doc.
 *  A JSON `{}` is not that, and must not wipe the doc. */
const JsonDocBody = schema((z) => z.object({ content: z.string() }).strict());
const TextDocBody = schema((z) => z.union([z.string(), z.object({}).strict(), z.undefined()]));

/**
 * The agent whose identity docs a write may touch, or `null` once refused.
 * Every `*.md` at the agent root is injected into the missions it runs
 * (`loadIdentityDocs`), so writing one rewrites its prompt: a mission-bound
 * caller obeys the prompt-rewrite guard — itself, or an agent it orchestrates
 * that runs no higher than it (TODO #240) — and only on an agent that exists,
 * since the delegation check lets an unknown target through and `writeDoc`
 * would create its directory. Humans and operators keep `agents:manage` alone.
 */
function docWriteTarget(req: Request<{ name: string; file: string }>, res: Response): string | null {
  if (timon.identity.rejectIfDenied(req, res, 'agents:manage')) return null;
  let name: string;
  let exists: boolean;
  try {
    name = timon.agents.canonicalAgentName(req.params.name);
    exists = timon.agents.getAgent(name) !== null;
  } catch (err) {
    res.status(400).json(timon.kit.apiError('agent_doc_refused', (err as Error).message, { detail: (err as Error).message }));
    return null;
  }
  if (!exists && timon.agents.delegatingAgent(req) !== null) {
    res.status(404).json(timon.kit.apiError('agent_not_found', 'agent not found'));
    return null;
  }
  const refusal = timon.agents.promptRewriteRefusal(req, name);
  if (refusal) {
    timon.agents.rejectOverride(req, res, 'agent.doc_write_denied', `agent:${name}/${req.params.file}`, refusal);
    return null;
  }
  return name;
}

/**
 * The version of a project memory file, as a strong ETag: a digest of its
 * text, so the same text always answers the same version whoever wrote it
 * (the editor, the CLI, an agent writing the file directly), and a missing
 * file one of its own.
 */
function memoryVersion(content: string | null): string {
  if (content === null) return '"absent"';
  return `"${createHash('sha256').update(content, 'utf8').digest('base64url').slice(0, 32)}"`;
}

/** `If-Match` as HTTP reads it: `*` for any existing file, else a list of versions. */
function versionMatches(ifMatch: string, content: string | null): boolean {
  const wanted = ifMatch.split(',').map((tag) => tag.trim()).filter(Boolean);
  if (wanted.includes('*')) return content !== null;
  return wanted.includes(memoryVersion(content));
}

/** Who acts, for a rule's lifecycle event: the agent of a mission, else the account. */
function requestActor(req: Request): { kind: string; id: string | null } {
  const agent = timon.agents.delegatingAgent(req);
  if (agent) return { kind: 'agent', id: agent };
  return req.auth?.user ? { kind: 'user', id: req.auth.user.id } : { kind: 'manual', id: null };
}

/** Whether the caller may see a memory row, by project sharing and team. */
function visibleToCaller(req: Request, place: SharedPlace): boolean {
  const sees = timon.identity.placesVisibleTo(req);
  return sees === null || sees(place);
}

/**
 * A rule write lands on a project or one of its agents: the caller's role
 * there must allow `edit`. The answer is the gate's: 404 when the caller may
 * not see that project, 403 `project_role_denied` when its role is too low.
 * True when the answer is sent.
 */
function rejectIfRuleTargetDenied(req: Request, res: Response, place: { project?: unknown; agent?: unknown }): boolean {
  if (typeof place.project === 'string' && place.project && timon.identity.rejectIfProjectDenied(req, res, place.project, 'edit')) return true;
  return typeof place.agent === 'string' && place.agent !== '' && timon.identity.rejectIfAgentDenied(req, res, place.agent, 'edit');
}

/** `?dry_run=`: `null` for a value that is neither yes nor no, so that a typo never deletes. */
function dryRunOf(req: Request): boolean | null {
  const value = req.query.dry_run;
  if (value === undefined || value === '0' || value === 'false') return false;
  return value === '1' || value === 'true' ? true : null;
}

export function registerRoutes(app: Router): void {
  const { memory } = timon;
  const { apiError } = timon.kit;
  const { rejectIfDenied, rejectUnlessAny, teamPlaceVisibility, viewerFromRequest } = timon.identity;
  const { normalizeAgentNameParam, recordWriteOrigin } = timon.agents;
  /** The text parser bounds a `text/plain` doc (the UI); a JSON one (CLI, MCP)
   *  only meets the daemon's own parser, so the ceiling is enforced on the
   *  content itself, whatever carried it. */
  const docMaxBytes = memory.AGENT_DOC_MAX_BYTES;

  // The writer of an agent, for the `agent_*` events its write causes.
  app.use('/api/agents', recordWriteOrigin);
  normalizeAgentNameParam(app);
  app.get('/api/agents/:name/memory', (req, res) => {
    if (rejectUnlessAny(req, res, AGENT_READ)) return;
    try {
      res.json({ files: memory.listMemory(req.params.name) });
    } catch (err) {
      res.status(400).json(apiError('memory_file_refused', (err as Error).message, { detail: (err as Error).message }));
    }
  });

  app.get('/api/agents/:name/memory/:file', (req, res) => {
    if (rejectUnlessAny(req, res, AGENT_READ)) return;
    try {
      const content = memory.readMemory(req.params.name, req.params.file);
      if (content === null) {
        res.status(404).json(apiError('memory_file_not_found', 'memory file not found'));
        return;
      }
      res.type('text/plain; charset=utf-8').send(content);
    } catch (err) {
      res.status(400).json(apiError('memory_file_refused', (err as Error).message, { detail: (err as Error).message }));
    }
  });

  app.put('/api/agents/:name/memory/:file', timon.http.textBody('2mb'), (req, res) => {
    if (rejectIfDenied(req, res, 'agents:manage')) return;
    try {
      const content = typeof req.body === 'string' ? req.body : '';
      const info = memory.writeMemory(req.params.name, req.params.file, content);
      res.json(info);
    } catch (err) {
      res.status(400).json(apiError('memory_file_refused', (err as Error).message, { detail: (err as Error).message }));
    }
  });

  app.delete('/api/agents/:name/memory/:file', (req, res) => {
    if (rejectIfDenied(req, res, 'agents:manage')) return;
    try {
      const ok = memory.deleteMemory(req.params.name, req.params.file);
      if (!ok) {
        res.status(404).json(apiError('memory_file_not_found', 'memory file not found'));
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json(apiError('memory_file_refused', (err as Error).message, { detail: (err as Error).message }));
    }
  });

  app.get('/api/projects/:slug/memory', (req, res) => {
    if (rejectUnlessAny(req, res, AGENT_READ)) return;
    try {
      res.json({ files: memory.listProjectMemory(req.params.slug) });
    } catch (err) {
      res.status(400).json(apiError('memory_file_refused', (err as Error).message, { detail: (err as Error).message }));
    }
  });

  app.get('/api/projects/:slug/memory/:file', (req, res) => {
    if (rejectUnlessAny(req, res, AGENT_READ)) return;
    try {
      const content = memory.readProjectMemory(req.params.slug, req.params.file);
      // A missing file has a version too: an editor that found nothing and
      // creates the file must not land over one another window created since.
      res.set('ETag', memoryVersion(content));
      if (content === null) {
        res.status(404).json(apiError('memory_file_not_found', 'memory file not found'));
        return;
      }
      res.type('text/plain; charset=utf-8').send(content);
    } catch (err) {
      res.removeHeader('ETag');
      res.status(400).json(apiError('memory_file_refused', (err as Error).message, { detail: (err as Error).message }));
    }
  });

  app.put('/api/projects/:slug/memory/:file', timon.http.textBody('2mb'), (req, res) => {
    if (rejectIfDenied(req, res, 'projects:manage')) return;
    try {
      const content = typeof req.body === 'string' ? req.body : '';
      // Optimistic check: a write that names the version it read lands only on
      // that version. Read, compare and write run in this one synchronous turn,
      // so no other request of the daemon can slip between them. A write that
      // names none (an older client, the CLI, an agent) lands as before.
      const ifMatch = req.header('if-match');
      if (ifMatch !== undefined) {
        const current = memory.readProjectMemory(req.params.slug, req.params.file);
        if (!versionMatches(ifMatch, current)) {
          res.set('ETag', memoryVersion(current));
          res.status(409).json(apiError('memory_file_conflict', 'memory file changed since it was read'));
          return;
        }
      }
      const info = memory.writeProjectMemory(req.params.slug, req.params.file, content);
      const version = memoryVersion(content);
      res.set('ETag', version);
      res.json({ ...info, version });
    } catch (err) {
      res.status(400).json(apiError('memory_file_refused', (err as Error).message, { detail: (err as Error).message }));
    }
  });

  app.delete('/api/projects/:slug/memory/:file', (req, res) => {
    if (rejectIfDenied(req, res, 'projects:manage')) return;
    try {
      const ok = memory.deleteProjectMemory(req.params.slug, req.params.file);
      if (!ok) {
        res.status(404).json(apiError('memory_file_not_found', 'memory file not found'));
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json(apiError('memory_file_refused', (err as Error).message, { detail: (err as Error).message }));
    }
  });

  app.get('/api/memory/overview', (req, res) => {
    try {
      res.json(memory.memoryOverview(viewerFromRequest(req), teamPlaceVisibility(req)));
    } catch (err) {
      res.status(500).json(apiError('memory_read_failed', (err as Error).message, { detail: (err as Error).message }));
    }
  });

  app.get('/api/agents/:name/learnings', (req, res) => {
    if (rejectUnlessAny(req, res, AGENT_READ)) return;
    try {
      res.json({ facts: memory.groupedLearnings(req.params.name) });
    } catch (err) {
      res.status(400).json(apiError('memory_file_refused', (err as Error).message, { detail: (err as Error).message }));
    }
  });

  app.post('/api/memory/projects/:slug/proposals/:hash', (req, res) => {
    try {
      const id = Number(req.params.hash);
      const action = (req.body as { action?: string } | undefined)?.action;
      if (action !== 'accept' && action !== 'reject') {
        res.status(400).json(apiError('proposal_action_invalid', 'action must be accept|reject'));
        return;
      }
      if (!Number.isInteger(id)) { res.status(400).json(apiError('proposal_id_invalid', 'invalid proposal id')); return; }
      const p = memory.getProposal(viewerFromRequest(req), id);
      // A proposal about a project the caller may not see answers like a missing one.
      if (!p || !visibleToCaller(req, p)) { res.status(404).json(apiError('proposal_not_found', 'proposal not found')); return; }
      if (rejectIfRuleTargetDenied(req, res, p)) return;
      const status = action === 'accept' ? 'accepted' : 'rejected';
      const changed = p.status === 'pending';
      if (changed) memory.decideProposal(id, status);
      res.json({ ok: true, changed, status });
    } catch (err) {
      res.status(400).json(apiError('proposal_refused', (err as Error).message, { detail: (err as Error).message }));
    }
  });

  app.post('/api/memory/proposals/:id', (req, res) => {
    try {
      const id = Number(req.params.id);
      const action = (req.body as { action?: string } | undefined)?.action;
      if (action !== 'accept' && action !== 'reject') {
        res.status(400).json(apiError('proposal_action_invalid', 'action must be accept|reject')); return;
      }
      if (!Number.isInteger(id)) { res.status(400).json(apiError('proposal_id_invalid', 'invalid proposal id')); return; }
      const p = memory.getProposal(viewerFromRequest(req), id);
      // A proposal about a project the caller may not see answers like a missing one.
      if (!p || !visibleToCaller(req, p)) { res.status(404).json(apiError('proposal_not_found', 'proposal not found')); return; }
      if (rejectIfRuleTargetDenied(req, res, p)) return;
      const status = action === 'accept' ? 'accepted' : 'rejected';
      const changed = p.status === 'pending';
      if (changed) memory.decideProposal(id, status);
      res.json({ ok: true, changed, status });
    } catch (err) { res.status(400).json(apiError('proposal_refused', (err as Error).message, { detail: (err as Error).message })); }
  });

  app.post('/api/memory/rules', (req, res) => {
    if (rejectIfRuleTargetDenied(req, res, (req.body ?? {}) as Record<string, unknown>)) return;
    try {
      const rule = memory.addMemoryRule((req.body ?? {}) as Record<string, unknown>, { actor: requestActor(req) });
      res.status(201).json({ ok: true, rule });
    } catch (err) {
      if (err instanceof memory.MemoryRuleError) {
        res.status(err.status).json({ ...apiError('memory_rule_refused', err.message, { detail: err.message }), duplicate: err.duplicate ?? null });
        return;
      }
      res.status(400).json(apiError('memory_rule_refused', (err as Error).message, { detail: (err as Error).message }));
    }
  });

  app.get('/api/memory/rules', (req, res) => {
    try {
      const opts: Parameters<typeof memory.listRules>[0] = {};
      if (typeof req.query.scope === 'string' && req.query.scope) opts.scope = req.query.scope;
      if (typeof req.query.project === 'string' && req.query.project) opts.project = req.query.project;
      if (typeof req.query.agent === 'string' && req.query.agent) opts.agent = req.query.agent;
      // Project sharing: the rules of a project the caller may not see, or of its agents, are left out; so are those of an agent of another team, for a mission.
      const sees = timon.identity.placesVisibleTo(req);
      const rules = memory.listRules(opts);
      res.json({ rules: sees === null ? rules : rules.filter(sees) });
    } catch (err) { res.status(400).json(apiError('memory_rule_refused', (err as Error).message, { detail: (err as Error).message })); }
  });

  app.delete('/api/memory/rules/:id', (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) { res.status(400).json(apiError('rule_id_invalid', 'invalid rule id')); return; }
      const dryRun = dryRunOf(req);
      if (dryRun === null) { res.status(400).json(apiError('dry_run_invalid', 'dry_run must be 1, true, 0 or false')); return; }
      const rule = memory.getRule(id);
      if (rule && !visibleToCaller(req, rule)) { res.status(404).json(apiError('rule_not_found', 'rule not found')); return; }
      if (rule && rejectIfRuleTargetDenied(req, res, rule)) return;
      if (dryRun) {
        const preview = memory.previewMemoryRuleRemoval(id);
        if (!preview) { res.status(404).json(apiError('rule_not_found', 'rule not found')); return; }
        // No `deleted`: a client must not take the preview for the removal.
        res.json({ ok: true, dry_run: true, rule: preview.rule, fresh_conversation: preview.freshConversation });
        return;
      }
      const removed = memory.removeMemoryRule(id, requestActor(req));
      if (!removed) { res.status(404).json(apiError('rule_not_found', 'rule not found')); return; }
      // `fresh_conversation`: the agents whose next mission starts without their old session.
      res.json({ ok: true, deleted: removed.rule, fresh_conversation: removed.freshConversation });
    } catch (err) { res.status(400).json(apiError('memory_rule_refused', (err as Error).message, { detail: (err as Error).message })); }
  });

  app.patch('/api/memory/rules/:id', (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) { res.status(400).json(apiError('rule_id_invalid', 'invalid rule id')); return; }
      const b = (req.body ?? {}) as Record<string, unknown>;
      const rule = memory.getRule(id);
      if (rule && !visibleToCaller(req, rule)) { res.status(404).json(apiError('rule_not_found', 'rule not found')); return; }
      // Both where the rule is and where the patch moves it must be the caller's to edit.
      if (rule && rejectIfRuleTargetDenied(req, res, rule)) return;
      if (rejectIfRuleTargetDenied(req, res, b)) return;
      const patch: Parameters<typeof memory.editMemoryRule>[1] = {};
      for (const k of ['scope', 'project', 'agent', 'role', 'kind', 'text', 'tier', 'status'] as const) {
        if (k in b) (patch as Record<string, unknown>)[k] = b[k];
      }
      if ('attended_only' in b) {
        const refused = 'attended_only must be true or false';
        if (typeof b.attended_only !== 'boolean') { res.status(400).json(apiError('memory_rule_refused', refused, { detail: refused })); return; }
        patch.attended_only = b.attended_only;
      }
      if ('supersedes' in b) patch.supersedes = b.supersedes == null ? null : Number(b.supersedes);
      const edited = memory.editMemoryRule(id, patch);
      if (!edited) { res.status(404).json(apiError('rule_not_found', 'rule not found')); return; }
      res.json({ ...edited.rule, fresh_conversation: edited.freshConversation });
    } catch (err) { res.status(400).json(apiError('memory_rule_refused', (err as Error).message, { detail: (err as Error).message })); }
  });

  app.get('/api/memory/audit', (req, res) => {
    try {
      const runId = typeof req.query.run === 'string' ? req.query.run : undefined;
      const limit = req.query.limit ? Number(req.query.limit) : undefined;
      const sees = timon.identity.placesVisibleTo(req);
      const rows = memory.listAudit({ runId, limit });
      const audit = sees === null ? rows : rows.filter(sees);
      // `view=runs`: the same window and the same filter, summed up per pass
      // (the memory page's latest passes) instead of every line.
      if (req.query.view === 'runs') { res.json({ runs: summarizeAuditRuns(audit) }); return; }
      res.json({ audit });
    } catch (err) { res.status(500).json(apiError('memory_read_failed', (err as Error).message, { detail: (err as Error).message })); }
  });

  app.post('/api/memory/backfill', (req, res) => {
    const b = (req.body ?? {}) as { project?: string; onlyGlobal?: boolean; dryRun?: boolean };
    memory.runBackfill({ project: b.project, onlyGlobal: b.onlyGlobal, dryRun: b.dryRun })
      .then((r) => res.json({ ok: true, ...r }))
      .catch((err) => res.status(500).json(apiError('memory_backfill_failed', (err as Error).message, { detail: (err as Error).message })));
  });

  app.post('/api/memory/synthesize', (_req, res) => {
    memory.runSynthesisNow()
      .then(() => res.json({ ok: true }))
      .catch((err) => res.status(500).json(apiError('memory_synthesis_failed', (err as Error).message, { detail: (err as Error).message })));
  });

  app.get('/api/memory/search', (req, res) => {
    try {
      res.json(memory.searchMemoryHits(String((req.query.q as string) ?? ''), undefined, viewerFromRequest(req), teamPlaceVisibility(req)));
    } catch (err) {
      res.status(500).json(apiError('memory_search_failed', (err as Error).message, { detail: (err as Error).message }));
    }
  });

  app.get('/api/agents/:name/docs', (req, res) => {
    if (rejectUnlessAny(req, res, AGENT_READ)) return;
    try {
      res.json({ files: memory.listDocs(req.params.name) });
    } catch (err) {
      res.status(400).json(apiError('agent_doc_refused', (err as Error).message, { detail: (err as Error).message }));
    }
  });

  app.get('/api/agents/:name/docs/:file', (req, res) => {
    if (rejectUnlessAny(req, res, AGENT_READ)) return;
    try {
      const content = memory.readDoc(req.params.name, req.params.file);
      if (content === null) {
        res.status(404).json(apiError('agent_doc_not_found', 'doc not found'));
        return;
      }
      // The CLI and MCP read JSON: a doc whose text happens to parse as JSON
      // must not come back as an object.
      if (req.query.format === 'json') {
        res.json({ name: req.params.file, content });
        return;
      }
      res.type('text/plain; charset=utf-8').send(content);
    } catch (err) {
      res.status(400).json(apiError('agent_doc_refused', (err as Error).message, { detail: (err as Error).message }));
    }
  });

  app.put('/api/agents/:name/docs/:file', timon.http.textBody(docMaxBytes), (req, res) => {
    const name = docWriteTarget(req, res);
    if (name === null) return;
    const json = req.is('application/json') ? JsonDocBody().safeParse(req.body) : null;
    const text = json ? null : TextDocBody().safeParse(req.body);
    if (json ? !json.success : !text?.success) {
      res.status(400).json(apiError('agent_doc_body_invalid', 'body must be the doc text (text/plain) or { "content": string }'));
      return;
    }
    const content = json?.success ? json.data.content : typeof text?.data === 'string' ? text.data : '';
    if (Buffer.byteLength(content, 'utf8') > docMaxBytes) {
      res.status(413).json(apiError('agent_doc_too_large', `doc too large (max ${docMaxBytes} bytes)`, { max: docMaxBytes }));
      return;
    }
    try {
      const info = memory.writeDoc(name, req.params.file, content);
      res.json(info);
    } catch (err) {
      res.status(400).json(apiError('agent_doc_refused', (err as Error).message, { detail: (err as Error).message }));
    }
  });

  app.delete('/api/agents/:name/docs/:file', (req, res) => {
    const name = docWriteTarget(req, res);
    if (name === null) return;
    try {
      const ok = memory.deleteDoc(name, req.params.file);
      if (!ok) {
        res.status(404).json(apiError('agent_doc_not_found', 'doc not found'));
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json(apiError('agent_doc_refused', (err as Error).message, { detail: (err as Error).message }));
    }
  });
}
