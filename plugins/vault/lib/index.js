// src/timon.ts
var timon;
function useTimon(api) {
  timon = api;
}

// src/vault-disc.ts
import { lstatSync, existsSync, readFileSync, readdirSync, statSync, watch } from "node:fs";
import { basename, join, sep } from "node:path";

// src/vault-disc-dates.ts
var ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
function isRealDay(s) {
  if (!ISO_DAY.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  if (y === void 0 || m === void 0 || d === void 0) return false;
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}
function localDay(ms) {
  const d = new Date(ms);
  const p2 = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
}
function day10(v) {
  if (v instanceof Date && !Number.isNaN(v.getTime())) return localDay(v.getTime());
  const s = typeof v === "string" ? v.slice(0, 10) : "";
  return isRealDay(s) ? s : "";
}
var NAME_DAY = /^(\d{4}-\d{2}-\d{2})(?![\d-])/;
function nameDay(basename3) {
  const m = NAME_DAY.exec(String(basename3 || ""));
  const hit = m?.[1];
  return hit && isRealDay(hit) ? hit : "";
}
function stampDay(ctimeMs, mtimeMs) {
  const c = Number(ctimeMs) || 0;
  const m = Number(mtimeMs) || 0;
  const pick = c && m ? Math.min(c, m) : c || m;
  return pick ? localDay(pick) : "";
}
function resolveCreated(fm, basename3, ctimeMs, mtimeMs) {
  const f = day10(fm?.created) || day10(fm?.date);
  if (f) return { day: f, source: "frontmatter" };
  const n = nameDay(basename3);
  if (n) return { day: n, source: "filename" };
  const s = stampDay(ctimeMs, mtimeMs);
  if (s) return { day: s, source: "stamp" };
  return { day: "", source: "none" };
}
function dateTally() {
  return { frontmatter: 0, filename: 0, stamp: 0, none: 0 };
}

// src/vault-disc.ts
var MONTHISH = /^\d{4}(?:[-_ ]?(?:\d{2}|Q[1-4]|W\d{1,2}))?$/i;
var TYPE_ALIAS = {
  people: "person",
  person: "person",
  "zettel/permanent": "zettel",
  "zettel/fleeting": "zettel",
  "zettel/literature": "zettel"
};
var SKIP_DIRS = /* @__PURE__ */ new Set(["node_modules"]);
var SKIP_FILES = /* @__PURE__ */ new Set(["claude.md", "readme.md", "license.md"]);
var WIKILINK = /!?\[\[([^\[\]|#^]+)(?:[#^][^\[\]|]*)?(?:\|[^\[\]]*)?\]\]/g;
var MDLINK = /\[[^\]]*\]\(([^)\s]+\.md)(?:\s[^)]*)?\)/g;
function emptyDisc() {
  return {
    vault: "vault",
    generated: formatGenerated(/* @__PURE__ */ new Date()),
    nodes: [],
    edges: [],
    stats: {
      files: 0,
      nodes: 0,
      edges: 0,
      unresolved: 0,
      orphans: 0,
      dates: dateTally(),
      templatesExcluded: true,
      ghostsIncluded: false
    }
  };
}
function formatGenerated(d) {
  const p2 = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
}
function readJson(root, rel) {
  try {
    return JSON.parse(readFileSync(join(root, rel), "utf8"));
  } catch {
    return null;
  }
}
function asFolder(value) {
  return typeof value === "string" && value.trim() ? norm(value) : "";
}
function templateDirs(root) {
  const out = /* @__PURE__ */ new Set();
  const core = readJson(root, ".obsidian/templates.json");
  if (core && typeof core === "object" && "folder" in core) {
    const folder = asFolder(core.folder);
    if (folder) out.add(folder);
  }
  const templater = readJson(root, ".obsidian/plugins/templater-obsidian/data.json");
  if (templater && typeof templater === "object" && "templates_folder" in templater) {
    const folder = asFolder(templater.templates_folder);
    if (folder) out.add(folder);
  }
  if (out.size === 0 && existsSync(join(root, "templates"))) {
    out.add("templates");
  }
  return [...out];
}
function dailyDir(root) {
  const dn = readJson(root, ".obsidian/daily-notes.json");
  if (dn && typeof dn === "object" && "folder" in dn) {
    return asFolder(dn.folder);
  }
  return "";
}
function norm(s) {
  return String(s).split(/[\\/]/).filter(Boolean).join("/");
}
function under(rel, dir) {
  return Boolean(dir) && (rel === dir || rel.startsWith(`${dir}/`));
}
function unquote(s) {
  return String(s).trim().replace(/^["']|["']$/g, "").trim();
}
function parseFrontmatter(raw) {
  const text = raw.replace(/^\uFEFF/, "");
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!m) return { fm: {}, body: text };
  const fm = {};
  const block = m[1] ?? "";
  const lines = block.split(/\r?\n/);
  let key = null;
  for (const line of lines) {
    const li = /^\s*-\s+(.*)$/.exec(line);
    if (li && key) {
      const cur = fm[key];
      const item = unquote(li[1] ?? "");
      if (Array.isArray(cur)) cur.push(item);
      else fm[key] = [item];
      continue;
    }
    const kv = /^([A-Za-z0-9_-]+)\s*:\s*(.*)$/.exec(line);
    if (!kv) continue;
    key = kv[1] ?? null;
    if (!key) continue;
    const v = (kv[2] ?? "").trim();
    if (v === "") {
      fm[key] = [];
      continue;
    }
    if (v.startsWith("[") && v.endsWith("]")) {
      fm[key] = v.slice(1, -1).split(",").map(unquote).filter(Boolean);
    } else {
      fm[key] = unquote(v);
    }
  }
  return { fm, body: text.slice(m[0].length) };
}
function stripCode(s) {
  return s.replace(/^```[\s\S]*?^```/gm, "\n").replace(/^~~~[\s\S]*?^~~~/gm, "\n").replace(/`[^`\n]*`/g, " ");
}
function scan(text, re, out) {
  re.lastIndex = 0;
  let m;
  while ((m = re.exec(text)) !== null) {
    const raw = m[1] ?? "";
    try {
      const decoded = decodeURIComponent(raw).trim();
      if (decoded) out.push(decoded);
    } catch {
      const t = raw.trim();
      if (t) out.push(t);
    }
  }
}
function mineLinks(body, fm) {
  const out = [];
  const clean = stripCode(body);
  scan(clean, WIKILINK, out);
  scan(clean, MDLINK, out);
  for (const v of Object.values(fm)) {
    const values = Array.isArray(v) ? v : [v];
    for (const s of values) {
      if (typeof s === "string" && s.includes("[[")) scan(s, WIKILINK, out);
    }
  }
  return out;
}
function deNumber(s) {
  return String(s).replace(/^[\s\d._)\-]+/, "").trim();
}
function slug(s) {
  return deNumber(s).toLowerCase().replace(/[\s_]+/g, "-");
}
function singular(s) {
  return s.replace(/ies$/, "y").replace(/([^aeious])s$/, "$1");
}
var VAULT_ROOT_FOLDER = "(vault root)";
var WIKI_NS = "wiki";
var WIKI_PROMOTED = /* @__PURE__ */ new Set(["projects", "perso"]);
var OWN_GROUP_BUCKET = "projects";
function promoDepth(seg) {
  if (seg[0] !== WIKI_NS) return 0;
  const bucket = seg[1];
  if (!bucket || !WIKI_PROMOTED.has(bucket) || seg.length <= 2) return 0;
  if (bucket === OWN_GROUP_BUCKET && seg.length > 3) return 2;
  return 1;
}
function paraFolder(relPath) {
  const seg = relPath.split("/");
  if (seg.length <= 1) return VAULT_ROOT_FOLDER;
  return seg[promoDepth(seg)] ?? VAULT_ROOT_FOLDER;
}
function paraDirs(relPath, flatMonths = false) {
  const parts = relPath.split("/");
  const seg = parts.slice(promoDepth(parts) + 1, -1);
  const out = [];
  for (let i = 0; i < seg.length; i++) {
    const part = seg[i] ?? "";
    if (MONTHISH.test(part)) {
      if (i === 0 && !flatMonths) out.push(part);
      break;
    }
    out.push(part);
  }
  return out;
}
function inferType(fm, relPath, tags, daily, isTpl) {
  const raw = typeof fm.type === "string" ? fm.type.toLowerCase() : "";
  if (raw) return TYPE_ALIAS[raw] ?? raw;
  if (tags.includes("daily-note")) return "daily";
  if (under(relPath, daily)) return "daily";
  if (isTpl(relPath)) return "template";
  const dirs = relPath.split("/").slice(0, -1).filter(Boolean);
  const named = dirs.filter((d) => !MONTHISH.test(d));
  const pick = named.length ? named[named.length - 1] : dirs[0];
  const type = pick ? singular(slug(pick)) : "";
  return type || "note";
}
function walk(root, dir, excludes, acc = []) {
  let entries = [];
  try {
    entries = readdirSync(dir);
  } catch {
    return acc;
  }
  for (const entry of entries) {
    const p = join(dir, entry);
    let st;
    try {
      st = lstatSync(p);
      if (st.isSymbolicLink()) continue;
    } catch {
      continue;
    }
    if (st.isDirectory()) {
      if (SKIP_DIRS.has(entry) || entry.startsWith(".")) continue;
      if (timon.vault.isExcluded(`${relativePosix(root, p)}/x.md`, excludes)) continue;
      walk(root, p, excludes, acc);
    } else if (entry.toLowerCase().endsWith(".md") && !SKIP_FILES.has(entry.toLowerCase())) {
      acc.push(p);
    }
  }
  return acc;
}
function flattenFmList(v) {
  if (v === void 0) return [];
  const arr = Array.isArray(v) ? v : [v];
  return arr.flatMap((t) => String(t).split(/[,\s]+/)).map((t) => t.replace(/^#/, "").trim()).filter(Boolean);
}
function relativePosix(root, abs) {
  const rel = abs.startsWith(root + sep) ? abs.slice(root.length + 1) : abs;
  return rel.split("\\").join("/");
}
function buildDisc(vault) {
  const root = vault.root;
  if (!existsSync(root)) return emptyDisc();
  const tplDirs = templateDirs(root);
  const daily = dailyDir(root);
  const isTpl = (rel) => tplDirs.some((d) => under(rel, d));
  const files = walk(root, root, vault.exclude).filter((abs) => {
    const rel = relativePosix(root, abs);
    return !isTpl(rel);
  });
  const notes = [];
  const byKey = /* @__PURE__ */ new Map();
  const dates = dateTally();
  for (const abs of files) {
    const relPath = relativePosix(root, abs);
    let raw;
    let st;
    try {
      raw = readFileSync(abs, "utf8");
      st = statSync(abs);
    } catch {
      continue;
    }
    const { fm, body } = parseFrontmatter(raw);
    const name = basename(abs, ".md");
    const dated = resolveCreated(fm, name, st.ctimeMs, st.mtimeMs);
    dates[dated.source]++;
    const tags = [...flattenFmList(fm.tags), ...flattenFmList(fm.tag)].filter(
      (t, i, a) => a.indexOf(t) === i
    );
    const dirs = paraDirs(relPath);
    const note = {
      id: relPath,
      label: name,
      folder: paraFolder(relPath),
      dirs,
      sub: dirs[0] ?? "",
      type: inferType(fm, relPath, tags, daily, isTpl),
      tags,
      created: dated.day,
      touched: localDay(st.mtimeMs),
      words: body.split(/\s+/).filter(Boolean).length,
      links: mineLinks(body, fm)
    };
    const idx = notes.push(note) - 1;
    const keys = [name, note.id, note.id.replace(/\.md$/, ""), ...flattenFmList(fm.aliases), ...flattenFmList(fm.alias)];
    for (const k of keys) {
      const kk = String(k).toLowerCase().trim();
      if (kk && !byKey.has(kk)) byKey.set(kk, idx);
    }
  }
  const resolve2 = (target) => {
    const t = target.toLowerCase().trim().replace(/\.md$/, "");
    const exact = byKey.get(t);
    if (exact !== void 0) return exact;
    const base = t.split("/").pop();
    if (!base) return -1;
    return byKey.get(base) ?? -1;
  };
  const edgeWeight = /* @__PURE__ */ new Map();
  let unresolved = 0;
  const addEdge = (i, j) => {
    if (i === j) return;
    const key = i < j ? `${i} ${j}` : `${j} ${i}`;
    edgeWeight.set(key, (edgeWeight.get(key) ?? 0) + 1);
  };
  for (let i = 0; i < notes.length; i++) {
    for (const target of notes[i].links) {
      const j = resolve2(target);
      if (j < 0) {
        unresolved++;
        continue;
      }
      addEdge(i, j);
    }
  }
  const edges = [...edgeWeight].map(([k, w]) => {
    const [a, b] = k.split(" ").map(Number);
    return { s: a ?? 0, t: b ?? 0, w };
  });
  const degree = new Array(notes.length).fill(0);
  for (const e of edges) {
    const ds = degree[e.s];
    const dt = degree[e.t];
    if (ds !== void 0) degree[e.s] = ds + 1;
    if (dt !== void 0) degree[e.t] = dt + 1;
  }
  const nodes = notes.map((n, i) => ({
    id: n.id,
    label: n.label,
    folder: n.folder,
    dirs: n.dirs,
    sub: n.sub,
    type: n.type,
    tags: n.tags,
    created: n.created,
    touched: n.touched,
    words: n.words,
    deg: degree[i] ?? 0
  }));
  return {
    // The folder's own name: the product has no name of its own for a user's notes.
    vault: vault.name || basename(root) || "vault",
    generated: formatGenerated(/* @__PURE__ */ new Date()),
    nodes,
    edges,
    stats: {
      files: files.length,
      nodes: nodes.length,
      edges: edges.length,
      unresolved,
      orphans: degree.filter((d) => d === 0).length,
      dates,
      templatesExcluded: true,
      ghostsIncluded: false
    }
  };
}
var states = /* @__PURE__ */ new Map();
function stateFor(root) {
  let st = states.get(root);
  if (!st) {
    st = { cached: null, excludeKey: "", watcher: null, watchInitialized: false, debounceTimer: null };
    states.set(root, st);
  }
  return st;
}
function invalidateCache(st) {
  if (st.debounceTimer) clearTimeout(st.debounceTimer);
  st.debounceTimer = setTimeout(() => {
    st.cached = null;
  }, 2e3);
  st.debounceTimer.unref();
}
function initWatcher(root, st) {
  if (st.watchInitialized) return;
  try {
    st.watcher = watch(root, { recursive: true }, () => {
      invalidateCache(st);
    });
    st.watcher.unref();
    st.watchInitialized = true;
  } catch {
  }
}
function closeVaultDiscWatchers() {
  for (const st of states.values()) {
    st.watcher?.close();
    if (st.debounceTimer) clearTimeout(st.debounceTimer);
  }
  states.clear();
}
function discOf(vault) {
  const st = stateFor(vault.root);
  initWatcher(vault.root, st);
  const key = vault.exclude.join("\n");
  if (st.excludeKey !== key) {
    st.cached = null;
    st.excludeKey = key;
  }
  if (st.cached) return st.cached;
  const disc = buildDisc(vault);
  if (disc.stats.nodes > 0) st.cached = disc;
  return disc;
}
var VAULT_ID_SEP = "::";
function getVaultDisc(vaultId) {
  const vaults = timon.vault.configuredVaults();
  const live = new Set(vaults.map((v) => v.root));
  for (const [root, st] of states) {
    if (live.has(root)) continue;
    st.watcher?.close();
    if (st.debounceTimer) clearTimeout(st.debounceTimer);
    states.delete(root);
  }
  if (vaults.length === 0) return emptyDisc();
  if (vaultId !== "all") return discOf(vaults.find((v) => v.id === vaultId) ?? vaults[0]);
  const out = emptyDisc();
  out.vault = "all";
  for (const vault of vaults) {
    const d = discOf(vault);
    const offset = out.nodes.length;
    for (const n of d.nodes) {
      out.nodes.push({
        ...n,
        id: `${vault.id}${VAULT_ID_SEP}${n.id}`,
        folder: vault.name,
        // The vault's own first-level folder moves one level down.
        dirs: [n.folder, ...n.dirs],
        sub: n.folder
      });
    }
    for (const e of d.edges) out.edges.push({ s: e.s + offset, t: e.t + offset, w: e.w });
    out.stats.files += d.stats.files;
    out.stats.unresolved += d.stats.unresolved;
    out.stats.orphans += d.stats.orphans;
    for (const k of Object.keys(d.stats.dates)) out.stats.dates[k] += d.stats.dates[k];
  }
  out.stats.nodes = out.nodes.length;
  out.stats.edges = out.edges.length;
  return out;
}

// src/vault-graph.ts
import { realpathSync, readFileSync as readFileSync2, readdirSync as readdirSync2, statSync as statSync2, watch as watch2 } from "node:fs";
import { basename as basename2, dirname, join as join2, resolve, sep as sep2 } from "node:path";
var states2 = /* @__PURE__ */ new Map();
function stateFor2(root) {
  let st = states2.get(root);
  if (!st) {
    st = { cachedGraph: null, excludeKey: "", watcher: null, watchInitialized: false, debounceTimer: null };
    states2.set(root, st);
  }
  return st;
}
function pruneStates(live) {
  for (const [root, st] of states2) {
    if (live.has(root)) continue;
    st.watcher?.close();
    if (st.debounceTimer) clearTimeout(st.debounceTimer);
    states2.delete(root);
  }
}
function closeVaultGraphWatchers() {
  pruneStates(/* @__PURE__ */ new Set());
}
var VAULT_ID_SEP2 = "::";
function parseFrontMatter(content) {
  if (!content.startsWith("---\n")) return { data: {}, body: content };
  const end = content.indexOf("\n---\n", 4);
  if (end === -1) return { data: {}, body: content };
  const fm = content.slice(4, end);
  const body = content.slice(end + 5);
  const data = {};
  for (const line of fm.split("\n")) {
    const colon = line.indexOf(":");
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim();
    const value = line.slice(colon + 1).trim();
    data[key] = value;
  }
  return { data, body };
}
function parseTags(raw) {
  const match = raw.match(/^\[(.*)\]$/);
  if (!match) return [];
  return match[1].split(",").map((t) => t.trim()).filter(Boolean);
}
var WIKILINK_RE = /\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g;
function extractWikilinks(content) {
  const targets = [];
  let match;
  WIKILINK_RE.lastIndex = 0;
  while ((match = WIKILINK_RE.exec(content)) !== null) {
    const t = match[1].split(/[#^]/)[0].trim();
    if (t) targets.push(t);
  }
  return targets;
}
function resolveWikilink(target, nodeMap, basenameIndex, sourceId) {
  if (nodeMap.has(target)) return target;
  const bn = basename2(target);
  if (!bn) return null;
  const candidates = basenameIndex.get(bn);
  if (!candidates || candidates.length === 0) return null;
  if (candidates.length === 1) return candidates[0];
  const sourceFolder = dirname(sourceId);
  for (const c of candidates) {
    if (dirname(c) === sourceFolder) return c;
  }
  return null;
}
function buildGraph(vault) {
  const root = vault.root;
  const nodes = [];
  const nodeMap = /* @__PURE__ */ new Map();
  const basenameIndex = /* @__PURE__ */ new Map();
  let files = [];
  try {
    files = readdirSync2(root, {
      recursive: true,
      encoding: "utf8"
    }).filter((f) => f.endsWith(".md") && !timon.vault.isExcluded(f, vault.exclude));
  } catch {
    return { nodes: [], links: [], stats: { noteCount: 0, linkCount: 0, generatedAt: Date.now() } };
  }
  const contents = /* @__PURE__ */ new Map();
  for (const relPath of files) {
    let absPath;
    try {
      absPath = realpathSync(join2(root, relPath));
    } catch {
      continue;
    }
    if (!timon.vault.isInsideRoot(root, absPath)) continue;
    let content;
    let mtime;
    try {
      content = readFileSync2(absPath, "utf8");
      mtime = statSync2(absPath).mtimeMs;
    } catch {
      continue;
    }
    const { data } = parseFrontMatter(content);
    const id = relPath.replace(/\.md$/, "");
    const title = data["title"] ?? basename2(relPath, ".md");
    const segments = relPath.split(sep2);
    const folder = segments.length > 1 ? segments[0] ?? "" : "";
    const tags = data["tags"] ? parseTags(data["tags"]) : [];
    contents.set(id, content);
    const node = { id, title, folder, tags, degree: 0, mtime, vault: vault.id };
    nodes.push(node);
    nodeMap.set(id, node);
    const bn = basename2(relPath, ".md");
    const existing = basenameIndex.get(bn);
    if (existing) {
      existing.push(id);
    } else {
      basenameIndex.set(bn, [id]);
    }
  }
  const links = [];
  const linkSet = /* @__PURE__ */ new Set();
  for (const [sourceId, content] of contents) {
    const targets = extractWikilinks(content);
    for (const target of targets) {
      const resolved = resolveWikilink(target, nodeMap, basenameIndex, sourceId);
      if (!resolved) continue;
      const key = `${sourceId}->${resolved}`;
      if (linkSet.has(key)) continue;
      linkSet.add(key);
      links.push({ source: sourceId, target: resolved });
    }
  }
  for (const link of links) {
    const src = nodeMap.get(link.source);
    const tgt = nodeMap.get(link.target);
    if (src) src.degree++;
    if (tgt) tgt.degree++;
  }
  return {
    nodes,
    links,
    stats: {
      noteCount: nodes.length,
      linkCount: links.length,
      generatedAt: Date.now()
    }
  };
}
function invalidateCache2(st) {
  if (st.debounceTimer) clearTimeout(st.debounceTimer);
  st.debounceTimer = setTimeout(() => {
    st.cachedGraph = null;
  }, 2e3);
  st.debounceTimer.unref();
}
function initWatcher2(root, st) {
  if (st.watchInitialized) return;
  try {
    st.watcher = watch2(root, { recursive: true }, () => {
      invalidateCache2(st);
    });
    st.watcher.unref();
    st.watchInitialized = true;
  } catch {
  }
}
function pickVault(vaults, vaultId) {
  return vaults.find((v) => v.id === vaultId) ?? vaults[0];
}
function getVaultNote(id, vaultId) {
  const vaults = timon.vault.configuredVaults();
  let vault = pickVault(vaults, vaultId);
  let relId = id;
  const sepAt = id.indexOf(VAULT_ID_SEP2);
  if (sepAt > 0) {
    const prefixed = vaults.find((v) => v.id === id.slice(0, sepAt));
    if (prefixed) {
      vault = prefixed;
      relId = id.slice(sepAt + VAULT_ID_SEP2.length);
    }
  }
  if (!vault) return null;
  const root = vault.root;
  let absPath;
  try {
    absPath = realpathSync(resolve(root, `${relId}.md`));
  } catch {
    return null;
  }
  if (absPath !== join2(root, `${relId}.md`) || !timon.vault.isInsideRoot(root, absPath)) return null;
  if (timon.vault.isExcluded(`${relId}.md`, vault.exclude)) return null;
  let content;
  let mtime;
  try {
    content = readFileSync2(absPath, "utf8");
    mtime = statSync2(absPath).mtimeMs;
  } catch {
    return null;
  }
  const { data } = parseFrontMatter(content);
  const segments = relId.split(sep2);
  return {
    id,
    title: data["title"] ?? basename2(relId),
    folder: segments.length > 1 ? segments[0] ?? "" : "",
    content,
    mtime,
    vault: vault.id
  };
}
function emptyGraph() {
  return { nodes: [], links: [], stats: { noteCount: 0, linkCount: 0, generatedAt: Date.now() } };
}
function graphOf(vault) {
  const st = stateFor2(vault.root);
  initWatcher2(vault.root, st);
  const key = vault.exclude.join("\n");
  if (st.excludeKey !== key) {
    st.cachedGraph = null;
    st.excludeKey = key;
  }
  if (st.cachedGraph) return st.cachedGraph;
  const graph = buildGraph(vault);
  if (graph.stats.noteCount > 0) st.cachedGraph = graph;
  return graph;
}
function getVaultGraph(vaultId) {
  const vaults = timon.vault.configuredVaults();
  pruneStates(new Set(vaults.map((v) => v.root)));
  if (vaults.length === 0) return emptyGraph();
  if (vaultId !== "all") {
    const vault = pickVault(vaults, vaultId);
    return vault ? graphOf(vault) : emptyGraph();
  }
  const nodes = [];
  const links = [];
  for (const vault of vaults) {
    const g = graphOf(vault);
    const pre = `${vault.id}${VAULT_ID_SEP2}`;
    for (const n of g.nodes) nodes.push({ ...n, id: pre + n.id });
    for (const l of g.links) links.push({ source: pre + l.source, target: pre + l.target });
  }
  return { nodes, links, stats: { noteCount: nodes.length, linkCount: links.length, generatedAt: Date.now() } };
}

// src/routes.ts
function schemas() {
  const { z } = timon.kit;
  return {
    add: z.object({
      name: z.string().max(80).optional(),
      path: z.string().min(1).max(4096),
      exclude: z.array(z.string().max(500)).max(200).optional()
    }),
    exclude: z.object({ exclude: z.array(z.string().max(500)).max(200) })
  };
}
function vaultParam(req) {
  return typeof req.query.vault === "string" && req.query.vault ? req.query.vault : void 0;
}
function summaries() {
  const { configuredVaults, declaredVaults, DEFAULT_VAULT_EXCLUDES } = timon.vault;
  const reachable = new Map(configuredVaults().map((v) => [v.id, v]));
  return declaredVaults().map((v) => {
    const live = reachable.get(v.id);
    return {
      id: v.id,
      name: v.name,
      path: v.path,
      exclude: live?.exclude ?? v.exclude ?? [...DEFAULT_VAULT_EXCLUDES],
      reachable: Boolean(live)
    };
  });
}
function guardWrite(req, res) {
  if (!timon.identity.isPersonAuth(req.auth)) {
    res.status(401).json({ error: "unauthorized" });
    return false;
  }
  return !timon.identity.rejectIfDenied(req, res, "settings:write");
}
function registerRoutes(app) {
  const { apiError } = timon.kit;
  const { addVault, configuredVaults, DEFAULT_VAULT_EXCLUDES, removeVault, setVaultExcludes } = timon.vault;
  const schema = schemas();
  app.get("/api/vault/graph", (req, res) => {
    res.json({
      ...getVaultGraph(vaultParam(req)),
      configured: configuredVaults().length > 0,
      vaults: summaries()
    });
  });
  app.get("/api/vault/disc", (req, res) => {
    res.json(getVaultDisc(vaultParam(req)));
  });
  app.get("/api/vault/note", (req, res) => {
    const id = typeof req.query.id === "string" ? req.query.id : "";
    if (!id) {
      res.status(400).json(apiError("vault_note_id_required", "id required"));
      return;
    }
    const note = getVaultNote(id, vaultParam(req));
    if (!note) {
      res.status(404).json(apiError("vault_note_not_found", "note not found"));
      return;
    }
    res.json(note);
  });
  app.get("/api/vault/vaults", (_req, res) => {
    res.json({ vaults: summaries(), defaultExclude: [...DEFAULT_VAULT_EXCLUDES] });
  });
  app.post("/api/vault/vaults", (req, res) => {
    if (!guardWrite(req, res)) return;
    const parsed = schema.add.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(apiError("vault_invalid", "a vault needs a path"));
      return;
    }
    const out = addVault(parsed.data);
    if (!out.ok) {
      res.status(400).json(apiError("vault_path_refused", out.error, { detail: out.error }));
      return;
    }
    res.status(201).json({ vault: out.vault, vaults: summaries() });
  });
  app.delete("/api/vault/vaults/:id", (req, res) => {
    if (!guardWrite(req, res)) return;
    const out = removeVault(req.params.id ?? "");
    if (!out.ok) {
      res.status(404).json(apiError("vault_not_found", out.error));
      return;
    }
    res.json({ vaults: summaries() });
  });
  app.put("/api/vault/vaults/:id/exclude", (req, res) => {
    if (!guardWrite(req, res)) return;
    const parsed = schema.exclude.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json(apiError("vault_invalid", "exclude must be a list of folders"));
      return;
    }
    const out = setVaultExcludes(req.params.id ?? "", parsed.data.exclude);
    if (!out.ok) {
      res.status(404).json(apiError("vault_not_found", out.error));
      return;
    }
    res.json({ vaults: summaries() });
  });
}

// src/index.ts
function apply(ctx) {
  useTimon(ctx.timon);
  registerRoutes(ctx.timon.http.router());
  ctx.effect(() => () => {
    closeVaultGraphWatchers();
    closeVaultDiscWatchers();
  });
}
export {
  apply
};
