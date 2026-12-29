// src/progress.ts
import { existsSync } from "node:fs";

// src/timon.ts
var timon;
function useTimon(api) {
  timon = api;
}

// src/progress.ts
var VF_STALE_MS = 2 * 60 * 1e3;
function vfDbPath() {
  return timon.settings.settingStr("VF_DB_PATH");
}
var handle = null;
var handlePath = null;
function closeHandle() {
  try {
    handle?.close();
  } catch {
  }
  handle = null;
  handlePath = null;
}
function openDb() {
  const path = vfDbPath();
  if (handle && handlePath === path) return handle;
  if (handle) closeHandle();
  if (!path || !existsSync(path)) return null;
  try {
    handle = timon.database.openReadOnly(path);
    handlePath = path;
    return handle;
  } catch {
    closeHandle();
    return null;
  }
}
function ratioOf(current, total) {
  if (total <= 0) return null;
  return Math.min(1, Math.max(0, current / total));
}
function etaOf(row, now) {
  if (row.total <= 0 || row.current <= 0 || row.current >= row.total) return null;
  const elapsed = now - row.started_at;
  if (elapsed <= 0) return null;
  return Math.round(elapsed / row.current * (row.total - row.current));
}
function readVideoFactoryProgress() {
  const now = Date.now();
  const db = openDb();
  if (!db) return { available: false, now, jobs: [] };
  try {
    const rows = db.prepare(
      `SELECT p.job_id, p.stage, p.phase, p.current, p.total, p.unit, p.label,
                p.started_at, p.updated_at, j.theme, j.format, j.status
           FROM job_progress p JOIN jobs j ON j.id = p.job_id
          ORDER BY p.updated_at DESC`
    ).all();
    return {
      available: true,
      now,
      jobs: rows.map((r) => ({
        job_id: r.job_id,
        theme: r.theme,
        format: r.format,
        status: r.status,
        stage: r.stage,
        phase: r.phase,
        current: Number(r.current),
        total: Number(r.total),
        unit: r.unit === "sec" ? "sec" : "item",
        label: r.label,
        started_at: Number(r.started_at),
        updated_at: Number(r.updated_at),
        ratio: ratioOf(Number(r.current), Number(r.total)),
        eta_ms: etaOf(
          { current: Number(r.current), total: Number(r.total), started_at: Number(r.started_at) },
          now
        ),
        stale: now - Number(r.updated_at) > VF_STALE_MS
      }))
    };
  } catch {
    closeHandle();
    return { available: false, now, jobs: [] };
  }
}

// src/routes.ts
function registerRoutes(app) {
  app.get("/api/video-factory/progress", (req, res) => {
    if (timon.identity.rejectUnlessAny(req, res, ["projects:manage", "widget:video-factory", "plugin:video-factory", "plugin:@timon/video-factory"])) return;
    res.json(readVideoFactoryProgress());
  });
}

// src/index.ts
function apply(ctx) {
  useTimon(ctx.timon);
  registerRoutes(ctx.timon.http.router());
}
export {
  apply
};
