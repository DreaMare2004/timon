/**
 * How full a mission's context window is: what `GET /api/missions/:id` (and so
 * `mission_status` and `timon status`) answers in `context_tokens`,
 * `context_window` and `context_percent`.
 *
 * `tokens_in` cannot tell: it is the input of the last turn without the cached
 * prompt, so a conversation of 80 000 tokens may read `4`.
 *
 * `?view=status` is polled every 1.5 s, so nothing here reads the whole
 * journal: each scan walks back from its end and stops at the first row that
 * answers.
 */
import { missionModel, type AgentConfig } from './agent-config.js';
import type { CatalogModel } from './backends/catalog-model.js';
import { catalogBackend } from './backends/catalog.js';
import { implicitBackendName } from './backends/index.js';
import { dbApi, type MissionRow } from './db.js';
import { CHAT_VIEW_SQL, likePrefix } from './mission-events-view.js';

export interface MissionContextUsage {
  /** Tokens the main conversation held at its last step, `null` before the first one. */
  context_tokens: number | null;
  /** The model's window in tokens, `null` when no reliable source gives it. */
  context_window: number | null;
  /** Share of the window in use, one decimal, `null` when either figure is unknown. */
  context_percent: number | null;
}

/** The row the current context size was read from. */
export interface ContextSnapshot {
  tokens: number;
  /** The model that answered, when the row names it. */
  model: string | null;
}

const COMPACTED_SQL = `type = 'system' AND payload LIKE ${likePrefix('{"type":"system","subtype":"compact_boundary"')}`;

const SNAPSHOT_PAGE = 50;
/** A subagent at work writes its own rows in the journal while the main
 *  conversation waits: the walk goes on past them, but never without end. */
const SNAPSHOT_MAX_PAGES = 10;
/** A failed turn may report no window: the results before it still do. */
const RESULTS_MAX = 5;

const positive = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0);

/** Every row read here is a chat-view row: `CHAT_VIEW_SQL` brings its partial index. */
function newest<T>(missionId: string, where: string, params: number[], limit: number, columns: string): T[] {
  return dbApi.scanMissionEvents(missionId, {
    where: `(${where}) AND ${CHAT_VIEW_SQL}`, params, order: 'DESC', limit, columns,
  }) as T[];
}

/**
 * The context size of the main conversation just before event `below`: the
 * usage of its last API call, the count a provider writes on the `result` when
 * its answers carry none, or what a compaction left. A subagent has a context
 * of its own, so its rows never count.
 */
export function lastContextSnapshot(missionId: string, below: number): ContextSnapshot | null {
  type Row = {
    id: number; type: string; sub: string | null; model: unknown;
    tin: unknown; tread: unknown; tmake: unknown; ctx: unknown; post: unknown;
  };
  let before = below;
  // Set by a compaction, which names no model: the answer before it does.
  let compacted: number | null = null;
  const unnamed = (): ContextSnapshot | null => (compacted === null ? null : { tokens: compacted, model: null });
  for (let page = 0; page < SNAPSHOT_MAX_PAGES; page += 1) {
    const rows = newest<Row>(missionId, `id < ? AND (type IN ('assistant', 'result') OR (${COMPACTED_SQL}))`, [before], SNAPSHOT_PAGE,
      `id, type, json_extract(payload, '$.parent_tool_use_id') AS sub,
        json_extract(payload, '$.message.model') AS model,
        json_extract(payload, '$.message.usage.input_tokens') AS tin,
        json_extract(payload, '$.message.usage.cache_read_input_tokens') AS tread,
        json_extract(payload, '$.message.usage.cache_creation_input_tokens') AS tmake,
        json_extract(payload, '$.context_tokens') AS ctx,
        json_extract(payload, '$.compact_metadata.post_tokens') AS post`);
    for (const row of rows) {
      if (row.sub) continue;
      const tokens = row.type === 'assistant' ? positive(row.tin) + positive(row.tread) + positive(row.tmake)
        : positive(row.type === 'result' ? row.ctx : row.post);
      if (!tokens) continue;
      if (row.type === 'system') compacted ??= tokens;
      else return { tokens: compacted ?? tokens, model: typeof row.model === 'string' && row.model ? row.model : null };
    }
    if (rows.length < SNAPSHOT_PAGE) return unnamed();
    before = rows.at(-1)!.id;
  }
  return unnamed();
}

interface ReportedWindows {
  /** `modelUsage` windows, by the model names the runtime gives. */
  byModel: Array<{ model: string; window: number }>;
  /** What the report says when no name matches: the session's own window, else the widest. */
  overall: number;
}

/** The windows of the last `result` that says something about the context. */
function reportedWindows(missionId: string): ReportedWindows | null {
  type Row = { id: number; mu: string | null; win: unknown; ctx: unknown };
  let before = Number.MAX_SAFE_INTEGER;
  for (let i = 0; i < RESULTS_MAX; i += 1) {
    const [row] = newest<Row>(missionId, `id < ? AND type = 'result'`, [before], 1,
      `id, CASE json_type(payload, '$.modelUsage') WHEN 'object' THEN json_extract(payload, '$.modelUsage') END AS mu,
        json_extract(payload, '$.context_window') AS win,
        json_extract(payload, '$.context_tokens') AS ctx`);
    if (!row) return null;
    const usage = (row.mu ? JSON.parse(row.mu) : {}) as Record<string, { contextWindow?: unknown; canonicalModel?: unknown } | null>;
    const byModel = Object.entries(usage).flatMap(([key, value]) => {
      const window = positive(value?.contextWindow);
      if (!window) return [];
      const canonical = value?.canonicalModel;
      return [{ model: key, window }, ...(typeof canonical === 'string' && canonical ? [{ model: canonical, window }] : [])];
    });
    const overall = positive(row.win) || Math.max(0, ...byModel.map((entry) => entry.window));
    if (overall) {
      // The model or the backend changed since: the names still hold, the rest does not.
      const [switched] = dbApi.scanMissionEvents(missionId, {
        where: `id > ? AND type IN ('model_switch', 'backend_switch') AND ${CHAT_VIEW_SQL}`,
        params: [row.id], order: 'ASC', limit: 1, columns: 'id',
      });
      return { byModel, overall: switched ? 0 : overall };
    }
    // This provider counts its context without naming a window: an older
    // result belongs to the backend the mission was on before.
    if (positive(row.ctx)) return null;
    before = row.id;
  }
  return null;
}

/** A model without its snapshot date and context tag: the CLI reports
 *  `claude-opus-4-6[1m]` for answers signed `claude-opus-4-6`. */
const bareSlug = (slug: string): string => slug.replace(/\[[^\]]*\]$/, '').replace(/[-@]\d{8}$/, '');

/** Same order as the chat's gauge (`contextLimitFor` in the app): a window the
 *  user typed, then the runtime's, then the catalogue's. Never a default. */
function contextWindow(models: string[], listed: CatalogModel[], reported: ReportedWindows | null): number | null {
  const known = models.map((slug) => listed.find((model) => model.slug === slug));
  const typed = known.find((model) => model?.contextWindowDeclared && model.contextWindow);
  if (typed?.contextWindow) return typed.contextWindow;
  // A session's own window (ACP) is a runtime figure too, only without a name.
  if (reported?.overall && !reported.byModel.length) return reported.overall;
  for (const [i, slug] of models.entries()) {
    const named = (reported?.byModel ?? []).filter((entry) => bareSlug(entry.model) === bareSlug(slug));
    if (named.length) return Math.max(...named.map((entry) => entry.window));
    const cataloged = known[i]?.contextWindow;
    if (cataloged) return cataloged;
  }
  return reported?.overall || null;
}

/** `cfg`: the configuration of the mission's agent, `{}` when it is gone. */
export function missionContextUsage(
  mission: Pick<MissionRow, 'id' | 'backend_override' | 'model_override'>,
  cfg: Pick<AgentConfig, 'backend' | 'model'>,
): MissionContextUsage {
  const snapshot = lastContextSnapshot(mission.id, Number.MAX_SAFE_INTEGER);
  const backend = catalogBackend(mission.backend_override || cfg.backend || implicitBackendName());
  // Launched without a model, a mission runs its backend's default one.
  const model = missionModel(cfg, mission) ?? backend?.defaultModel;
  const models = [snapshot?.model, model].filter((slug): slug is string => !!slug);
  const window = contextWindow(models, backend?.models ?? [], reportedWindows(mission.id));
  return {
    context_tokens: snapshot?.tokens ?? null,
    context_window: window,
    context_percent: snapshot && window ? Math.round((snapshot.tokens / window) * 1000) / 10 : null,
  };
}
