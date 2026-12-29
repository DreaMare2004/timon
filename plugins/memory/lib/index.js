// src/routes.ts
import { createHash } from "node:crypto";

// src/audit-runs.ts
var AUDIT_RUNS_SHOWN = 12;
function summarizeAuditRuns(rows, max = AUDIT_RUNS_SHOWN) {
  const byRun = /* @__PURE__ */ new Map();
  for (const row of rows) {
    let summary = byRun.get(row.run_id);
    if (!summary) {
      summary = { runId: row.run_id, ts: row.ts, project: row.project, counts: /* @__PURE__ */ Object.create(null), total: 0 };
      byRun.set(row.run_id, summary);
    }
    summary.ts = Math.max(summary.ts, row.ts);
    summary.counts[row.action] = (summary.counts[row.action] ?? 0) + 1;
    summary.total += 1;
  }
  return [...byRun.values()].sort((a, b) => b.ts - a.ts).slice(0, max);
}

// src/timon.ts
var timon;
function schema(build) {
  let built = null;
  return () => (built ??= { value: build(timon.kit.z) }).value;
}
function useTimon(api) {
  timon = api;
}

// src/routes.ts
var AGENT_READ = ["agents:read", "agents:manage"];
var JsonDocBody = schema((z) => z.object({ content: z.string() }).strict());
var TextDocBody = schema((z) => z.union([z.string(), z.object({}).strict(), z.undefined()]));
function docWriteTarget(req, res) {
  if (timon.identity.rejectIfDenied(req, res, "agents:manage")) return null;
  let name;
  let exists;
  try {
    name = timon.agents.canonicalAgentName(req.params.name);
    exists = timon.agents.getAgent(name) !== null;
  } catch (err) {
    res.status(400).json(timon.kit.apiError("agent_doc_refused", err.message, { detail: err.message }));
    return null;
  }
  if (!exists && timon.agents.delegatingAgent(req) !== null) {
    res.status(404).json(timon.kit.apiError("agent_not_found", "agent not found"));
    return null;
  }
  const refusal = timon.agents.promptRewriteRefusal(req, name);
  if (refusal) {
    timon.agents.rejectOverride(req, res, "agent.doc_write_denied", `agent:${name}/${req.params.file}`, refusal);
    return null;
  }
  return name;
}
function memoryVersion(content) {
  if (content === null) return '"absent"';
  return `"${createHash("sha256").update(content, "utf8").digest("base64url").slice(0, 32)}"`;
}
function versionMatches(ifMatch, content) {
  const wanted = ifMatch.split(",").map((tag) => tag.trim()).filter(Boolean);
  if (wanted.includes("*")) return content !== null;
  return wanted.includes(memoryVersion(content));
}
function requestActor(req) {
  const agent = timon.agents.delegatingAgent(req);
  if (agent) return { kind: "agent", id: agent };
  return req.auth?.user ? { kind: "user", id: req.auth.user.id } : { kind: "manual", id: null };
}
function visibleToCaller(req, place) {
  const sees = timon.identity.placesVisibleTo(req);
  return sees === null || sees(place);
}
function rejectIfRuleTargetDenied(req, res, place) {
  if (typeof place.project === "string" && place.project && timon.identity.rejectIfProjectDenied(req, res, place.project, "edit")) return true;
  return typeof place.agent === "string" && place.agent !== "" && timon.identity.rejectIfAgentDenied(req, res, place.agent, "edit");
}
function dryRunOf(req) {
  const value = req.query.dry_run;
  if (value === void 0 || value === "0" || value === "false") return false;
  return value === "1" || value === "true" ? true : null;
}
function registerRoutes(app) {
  const { memory } = timon;
  const { apiError } = timon.kit;
  const { rejectIfDenied, rejectUnlessAny, teamPlaceVisibility, viewerFromRequest } = timon.identity;
  const { normalizeAgentNameParam, recordWriteOrigin } = timon.agents;
  const docMaxBytes = memory.AGENT_DOC_MAX_BYTES;
  app.use("/api/agents", recordWriteOrigin);
  normalizeAgentNameParam(app);
  app.get("/api/agents/:name/memory", (req, res) => {
    if (rejectUnlessAny(req, res, AGENT_READ)) return;
    try {
      res.json({ files: memory.listMemory(req.params.name) });
    } catch (err) {
      res.status(400).json(apiError("memory_file_refused", err.message, { detail: err.message }));
    }
  });
  app.get("/api/agents/:name/memory/:file", (req, res) => {
    if (rejectUnlessAny(req, res, AGENT_READ)) return;
    try {
      const content = memory.readMemory(req.params.name, req.params.file);
      if (content === null) {
        res.status(404).json(apiError("memory_file_not_found", "memory file not found"));
        return;
      }
      res.type("text/plain; charset=utf-8").send(content);
    } catch (err) {
      res.status(400).json(apiError("memory_file_refused", err.message, { detail: err.message }));
    }
  });
  app.put("/api/agents/:name/memory/:file", timon.http.textBody("2mb"), (req, res) => {
    if (rejectIfDenied(req, res, "agents:manage")) return;
    try {
      const content = typeof req.body === "string" ? req.body : "";
      const info = memory.writeMemory(req.params.name, req.params.file, content);
      res.json(info);
    } catch (err) {
      res.status(400).json(apiError("memory_file_refused", err.message, { detail: err.message }));
    }
  });
  app.delete("/api/agents/:name/memory/:file", (req, res) => {
    if (rejectIfDenied(req, res, "agents:manage")) return;
    try {
      const ok = memory.deleteMemory(req.params.name, req.params.file);
      if (!ok) {
        res.status(404).json(apiError("memory_file_not_found", "memory file not found"));
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json(apiError("memory_file_refused", err.message, { detail: err.message }));
    }
  });
  app.get("/api/projects/:slug/memory", (req, res) => {
    if (rejectUnlessAny(req, res, AGENT_READ)) return;
    try {
      res.json({ files: memory.listProjectMemory(req.params.slug) });
    } catch (err) {
      res.status(400).json(apiError("memory_file_refused", err.message, { detail: err.message }));
    }
  });
  app.get("/api/projects/:slug/memory/:file", (req, res) => {
    if (rejectUnlessAny(req, res, AGENT_READ)) return;
    try {
      const content = memory.readProjectMemory(req.params.slug, req.params.file);
      res.set("ETag", memoryVersion(content));
      if (content === null) {
        res.status(404).json(apiError("memory_file_not_found", "memory file not found"));
        return;
      }
      res.type("text/plain; charset=utf-8").send(content);
    } catch (err) {
      res.removeHeader("ETag");
      res.status(400).json(apiError("memory_file_refused", err.message, { detail: err.message }));
    }
  });
  app.put("/api/projects/:slug/memory/:file", timon.http.textBody("2mb"), (req, res) => {
    if (rejectIfDenied(req, res, "projects:manage")) return;
    try {
      const content = typeof req.body === "string" ? req.body : "";
      const ifMatch = req.header("if-match");
      if (ifMatch !== void 0) {
        const current = memory.readProjectMemory(req.params.slug, req.params.file);
        if (!versionMatches(ifMatch, current)) {
          res.set("ETag", memoryVersion(current));
          res.status(409).json(apiError("memory_file_conflict", "memory file changed since it was read"));
          return;
        }
      }
      const info = memory.writeProjectMemory(req.params.slug, req.params.file, content);
      const version = memoryVersion(content);
      res.set("ETag", version);
      res.json({ ...info, version });
    } catch (err) {
      res.status(400).json(apiError("memory_file_refused", err.message, { detail: err.message }));
    }
  });
  app.delete("/api/projects/:slug/memory/:file", (req, res) => {
    if (rejectIfDenied(req, res, "projects:manage")) return;
    try {
      const ok = memory.deleteProjectMemory(req.params.slug, req.params.file);
      if (!ok) {
        res.status(404).json(apiError("memory_file_not_found", "memory file not found"));
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json(apiError("memory_file_refused", err.message, { detail: err.message }));
    }
  });
  app.get("/api/memory/overview", (req, res) => {
    try {
      res.json(memory.memoryOverview(viewerFromRequest(req), teamPlaceVisibility(req)));
    } catch (err) {
      res.status(500).json(apiError("memory_read_failed", err.message, { detail: err.message }));
    }
  });
  app.get("/api/agents/:name/learnings", (req, res) => {
    if (rejectUnlessAny(req, res, AGENT_READ)) return;
    try {
      res.json({ facts: memory.groupedLearnings(req.params.name) });
    } catch (err) {
      res.status(400).json(apiError("memory_file_refused", err.message, { detail: err.message }));
    }
  });
  app.post("/api/memory/projects/:slug/proposals/:hash", (req, res) => {
    try {
      const id = Number(req.params.hash);
      const action = req.body?.action;
      if (action !== "accept" && action !== "reject") {
        res.status(400).json(apiError("proposal_action_invalid", "action must be accept|reject"));
        return;
      }
      if (!Number.isInteger(id)) {
        res.status(400).json(apiError("proposal_id_invalid", "invalid proposal id"));
        return;
      }
      const p = memory.getProposal(viewerFromRequest(req), id);
      if (!p || !visibleToCaller(req, p)) {
        res.status(404).json(apiError("proposal_not_found", "proposal not found"));
        return;
      }
      if (rejectIfRuleTargetDenied(req, res, p)) return;
      const status = action === "accept" ? "accepted" : "rejected";
      const changed = p.status === "pending";
      if (changed) memory.decideProposal(id, status);
      res.json({ ok: true, changed, status });
    } catch (err) {
      res.status(400).json(apiError("proposal_refused", err.message, { detail: err.message }));
    }
  });
  app.post("/api/memory/proposals/:id", (req, res) => {
    try {
      const id = Number(req.params.id);
      const action = req.body?.action;
      if (action !== "accept" && action !== "reject") {
        res.status(400).json(apiError("proposal_action_invalid", "action must be accept|reject"));
        return;
      }
      if (!Number.isInteger(id)) {
        res.status(400).json(apiError("proposal_id_invalid", "invalid proposal id"));
        return;
      }
      const p = memory.getProposal(viewerFromRequest(req), id);
      if (!p || !visibleToCaller(req, p)) {
        res.status(404).json(apiError("proposal_not_found", "proposal not found"));
        return;
      }
      if (rejectIfRuleTargetDenied(req, res, p)) return;
      const status = action === "accept" ? "accepted" : "rejected";
      const changed = p.status === "pending";
      if (changed) memory.decideProposal(id, status);
      res.json({ ok: true, changed, status });
    } catch (err) {
      res.status(400).json(apiError("proposal_refused", err.message, { detail: err.message }));
    }
  });
  app.post("/api/memory/rules", (req, res) => {
    if (rejectIfRuleTargetDenied(req, res, req.body ?? {})) return;
    try {
      const rule = memory.addMemoryRule(req.body ?? {}, { actor: requestActor(req) });
      res.status(201).json({ ok: true, rule });
    } catch (err) {
      if (err instanceof memory.MemoryRuleError) {
        res.status(err.status).json({ ...apiError("memory_rule_refused", err.message, { detail: err.message }), duplicate: err.duplicate ?? null });
        return;
      }
      res.status(400).json(apiError("memory_rule_refused", err.message, { detail: err.message }));
    }
  });
  app.get("/api/memory/rules", (req, res) => {
    try {
      const opts = {};
      if (typeof req.query.scope === "string" && req.query.scope) opts.scope = req.query.scope;
      if (typeof req.query.project === "string" && req.query.project) opts.project = req.query.project;
      if (typeof req.query.agent === "string" && req.query.agent) opts.agent = req.query.agent;
      const sees = timon.identity.placesVisibleTo(req);
      const rules = memory.listRules(opts);
      res.json({ rules: sees === null ? rules : rules.filter(sees) });
    } catch (err) {
      res.status(400).json(apiError("memory_rule_refused", err.message, { detail: err.message }));
    }
  });
  app.delete("/api/memory/rules/:id", (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json(apiError("rule_id_invalid", "invalid rule id"));
        return;
      }
      const dryRun = dryRunOf(req);
      if (dryRun === null) {
        res.status(400).json(apiError("dry_run_invalid", "dry_run must be 1, true, 0 or false"));
        return;
      }
      const rule = memory.getRule(id);
      if (rule && !visibleToCaller(req, rule)) {
        res.status(404).json(apiError("rule_not_found", "rule not found"));
        return;
      }
      if (rule && rejectIfRuleTargetDenied(req, res, rule)) return;
      if (dryRun) {
        const preview = memory.previewMemoryRuleRemoval(id);
        if (!preview) {
          res.status(404).json(apiError("rule_not_found", "rule not found"));
          return;
        }
        res.json({ ok: true, dry_run: true, rule: preview.rule, fresh_conversation: preview.freshConversation });
        return;
      }
      const removed = memory.removeMemoryRule(id, requestActor(req));
      if (!removed) {
        res.status(404).json(apiError("rule_not_found", "rule not found"));
        return;
      }
      res.json({ ok: true, deleted: removed.rule, fresh_conversation: removed.freshConversation });
    } catch (err) {
      res.status(400).json(apiError("memory_rule_refused", err.message, { detail: err.message }));
    }
  });
  app.patch("/api/memory/rules/:id", (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) {
        res.status(400).json(apiError("rule_id_invalid", "invalid rule id"));
        return;
      }
      const b = req.body ?? {};
      const rule = memory.getRule(id);
      if (rule && !visibleToCaller(req, rule)) {
        res.status(404).json(apiError("rule_not_found", "rule not found"));
        return;
      }
      if (rule && rejectIfRuleTargetDenied(req, res, rule)) return;
      if (rejectIfRuleTargetDenied(req, res, b)) return;
      const patch = {};
      for (const k of ["scope", "project", "agent", "role", "kind", "text", "tier", "status"]) {
        if (k in b) patch[k] = b[k];
      }
      if ("attended_only" in b) {
        const refused = "attended_only must be true or false";
        if (typeof b.attended_only !== "boolean") {
          res.status(400).json(apiError("memory_rule_refused", refused, { detail: refused }));
          return;
        }
        patch.attended_only = b.attended_only;
      }
      if ("supersedes" in b) patch.supersedes = b.supersedes == null ? null : Number(b.supersedes);
      const edited = memory.editMemoryRule(id, patch);
      if (!edited) {
        res.status(404).json(apiError("rule_not_found", "rule not found"));
        return;
      }
      res.json({ ...edited.rule, fresh_conversation: edited.freshConversation });
    } catch (err) {
      res.status(400).json(apiError("memory_rule_refused", err.message, { detail: err.message }));
    }
  });
  app.get("/api/memory/audit", (req, res) => {
    try {
      const runId = typeof req.query.run === "string" ? req.query.run : void 0;
      const limit = req.query.limit ? Number(req.query.limit) : void 0;
      const sees = timon.identity.placesVisibleTo(req);
      const rows = memory.listAudit({ runId, limit });
      const audit = sees === null ? rows : rows.filter(sees);
      if (req.query.view === "runs") {
        res.json({ runs: summarizeAuditRuns(audit) });
        return;
      }
      res.json({ audit });
    } catch (err) {
      res.status(500).json(apiError("memory_read_failed", err.message, { detail: err.message }));
    }
  });
  app.post("/api/memory/backfill", (req, res) => {
    const b = req.body ?? {};
    memory.runBackfill({ project: b.project, onlyGlobal: b.onlyGlobal, dryRun: b.dryRun }).then((r) => res.json({ ok: true, ...r })).catch((err) => res.status(500).json(apiError("memory_backfill_failed", err.message, { detail: err.message })));
  });
  app.post("/api/memory/synthesize", (_req, res) => {
    memory.runSynthesisNow().then(() => res.json({ ok: true })).catch((err) => res.status(500).json(apiError("memory_synthesis_failed", err.message, { detail: err.message })));
  });
  app.get("/api/memory/search", (req, res) => {
    try {
      res.json(memory.searchMemoryHits(String(req.query.q ?? ""), void 0, viewerFromRequest(req), teamPlaceVisibility(req)));
    } catch (err) {
      res.status(500).json(apiError("memory_search_failed", err.message, { detail: err.message }));
    }
  });
  app.get("/api/agents/:name/docs", (req, res) => {
    if (rejectUnlessAny(req, res, AGENT_READ)) return;
    try {
      res.json({ files: memory.listDocs(req.params.name) });
    } catch (err) {
      res.status(400).json(apiError("agent_doc_refused", err.message, { detail: err.message }));
    }
  });
  app.get("/api/agents/:name/docs/:file", (req, res) => {
    if (rejectUnlessAny(req, res, AGENT_READ)) return;
    try {
      const content = memory.readDoc(req.params.name, req.params.file);
      if (content === null) {
        res.status(404).json(apiError("agent_doc_not_found", "doc not found"));
        return;
      }
      if (req.query.format === "json") {
        res.json({ name: req.params.file, content });
        return;
      }
      res.type("text/plain; charset=utf-8").send(content);
    } catch (err) {
      res.status(400).json(apiError("agent_doc_refused", err.message, { detail: err.message }));
    }
  });
  app.put("/api/agents/:name/docs/:file", timon.http.textBody(docMaxBytes), (req, res) => {
    const name = docWriteTarget(req, res);
    if (name === null) return;
    const json = req.is("application/json") ? JsonDocBody().safeParse(req.body) : null;
    const text = json ? null : TextDocBody().safeParse(req.body);
    if (json ? !json.success : !text?.success) {
      res.status(400).json(apiError("agent_doc_body_invalid", 'body must be the doc text (text/plain) or { "content": string }'));
      return;
    }
    const content = json?.success ? json.data.content : typeof text?.data === "string" ? text.data : "";
    if (Buffer.byteLength(content, "utf8") > docMaxBytes) {
      res.status(413).json(apiError("agent_doc_too_large", `doc too large (max ${docMaxBytes} bytes)`, { max: docMaxBytes }));
      return;
    }
    try {
      const info = memory.writeDoc(name, req.params.file, content);
      res.json(info);
    } catch (err) {
      res.status(400).json(apiError("agent_doc_refused", err.message, { detail: err.message }));
    }
  });
  app.delete("/api/agents/:name/docs/:file", (req, res) => {
    const name = docWriteTarget(req, res);
    if (name === null) return;
    try {
      const ok = memory.deleteDoc(name, req.params.file);
      if (!ok) {
        res.status(404).json(apiError("agent_doc_not_found", "doc not found"));
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json(apiError("agent_doc_refused", err.message, { detail: err.message }));
    }
  });
}

// src/index.ts
function apply(ctx) {
  useTimon(ctx.timon);
  registerRoutes(ctx.timon.http.router());
  ctx.timon.memory.start();
}
export {
  apply
};
