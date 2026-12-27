import {
  Cloud,
  CloudDownload,
  CloudUpload,
  Copy,
  DialogScope,
  FolderGit2,
  GitBranch,
  GitMerge,
  GitRemoteCreateDialog,
  Link2,
  Pencil,
  RefreshCw,
  Settings2,
  Tag,
  Trash2,
  Upload,
  X
} from "/api/ui/plugin-bundles/git/client-chunk-RG7VUJLS.js";
import {
  t
} from "/api/ui/plugin-bundles/git/client-chunk-6O7PQ5T2.js";

// src/git-panel.tsx
import { createElement as createElement5, useSyncExternalStore } from "react";
import { WIDGET_SELECT, WidgetButton, apiErrorMessageOrNull as apiErrorMessageOrNull2, gitRepoId as gitRepoId3, refreshGit, useGit as useGit2, useZoneVisible } from "@timon/system";
import { cn as cn5 } from "@timon/ui";

// src/git-branches.tsx
import { createElement, useState } from "react";
import { checkoutBranch, openTextFile, toast, useAccess } from "@timon/system";
import { apiErrorMessage, cn } from "@timon/ui";
var SECTION_TITLE = "mb-1.5 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/60";
function GitBranches({
  slug,
  repo,
  agentId,
  data,
  remote
}) {
  const [openingFile, setOpeningFile] = useState(null);
  const [checkingOut, setCheckingOut] = useState(null);
  const manage = useAccess("projects:manage");
  const totalChanges = data.staged.length + data.unstaged.length + data.untracked.length;
  const unpublished = new Set(
    remote && remote.remote ? remote.branches.filter((b) => !b.published).map((b) => b.name) : []
  );
  async function openFile(rel) {
    setOpeningFile(rel);
    try {
      const path = repo ? `${repo}/${rel}` : rel;
      const r = await fetch(
        "/api/ui/agents/" + encodeURIComponent(agentId) + "/files?path=" + encodeURIComponent(path)
      );
      const j = await r.json();
      if (!r.ok || j.kind !== "file") {
        toast.error(apiErrorMessage(j, t("branches.cannotOpen", { path: rel })));
        return;
      }
      openTextFile(agentId, j);
    } catch (e) {
      toast.error(String(e));
    } finally {
      setOpeningFile(null);
    }
  }
  async function checkout(branch) {
    setCheckingOut(branch);
    try {
      await checkoutBranch(slug, branch, totalChanges, repo);
    } finally {
      setCheckingOut(null);
    }
  }
  return /* @__PURE__ */ createElement("div", { className: "flex flex-col gap-3 px-2.5 py-2" }, /* @__PURE__ */ createElement("section", null, /* @__PURE__ */ createElement("div", { className: SECTION_TITLE }, t("branches.workingTree")), totalChanges === 0 ? /* @__PURE__ */ createElement("div", { className: "text-[11px] text-muted-foreground/50" }, t("branches.clean")) : /* @__PURE__ */ createElement("div", { className: "flex flex-col gap-px" }, data.staged.map((f) => /* @__PURE__ */ createElement(
    GitFileRow,
    {
      key: "s:" + f,
      path: f,
      status: "S",
      tone: "text-emerald-400",
      dot: "bg-emerald-400",
      loading: openingFile === f,
      onClick: () => void openFile(f)
    }
  )), data.unstaged.map((f) => /* @__PURE__ */ createElement(
    GitFileRow,
    {
      key: "u:" + f,
      path: f,
      status: "M",
      tone: "text-amber-400",
      dot: "bg-amber-400",
      loading: openingFile === f,
      onClick: () => void openFile(f)
    }
  )), data.untracked.map((f) => /* @__PURE__ */ createElement(
    GitFileRow,
    {
      key: "t:" + f,
      path: f,
      status: "?",
      tone: "text-zinc-400",
      dot: "bg-zinc-500",
      loading: openingFile === f,
      onClick: () => void openFile(f)
    }
  )))), /* @__PURE__ */ createElement("section", null, /* @__PURE__ */ createElement("div", { className: SECTION_TITLE }, t("branches.title")), manage.denied && /* @__PURE__ */ createElement("p", { className: "mb-1 text-[10.5px] leading-snug text-muted-foreground" }, manage.denied), /* @__PURE__ */ createElement("div", { className: "flex flex-col gap-0.5" }, data.branches.map((b) => {
    const canSwitch = manage.allowed && !b.current && !b.worktree;
    const isLoading = checkingOut === b.name;
    return /* @__PURE__ */ createElement(
      "button",
      {
        key: b.name,
        type: "button",
        disabled: !canSwitch || !!checkingOut,
        onClick: () => canSwitch && void checkout(b.name),
        title: b.worktree ? t("branches.occupied") : b.current ? t("branches.current") : manage.denied ?? t("branches.checkout", { branch: b.name }),
        className: cn(
          "flex w-full items-start gap-1.5 rounded px-1 py-0.5 text-left",
          b.current && "bg-primary/10",
          canSwitch && "cursor-pointer hover:bg-muted/50",
          !canSwitch && "cursor-default",
          isLoading && "opacity-60"
        )
      },
      /* @__PURE__ */ createElement(
        GitBranch,
        {
          className: cn("mt-0.5 size-3 shrink-0", b.current ? "text-primary" : "text-muted-foreground/40")
        }
      ),
      /* @__PURE__ */ createElement("div", { className: "min-w-0 flex-1" }, /* @__PURE__ */ createElement("div", { className: "flex min-w-0 items-center gap-1" }, /* @__PURE__ */ createElement(
        "span",
        {
          className: cn(
            "truncate text-[11.5px]",
            b.current ? "font-semibold text-foreground" : "text-muted-foreground"
          )
        },
        b.name
      ), b.worktree && /* @__PURE__ */ createElement("span", { className: "shrink-0 rounded bg-sky-500/20 px-1 text-[9px] font-semibold text-sky-400" }, t("branches.worktree")), unpublished.has(b.name) && /* @__PURE__ */ createElement(
        "span",
        {
          className: "shrink-0 rounded bg-warning/10 px-1 text-[9px] font-semibold text-warning",
          title: t("branches.localOnlyTitle")
        },
        t("branches.localOnly")
      )), (b.ahead > 0 || b.behind > 0) && /* @__PURE__ */ createElement("div", { className: "text-[10px] font-medium tabular-nums" }, b.ahead > 0 && /* @__PURE__ */ createElement("span", { className: "text-emerald-400" }, "↑", b.ahead), b.ahead > 0 && b.behind > 0 && " ", b.behind > 0 && /* @__PURE__ */ createElement("span", { className: "text-rose-400" }, "↓", b.behind)), b.lastCommitSubject && /* @__PURE__ */ createElement("div", { className: "truncate text-[10px] text-muted-foreground/50" }, b.lastCommitSubject)),
      b.merged && !b.current && /* @__PURE__ */ createElement(GitMerge, { className: "mt-0.5 size-3 shrink-0 text-muted-foreground/30" })
    );
  }))));
}
function GitFileRow({
  path,
  status,
  tone,
  dot,
  loading,
  onClick
}) {
  const name = path.split("/").pop() ?? path;
  const dir = path.includes("/") ? path.slice(0, path.lastIndexOf("/") + 1) : "";
  return /* @__PURE__ */ createElement(
    "button",
    {
      type: "button",
      onClick,
      disabled: loading,
      title: path,
      className: cn(
        "group flex w-full items-center gap-1.5 rounded px-1 py-0.5 text-left",
        "hover:bg-muted/50 disabled:opacity-60"
      )
    },
    /* @__PURE__ */ createElement("span", { className: cn("size-2 shrink-0 rounded-full", dot) }),
    /* @__PURE__ */ createElement("span", { className: cn("min-w-0 flex-1 truncate text-[11px]", tone) }, dir && /* @__PURE__ */ createElement("span", { className: "opacity-50" }, dir), name),
    /* @__PURE__ */ createElement("span", { className: cn("shrink-0 text-[10px] font-bold", tone) }, status)
  );
}

// src/git-graph-view.tsx
import { Fragment, createElement as createElement2, useMemo, useState as useState2 } from "react";
import { apiErrorMessageOrNull, toast as toast2, useGit } from "@timon/system";
import { cn as cn2, formatDateTime } from "@timon/ui";

// src/git-format.ts
import { formatAgeShort, formatRelativeTime } from "@timon/ui";
function ageLabel(ts, now) {
  return now - ts < 6e4 ? formatRelativeTime(now, now) : formatAgeShort(now - ts);
}
function agoLabel(ts, now) {
  return formatRelativeTime(Math.min(ts, now), now);
}

// src/git-graph.ts
function firstFree(slots) {
  const i = slots.indexOf(null);
  return i === -1 ? slots.length : i;
}
function layoutGraph(commits) {
  let slots = [];
  let nextColor = 0;
  let lanes = 0;
  const rows = [];
  for (const commit of commits) {
    const before = slots;
    slots = before.slice();
    const edges = [];
    let lane = before.findIndex((s) => s?.sha === commit.hash);
    let color;
    if (lane === -1) {
      lane = firstFree(slots);
      color = nextColor++;
    } else {
      color = before[lane].color;
    }
    before.forEach((s, j) => {
      if (!s) return;
      edges.push(s.sha === commit.hash ? { half: "top", from: j, to: lane, color: s.color } : { half: "top", from: j, to: j, color: s.color });
      if (s.sha === commit.hash) slots[j] = null;
    });
    const handedOver = /* @__PURE__ */ new Map();
    const [first, ...merged] = commit.parents;
    if (first) {
      const shared = slots.findIndex((s) => s?.sha === first);
      if (shared !== -1 && shared < lane) {
        edges.push({ half: "bottom", from: lane, to: shared, color });
      } else {
        if (shared !== -1) {
          handedOver.set(shared, lane);
          slots[shared] = null;
        }
        slots[lane] = { sha: first, color };
        edges.push({ half: "bottom", from: lane, to: lane, color });
      }
    }
    for (const parent of merged) {
      const shared = slots.findIndex((s) => s?.sha === parent);
      if (shared !== -1) {
        edges.push({ half: "bottom", from: lane, to: shared, color: slots[shared].color });
        continue;
      }
      const k = firstFree(slots);
      const c = nextColor++;
      slots[k] = { sha: parent, color: c };
      edges.push({ half: "bottom", from: lane, to: k, color: c });
    }
    before.forEach((s, j) => {
      if (!s || s.sha === commit.hash) return;
      const into = handedOver.get(j);
      if (into !== void 0) edges.push({ half: "bottom", from: j, to: into, color: s.color });
      else if (slots[j] === s) edges.push({ half: "bottom", from: j, to: j, color: s.color });
    });
    while (slots.length > 0 && slots[slots.length - 1] === null) slots.pop();
    lanes = Math.max(lanes, before.length, slots.length, lane + 1);
    rows.push({ commit, lane, color, edges });
  }
  return { rows, lanes };
}
function pathTail(path) {
  const parts = path.split(/[\\/]/).filter(Boolean);
  return parts[parts.length - 1] ?? path;
}
function pillsFor(commit, worktrees, currentBranch) {
  const locals = commit.refs.filter((r) => r.kind === "branch").map((r) => r.name);
  const remotes = commit.refs.filter((r) => r.kind === "remote").map((r) => r.name);
  const headHere = commit.refs.some((r) => r.kind === "head");
  const folded = /* @__PURE__ */ new Set();
  const pills = [];
  for (const name of locals) {
    const twin = remotes.find((r) => r.slice(r.indexOf("/") + 1) === name);
    if (twin) folded.add(twin);
    const holder = worktrees.find((w) => w.branch === name && !w.current);
    pills.push({
      kind: "branch",
      name,
      current: headHere && name === currentBranch,
      synced: !!twin,
      worktree: holder ? holder.path : null
    });
  }
  pills.sort((a, b) => Number(b.kind === "branch" && b.current) - Number(a.kind === "branch" && a.current));
  if (headHere && !pills.some((p) => p.kind === "branch" && p.current)) pills.unshift({ kind: "head" });
  for (const w of worktrees) {
    if (!w.current && w.detached && w.head === commit.hash) {
      pills.push({ kind: "worktree", name: pathTail(w.path), path: w.path });
    }
  }
  for (const name of remotes) if (!folded.has(name)) pills.push({ kind: "remote", name });
  for (const r of commit.refs) if (r.kind === "tag") pills.push({ kind: "tag", name: r.name });
  return pills;
}

// src/git-graph-view.tsx
var ROW_H = 34;
var LANE_W = 12;
var MAX_LANES = 8;
var NODE_R = 3.5;
var PALETTE = ["#3b82f6", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6", "#06b6d4", "#f97316", "#84cc16"];
var PILLS_INLINE = 2;
var laneX = (lane) => Math.min(lane, MAX_LANES - 1) * LANE_W + LANE_W / 2;
var colorOf = (i) => PALETTE[i % PALETTE.length];
function edgePath(e, row) {
  const top = row * ROW_H;
  const [y1, y2] = e.half === "top" ? [top, top + ROW_H / 2] : [top + ROW_H / 2, top + ROW_H];
  const x1 = laneX(e.from);
  const x2 = laneX(e.to);
  if (x1 === x2) return `M${x1} ${y1}V${y2}`;
  const ym = (y1 + y2) / 2;
  return `M${x1} ${y1}C${x1} ${ym} ${x2} ${ym} ${x2} ${y2}`;
}
function pillTitle(p) {
  if (p.kind === "head") return "HEAD";
  if (p.kind === "worktree") return t("graph.detachedWorktree", { path: p.path });
  if (p.kind === "branch") {
    const notes = [p.name];
    if (p.synced) notes.push(t("graph.synced"));
    if (p.worktree) notes.push(t("graph.held", { path: p.worktree }));
    return notes.join(" · ");
  }
  return p.name;
}
function Pill({ pill }) {
  const base = "inline-flex min-w-0 max-w-[9rem] shrink-0 items-center gap-0.5 rounded-full px-1.5 text-[10px] leading-4";
  if (pill.kind === "head") {
    return /* @__PURE__ */ createElement2("span", { className: cn2(base, "bg-warning/10 font-semibold text-warning"), title: pillTitle(pill) }, t("detached"));
  }
  if (pill.kind === "worktree") {
    return /* @__PURE__ */ createElement2("span", { className: cn2(base, "bg-sky-500/15 text-sky-500"), title: pillTitle(pill) }, /* @__PURE__ */ createElement2(FolderGit2, { className: "size-2.5 shrink-0" }), /* @__PURE__ */ createElement2("span", { className: "truncate" }, pill.name));
  }
  if (pill.kind === "remote" || pill.kind === "tag") {
    const Icon = pill.kind === "tag" ? Tag : Cloud;
    return /* @__PURE__ */ createElement2("span", { className: cn2(base, "bg-muted text-muted-foreground"), title: pillTitle(pill) }, /* @__PURE__ */ createElement2(Icon, { className: "size-2.5 shrink-0" }), /* @__PURE__ */ createElement2("span", { className: "truncate" }, pill.name));
  }
  return /* @__PURE__ */ createElement2(
    "span",
    {
      className: cn2(
        base,
        pill.current ? "bg-primary/15 font-semibold text-primary" : pill.worktree ? "bg-sky-500/15 text-sky-500" : "bg-muted text-foreground"
      ),
      title: pillTitle(pill)
    },
    pill.worktree && /* @__PURE__ */ createElement2(FolderGit2, { className: "size-2.5 shrink-0" }),
    /* @__PURE__ */ createElement2("span", { className: "truncate" }, pill.name),
    pill.synced && /* @__PURE__ */ createElement2(Cloud, { className: "size-2.5 shrink-0 opacity-60" })
  );
}
function Pills({ pills }) {
  if (pills.length === 0) return null;
  const shown = pills.slice(0, PILLS_INLINE);
  const rest = pills.slice(PILLS_INLINE);
  return /* @__PURE__ */ createElement2(Fragment, null, shown.map((p, i) => /* @__PURE__ */ createElement2(Pill, { key: i, pill: p })), rest.length > 0 && /* @__PURE__ */ createElement2("span", { className: "shrink-0 text-[10px] tabular-nums text-muted-foreground", title: rest.map(pillTitle).join("\n") }, t("graph.more", { count: rest.length })));
}
function CommitDetails({
  commit,
  pills,
  known,
  onPick,
  onClose
}) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(commit.hash);
      toast2.success(t("graph.copied"));
    } catch (e) {
      toast2.error(String(e));
    }
  }
  return /* @__PURE__ */ createElement2("div", { className: "m-2 shrink-0 rounded-md bg-muted/50 p-2.5 text-[11px]" }, /* @__PURE__ */ createElement2("div", { className: "flex items-start gap-1.5" }, /* @__PURE__ */ createElement2("p", { className: "min-w-0 flex-1 break-words font-medium text-foreground" }, commit.subject), /* @__PURE__ */ createElement2(
    "button",
    {
      type: "button",
      onClick: onClose,
      title: t("graph.close"),
      "aria-label": t("graph.close"),
      className: "shrink-0 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
    },
    /* @__PURE__ */ createElement2(X, { className: "size-3" })
  )), pills.length > 0 && /* @__PURE__ */ createElement2("div", { className: "mt-1.5 flex flex-wrap gap-1" }, pills.map((p, i) => /* @__PURE__ */ createElement2(Pill, { key: i, pill: p }))), /* @__PURE__ */ createElement2("div", { className: "mt-1.5 flex items-center gap-1 text-muted-foreground" }, /* @__PURE__ */ createElement2("span", { className: "min-w-0 truncate tabular-nums", title: commit.hash }, commit.hash), /* @__PURE__ */ createElement2(
    "button",
    {
      type: "button",
      onClick: () => void copy(),
      title: t("graph.copyHash"),
      "aria-label": t("graph.copyHash"),
      className: "shrink-0 rounded p-0.5 hover:bg-muted hover:text-foreground"
    },
    /* @__PURE__ */ createElement2(Copy, { className: "size-3" })
  )), /* @__PURE__ */ createElement2("div", { className: "mt-0.5 text-muted-foreground", suppressHydrationWarning: true }, commit.author, " · ", formatDateTime(commit.ts)), commit.parents.length > 0 && /* @__PURE__ */ createElement2("div", { className: "mt-0.5 flex flex-wrap items-center gap-1 text-muted-foreground" }, /* @__PURE__ */ createElement2("span", null, t("graph.parents")), commit.parents.map((p) => known.has(p) ? /* @__PURE__ */ createElement2(
    "button",
    {
      key: p,
      type: "button",
      onClick: () => onPick(p),
      className: "rounded px-1 tabular-nums text-primary hover:bg-muted"
    },
    p.slice(0, 7)
  ) : /* @__PURE__ */ createElement2("span", { key: p, className: "px-1 tabular-nums" }, p.slice(0, 7)))));
}
function GitGraphView({ repoId }) {
  const log = useGit("log", repoId);
  const worktrees = useGit("worktrees", repoId).data?.worktrees;
  const [selected, setSelected] = useState2(null);
  const commits = log.data?.commits;
  const layout = useMemo(() => layoutGraph(commits ?? []), [commits]);
  const wts = useMemo(() => worktrees ?? [], [worktrees]);
  const currentBranch = log.data?.currentBranch ?? null;
  const pills = useMemo(
    () => layout.rows.map((r) => pillsFor(r.commit, wts, currentBranch)),
    [layout, wts, currentBranch]
  );
  const known = useMemo(() => new Set(layout.rows.map((r) => r.commit.hash)), [layout]);
  const now = Date.now();
  const error = log.error ?? (log.data && !log.data.ok ? apiErrorMessageOrNull(log.data) : null);
  if (error) {
    return /* @__PURE__ */ createElement2("div", { className: "m-2 rounded-md bg-destructive/10 px-2 py-1.5 text-[11px] text-destructive" }, error);
  }
  if (!log.data) {
    return /* @__PURE__ */ createElement2("div", { className: "px-3 py-2 text-[11px] text-muted-foreground" }, t("graph.loading"));
  }
  if (layout.rows.length === 0) {
    return /* @__PURE__ */ createElement2("div", { className: "px-3 py-2 text-[11px] text-muted-foreground" }, t("graph.empty"));
  }
  const width = Math.min(layout.lanes, MAX_LANES) * LANE_W;
  const selectedIndex = selected ? layout.rows.findIndex((r) => r.commit.hash === selected) : -1;
  const selectedRow = selectedIndex >= 0 ? layout.rows[selectedIndex] : null;
  function pick(hash) {
    setSelected(hash);
    document.getElementById(`git-commit-${repoId}-${hash}`)?.scrollIntoView({ block: "nearest" });
  }
  return /* @__PURE__ */ createElement2("div", { className: "flex min-h-0 flex-1 flex-col" }, /* @__PURE__ */ createElement2("div", { className: "min-h-0 flex-1 overflow-y-auto" }, /* @__PURE__ */ createElement2("div", { className: "relative px-2 py-1", role: "group", "aria-label": t("graph.label") }, /* @__PURE__ */ createElement2(
    "svg",
    {
      className: "pointer-events-none absolute left-2 top-1",
      width,
      height: layout.rows.length * ROW_H,
      "aria-hidden": true
    },
    layout.rows.map((row, i) => row.edges.map((e, k) => /* @__PURE__ */ createElement2(
      "path",
      {
        key: `${i}:${k}`,
        d: edgePath(e, i),
        fill: "none",
        stroke: colorOf(e.color),
        strokeWidth: 1.5,
        strokeLinecap: "round"
      }
    ))),
    layout.rows.map((row, i) => {
      const head = row.commit.refs.some((r) => r.kind === "head");
      const cx = laneX(row.lane);
      const cy = i * ROW_H + ROW_H / 2;
      return /* @__PURE__ */ createElement2("g", { key: row.commit.hash }, head && /* @__PURE__ */ createElement2("circle", { cx, cy, r: NODE_R + 2.5, fill: "none", stroke: colorOf(row.color), strokeWidth: 1.5 }), /* @__PURE__ */ createElement2(
        "circle",
        {
          cx,
          cy,
          r: NODE_R,
          fill: row.commit.parents.length > 1 ? "hsl(var(--card))" : colorOf(row.color),
          stroke: colorOf(row.color),
          strokeWidth: 1.5
        }
      ));
    })
  ), layout.rows.map((row, i) => {
    const c = row.commit;
    const active = c.hash === selected;
    return /* @__PURE__ */ createElement2(
      "button",
      {
        key: c.hash,
        id: `git-commit-${repoId}-${c.hash}`,
        type: "button",
        "aria-pressed": active,
        onClick: () => setSelected(active ? null : c.hash),
        className: cn2(
          "flex w-full flex-col justify-center rounded-md pr-1.5 text-left outline-none transition-colors",
          "focus-visible:ring-2 focus-visible:ring-ring",
          active ? "bg-primary/10" : "hover:bg-muted/50"
        ),
        style: { height: ROW_H, paddingLeft: width + 8 }
      },
      /* @__PURE__ */ createElement2("span", { className: "flex min-w-0 items-center gap-1" }, /* @__PURE__ */ createElement2(Pills, { pills: pills[i] ?? [] }), /* @__PURE__ */ createElement2("span", { className: "min-w-0 flex-1 truncate text-[11.5px] text-foreground", title: c.subject }, c.subject)),
      /* @__PURE__ */ createElement2("span", { className: "truncate text-[10px] tabular-nums text-muted-foreground", suppressHydrationWarning: true }, c.short, " · ", c.author, " · ", ageLabel(c.ts, now))
    );
  })), log.data.truncated && /* @__PURE__ */ createElement2("p", { className: "px-3 pb-2 text-[10.5px] tabular-nums text-muted-foreground/70" }, t("graph.truncated", { count: layout.rows.length }))), selectedRow && /* @__PURE__ */ createElement2(
    CommitDetails,
    {
      commit: selectedRow.commit,
      pills: pills[selectedIndex] ?? [],
      known,
      onPick: pick,
      onClose: () => setSelected(null)
    }
  ));
}

// src/git-publish-view.ts
function publishView(g, selected) {
  const published = g.state !== "no-remote" && g.state !== "not-a-repo";
  const other = selected && selected !== g.branch ? g.branches.find((b) => b.name === selected) ?? null : null;
  if (other) {
    return {
      published,
      detached: false,
      ahead: other.ahead,
      behind: other.behind,
      branchPublished: other.published,
      upstream: other.upstream,
      compareRef: other.compare_ref
    };
  }
  return {
    published,
    detached: published && !g.branch,
    ahead: g.ahead,
    behind: g.behind,
    branchPublished: g.branch_published,
    upstream: g.upstream,
    compareRef: g.compare_ref
  };
}
function publishTone(v) {
  if (!v.published) return "red";
  if (v.detached || v.ahead === null || v.ahead > 0 || !v.branchPublished) return "amber";
  return "green";
}
var TONE_DOT = { red: "bg-red-400", amber: "bg-warning", green: "bg-emerald-400" };
function defaultPushRemote(g, branch) {
  const remotes = g.remotes ?? [];
  if (remotes.length === 0) return g.remote_name;
  const upstream = g.branches.find((b) => b.name === branch)?.upstream ?? null;
  if (upstream) {
    const owner = remotes.filter((r) => upstream.startsWith(`${r.name}/`)).sort((x, y) => y.name.length - x.name.length)[0];
    if (owner) return owner.name;
  }
  return remotes.some((r) => r.name === "origin") ? "origin" : remotes[0].name;
}
function remotePending(g, remote, branch) {
  const target = (g.remotes ?? []).find((r) => r.name === remote);
  const row = target?.branches.find((b) => b.name === branch);
  return target && row ? { target, published: row.published, ahead: row.ahead } : null;
}
function pushConfirmation(p) {
  const vars = { branch: p.branch, remote: p.remote, url: p.url };
  const title = !p.published ? t("publish.confirmPublishTitle", vars) : p.ahead === null ? t("publish.confirmPushTitle", vars) : t("publish.confirmPushCountTitle", { ...vars, count: p.ahead });
  const body = p.upstream ? !p.published ? t("publish.confirmUpstreamAbsent", vars) : p.ahead === null ? t("publish.confirmUpstreamUnknown", vars) : t("publish.confirmUpstream", vars) : !p.published ? t("publish.confirmPushAbsent", vars) : p.ahead === null ? t("publish.confirmPushUnknown", vars) : t("publish.confirmPushCount", { ...vars, count: p.ahead });
  const where = p.repo ? `${t("publish.confirmRepo", { repo: p.repo })} ` : "";
  return {
    title,
    description: where + (p.upstream ? body : `${t("publish.confirmNotUpstream", vars)} ${body}`),
    confirmLabel: p.upstream ? t(p.published ? "publish.push" : "publish.publishBranch") : t("publish.pushTo", { remote: p.remote }),
    destructive: !p.upstream
  };
}

// src/git-remote-panel.tsx
import { Fragment as Fragment3, createElement as createElement4, useCallback as useCallback2, useEffect as useEffect2, useState as useState4 } from "react";
import { gitRepoId as gitRepoId2, invalidateGit as invalidateGit2, responseErrorText as responseErrorText2, setGitRemote as setGitRemote2, useAccess as useAccess3 } from "@timon/system";
import { Button as Button2, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, cn as cn4, confirmAction } from "@timon/ui";

// src/git-remotes-dialog.tsx
import { Fragment as Fragment2, createElement as createElement3, useCallback, useEffect, useState as useState3 } from "react";
import { gitRepoId, invalidateGit, responseErrorText, setGitRemote, useAccess as useAccess2 } from "@timon/system";
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Input, cn as cn3 } from "@timon/ui";

// src/git-remotes-form.ts
function validRemoteName(name) {
  return /^[A-Za-z0-9_][A-Za-z0-9._-]{0,63}$/.test(name) && !name.includes("..") && !name.endsWith(".") && !name.endsWith(".lock");
}
function urlCarriesCredentials(url) {
  const m = /^\s*https?:\/\/([^/?#]*)@/i.exec(url);
  if (m) return true;
  return /^\s*[A-Za-z][A-Za-z0-9+.-]*:\/\/[^/@?#]*:[^/@?#]*@/.test(url);
}
function remoteFormIssue(name, url) {
  if (name.trim() && !validRemoteName(name.trim())) return "name";
  if (urlCarriesCredentials(url)) return "credentials";
  const u = url.trim();
  if (u.startsWith("-") || /^[A-Za-z][A-Za-z0-9+.-]*::/.test(u)) return "url";
  return null;
}

// src/git-remotes-dialog.tsx
var JSON_HEADERS = { "content-type": "application/json" };
function GitRemotesDialog({ open, onOpenChange, slug, repo = null, publication }) {
  const [remotes, setRemotes] = useState3(null);
  const [loadError, setLoadError] = useState3(null);
  const [editing, setEditing] = useState3(null);
  const [name, setName] = useState3("");
  const [url, setUrl] = useState3("");
  const [busy, setBusy] = useState3(null);
  const [error, setError] = useState3(null);
  const [notice, setNotice] = useState3(null);
  const [confirming, setConfirming] = useState3(null);
  const manage = useAccess2("projects:manage");
  const base = `/api/ui/git-remote/${encodeURIComponent(slug)}/remotes`;
  const q = repo ? `?repo=${encodeURIComponent(repo)}` : "";
  useEffect(() => {
    if (!open) return;
    let alive = true;
    setRemotes(null);
    setLoadError(null);
    setEditing(null);
    setUrl("");
    setError(null);
    setNotice(null);
    setConfirming(null);
    void (async () => {
      try {
        const r = await fetch(`${base}${q}`, { cache: "no-store" });
        const j = await r.json();
        if (!alive) return;
        if (r.ok && j.remotes) {
          setRemotes(j.remotes);
          setName(j.remotes.length ? "" : "origin");
        } else {
          setLoadError(responseErrorText(j, `HTTP ${r.status}`));
        }
      } catch (e) {
        if (alive) setLoadError(String(e));
      }
    })();
    return () => {
      alive = false;
    };
  }, [open, base, q]);
  const apply = useCallback((change) => {
    setRemotes(change.remotes);
    setGitRemote(gitRepoId(slug, repo), change.git);
    invalidateGit();
  }, [slug, repo]);
  const backToAdd = useCallback(() => {
    setEditing(null);
    setName("");
    setUrl("");
    setError(null);
  }, []);
  const startEdit = (r) => {
    setEditing(r.name);
    setUrl(r.url ?? "");
    setError(null);
    setNotice(null);
    setConfirming(null);
  };
  const save = async () => {
    const target = editing ?? name.trim();
    setBusy("save");
    setError(null);
    setNotice(null);
    try {
      const r = editing ? await fetch(`${base}/${encodeURIComponent(editing)}${q}`, {
        method: "PATCH",
        headers: JSON_HEADERS,
        body: JSON.stringify({ url: url.trim() })
      }) : await fetch(`${base}${q}`, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({ name: target, url: url.trim() })
      });
      const j = await r.json();
      if (!r.ok || !j.git || !j.remotes) {
        setError(responseErrorText(j, `HTTP ${r.status}`));
        return;
      }
      apply({ git: j.git, remotes: j.remotes, check: j.check ?? null });
      if (j.check && !j.check.ok) {
        setEditing(target);
        setNotice({ tone: "warn", text: t("remotes.unreached", { name: target }), detail: j.check.error });
      } else {
        backToAdd();
        setNotice({ tone: "ok", text: t(j.check ? "remotes.reached" : "remotes.saved", { name: target }) });
      }
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(null);
    }
  };
  const remove = async (target) => {
    setBusy(`remove:${target}`);
    setError(null);
    setNotice(null);
    try {
      const r = await fetch(`${base}/${encodeURIComponent(target)}${q}`, { method: "DELETE" });
      const j = await r.json();
      if (!r.ok || !j.git || !j.remotes) {
        setError(responseErrorText(j, `HTTP ${r.status}`));
        return;
      }
      apply({ git: j.git, remotes: j.remotes, check: null });
      if (editing === target) backToAdd();
      setNotice({ tone: "ok", text: t("remotes.removed", { name: target }) });
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(null);
      setConfirming(null);
    }
  };
  const issue = remoteFormIssue(editing ? "" : name, url);
  const canSave = manage.allowed && busy === null && remotes !== null && !issue && url.trim() !== "" && (editing !== null || validRemoteName(name.trim()));
  return /* @__PURE__ */ createElement3(Dialog, { open, onOpenChange: (o) => busy === null && onOpenChange(o) }, /* @__PURE__ */ createElement3(DialogContent, { style: { maxWidth: 480 } }, /* @__PURE__ */ createElement3(DialogScope, null, /* @__PURE__ */ createElement3(DialogHeader, null, /* @__PURE__ */ createElement3(DialogTitle, { className: "text-[15px]" }, t("remotes.title")), /* @__PURE__ */ createElement3(DialogDescription, { className: "text-[12px]" }, t("remotes.intro"))), /* @__PURE__ */ createElement3("div", { className: "space-y-3" }, /* @__PURE__ */ createElement3("div", { className: "space-y-1" }, remotes === null && !loadError && /* @__PURE__ */ createElement3("p", { className: "text-[12px] text-muted-foreground" }, t("remotes.loading")), loadError && /* @__PURE__ */ createElement3("p", { className: "break-words text-[11.5px] text-red-400" }, loadError), remotes?.length === 0 && /* @__PURE__ */ createElement3("p", { className: "text-[12px] text-muted-foreground" }, t("remotes.empty")), remotes?.map((r) => /* @__PURE__ */ createElement3(
    "div",
    {
      key: r.name,
      className: cn3(
        "flex items-center gap-2 rounded-md px-2 py-1.5 text-[12px]",
        editing === r.name ? "bg-muted/70" : "bg-muted/30"
      )
    },
    /* @__PURE__ */ createElement3("div", { className: "min-w-0 flex-1" }, /* @__PURE__ */ createElement3("div", { className: "flex items-center gap-1.5" }, /* @__PURE__ */ createElement3("span", { className: "truncate font-medium" }, r.name), r.name === publication && /* @__PURE__ */ createElement3("span", { className: "shrink-0 rounded-full bg-primary/15 px-1.5 text-[10px] text-primary" }, t("remotes.publication"))), /* @__PURE__ */ createElement3("div", { className: "truncate text-[11px] text-muted-foreground", title: r.url ?? void 0 }, r.url ?? "—"), r.push_url && /* @__PURE__ */ createElement3("div", { className: "truncate text-[11px] text-muted-foreground/80", title: r.push_url }, t("remotes.pushUrl", { url: r.push_url }))),
    confirming === r.name ? /* @__PURE__ */ createElement3(Fragment2, null, /* @__PURE__ */ createElement3(
      Button,
      {
        variant: "destructive",
        size: "sm",
        className: "h-6 px-2 text-[11px]",
        disabled: busy !== null,
        onClick: () => void remove(r.name)
      },
      busy === `remove:${r.name}` ? t("remotes.removing") : t("remotes.confirmRemove")
    ), /* @__PURE__ */ createElement3(
      Button,
      {
        variant: "ghost",
        size: "sm",
        className: "h-6 px-2 text-[11px]",
        disabled: busy !== null,
        onClick: () => setConfirming(null)
      },
      t("cancel")
    )) : /* @__PURE__ */ createElement3(Fragment2, null, /* @__PURE__ */ createElement3(
      Button,
      {
        variant: "ghost",
        size: "icon",
        className: "size-6 shrink-0",
        disabled: busy !== null || !manage.allowed,
        title: manage.denied ?? t("remotes.edit"),
        "aria-label": t("remotes.edit"),
        onClick: () => startEdit(r)
      },
      /* @__PURE__ */ createElement3(Pencil, { className: "size-3" })
    ), /* @__PURE__ */ createElement3(
      Button,
      {
        variant: "ghost",
        size: "icon",
        className: "size-6 shrink-0 text-muted-foreground hover:text-red-400",
        disabled: busy !== null || !manage.allowed,
        title: manage.denied ?? t("remotes.remove"),
        "aria-label": t("remotes.remove"),
        onClick: () => {
          setNotice(null);
          setConfirming(r.name);
        }
      },
      /* @__PURE__ */ createElement3(Trash2, { className: "size-3" })
    ))
  ))), /* @__PURE__ */ createElement3("div", { className: "space-y-2 rounded-md bg-muted/20 p-2.5" }, /* @__PURE__ */ createElement3("div", { className: "text-[11px] uppercase tracking-[0.12em] text-muted-foreground" }, editing ? t("remotes.editTitle", { name: editing }) : t("remotes.addTitle")), !editing && /* @__PURE__ */ createElement3("div", { className: "space-y-1" }, /* @__PURE__ */ createElement3("label", { className: "text-[11px] text-muted-foreground", htmlFor: "git-remote-name" }, t("remotes.name")), /* @__PURE__ */ createElement3(
    Input,
    {
      id: "git-remote-name",
      value: name,
      onChange: (e) => setName(e.target.value),
      disabled: !manage.allowed,
      className: "h-8 text-[12px]",
      autoComplete: "off",
      spellCheck: false
    }
  )), /* @__PURE__ */ createElement3("div", { className: "space-y-1" }, /* @__PURE__ */ createElement3("label", { className: "text-[11px] text-muted-foreground", htmlFor: "git-remote-url" }, t("remotes.url")), /* @__PURE__ */ createElement3(
    Input,
    {
      id: "git-remote-url",
      value: url,
      onChange: (e) => setUrl(e.target.value),
      disabled: !manage.allowed,
      onKeyDown: (e) => {
        if (e.key === "Enter" && canSave) void save();
      },
      placeholder: t("remotes.urlPlaceholder"),
      className: "h-8 text-[12px]",
      autoComplete: "off",
      spellCheck: false,
      autoFocus: true
    }
  )), /* @__PURE__ */ createElement3("p", { className: cn3("text-[11px]", issue && !manage.denied ? "text-warning" : "text-muted-foreground/70") }, manage.denied ?? (issue ? t(`remotes.issue.${issue}`) : t("remotes.urlHint")))), notice && /* @__PURE__ */ createElement3(
    "div",
    {
      className: cn3(
        "rounded-md p-2 text-[11.5px]",
        notice.tone === "warn" ? "bg-warning/10 text-warning" : "bg-emerald-500/10 text-emerald-400"
      ),
      role: "status"
    },
    /* @__PURE__ */ createElement3("p", null, notice.text),
    notice.detail && /* @__PURE__ */ createElement3("p", { className: "mt-1 whitespace-pre-wrap break-words text-foreground/80" }, notice.detail)
  ), error && /* @__PURE__ */ createElement3("p", { className: "whitespace-pre-wrap break-words text-[11.5px] text-red-400" }, error)), /* @__PURE__ */ createElement3(DialogFooter, null, /* @__PURE__ */ createElement3(
    Button,
    {
      variant: "ghost",
      size: "sm",
      className: "h-7 text-[11px]",
      disabled: busy !== null,
      onClick: () => editing ? backToAdd() : onOpenChange(false)
    },
    editing ? t("remotes.cancelEdit") : t("remotes.close")
  ), /* @__PURE__ */ createElement3(
    Button,
    {
      size: "sm",
      className: "h-7 text-[11px]",
      disabled: !canSave,
      title: manage.denied ?? void 0,
      onClick: () => void save()
    },
    busy === "save" ? t("remotes.saving") : editing ? t("remotes.save") : t("remotes.add")
  )))));
}

// src/git-remote-panel.tsx
function shortRepo(url) {
  const m = /([^/:]+\/[^/]+?)(?:\.git)?$/.exec(url);
  return m ? m[1] : url;
}
function remoteLabel(g) {
  const repo = g.remote ? shortRepo(g.remote) : "";
  const named = g.remote_name && (g.remote_count > 1 || g.remote_name !== "origin");
  return named ? `${g.remote_name} · ${repo}` : repo;
}
function pendingLabel(p) {
  if (!p || p.published && p.ahead === null) return t("publish.unknown");
  if (!p.published) return t("publish.remoteAbsent");
  return p.ahead === 0 ? t("publish.upToDate") : t("publish.remotePending", { count: p.ahead ?? 0 });
}
function GitPublish({ g, repo = null, repoName = null }) {
  const [busy, setBusy] = useState4(null);
  const [err, setErr] = useState4(null);
  const manage = useAccess3("projects:manage");
  const [createOpen, setCreateOpen] = useState4(false);
  const [remotesOpen, setRemotesOpen] = useState4(false);
  const [selectedBranch, setSelectedBranch] = useState4(null);
  const [selectedRemote, setSelectedRemote] = useState4(null);
  useEffect2(() => {
    setSelectedBranch((prev) => prev && g.branches.some((b) => b.name === prev) ? prev : g.branch);
  }, [g]);
  const act = useCallback2(
    async (action, body = {}) => {
      setBusy(action);
      setErr(null);
      let ok = false;
      try {
        const q = repo ? `?repo=${encodeURIComponent(repo)}` : "";
        const r = await fetch(`/api/ui/git-remote/${encodeURIComponent(g.slug)}/${action}${q}`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body)
        });
        const j = await r.json();
        if (r.ok && j.git) {
          setGitRemote2(gitRepoId2(g.slug, repo), j.git);
          ok = true;
        } else if (!r.ok || j.error) setErr(responseErrorText2(j, t("httpStatus", { status: r.status })));
      } catch (e) {
        setErr(String(e));
      } finally {
        setBusy(null);
        invalidateGit2();
      }
      return ok;
    },
    [g.slug, repo]
  );
  const submitCreate = useCallback2(
    async (opts) => {
      const ok = await act("create-remote", opts);
      if (ok) setCreateOpen(false);
    },
    [act]
  );
  const view = publishView(g, selectedBranch);
  const { published, detached, ahead, behind, branchPublished, compareRef } = view;
  const target = selectedBranch ?? g.branch;
  const onOther = !!selectedBranch && selectedBranch !== g.branch;
  const warn = publishTone(view) !== "green";
  const countText = !branchPublished && !detached ? ahead ? t("publish.notPublishedCount", { count: ahead }) : t("publish.notPublished") : ahead === null ? t("publish.unknown") : ahead === 0 ? t("publish.upToDate") : t("publish.commits", { count: ahead });
  const countTitle = ahead === null ? t("publish.unknownTitle") : !compareRef ? t("publish.nothingPublished") : branchPublished ? t("publish.comparedTo", { ref: compareRef }) : t("publish.neverPushedVs", { ref: compareRef });
  const [beforeCmd, afterCmd] = t("publish.notVersioned").split("{cmd}");
  const remotes = g.remotes ?? [];
  const defaultRemote = defaultPushRemote(g, target);
  const pushRemote = selectedRemote && remotes.some((r) => r.name === selectedRemote) ? selectedRemote : defaultRemote;
  const elsewhere = !!pushRemote && pushRemote !== defaultRemote;
  const there = elsewhere ? remotePending(g, pushRemote, target) : null;
  const canPush = manage.allowed && !!target && busy === null && (elsewhere ? !(there?.published && there.ahead === 0) : ahead === null || ahead > 0 || !branchPublished);
  const push = async () => {
    if (!target) return;
    const name = pushRemote ?? g.remote_name ?? t("publish.remote");
    const url = remotes.find((r) => r.name === name)?.url ?? (elsewhere ? null : g.remote);
    const yes = await confirmAction(pushConfirmation({
      repo: repoName,
      branch: target,
      remote: name,
      url: url ? shortRepo(url) : name,
      upstream: !elsewhere,
      published: elsewhere ? there?.published ?? true : branchPublished,
      ahead: elsewhere ? there?.ahead ?? null : ahead
    }));
    if (!yes) return;
    await act("push", elsewhere ? { branch: target, remote: pushRemote } : { branch: target });
  };
  return /* @__PURE__ */ createElement4("div", { className: "p-3" }, /* @__PURE__ */ createElement4("div", { className: "grid grid-cols-[72px_minmax(0,1fr)] gap-y-1.5 text-[12px]" }, /* @__PURE__ */ createElement4("span", { className: "text-muted-foreground" }, t("publish.remote")), g.remote ? g.remote_web ? /* @__PURE__ */ createElement4(
    "a",
    {
      href: g.remote_web,
      target: "_blank",
      rel: "noreferrer",
      className: "truncate text-primary hover:underline",
      title: g.remote
    },
    remoteLabel(g)
  ) : /* @__PURE__ */ createElement4("span", { className: "truncate", title: g.remote }, remoteLabel(g)) : /* @__PURE__ */ createElement4("span", { className: "text-red-400" }, g.state === "not-a-repo" ? t("publish.notRepo") : t("publish.none")), (g.branch || detached) && /* @__PURE__ */ createElement4(Fragment3, null, /* @__PURE__ */ createElement4("span", { className: "text-muted-foreground" }, t("publish.branch")), g.branches.length > 1 || detached && g.branches.length > 0 ? /* @__PURE__ */ createElement4(
    Select,
    {
      value: selectedBranch ?? "",
      onValueChange: setSelectedBranch,
      disabled: busy !== null
    },
    /* @__PURE__ */ createElement4(SelectTrigger, { title: selectedBranch ?? void 0, className: "h-6 min-w-0 gap-1 border-none bg-transparent px-0 text-[12px] shadow-none focus:ring-0 [&>span]:!block [&>span]:min-w-0 [&>span]:truncate [&>svg]:size-3" }, /* @__PURE__ */ createElement4(GitBranch, { className: "size-3 shrink-0 text-muted-foreground/70" }), /* @__PURE__ */ createElement4(SelectValue, { placeholder: t("detached") })),
    /* @__PURE__ */ createElement4(SelectContent, null, g.branches.map((b) => /* @__PURE__ */ createElement4(SelectItem, { key: b.name, value: b.name, className: "text-[12px]" }, b.name, !b.upstream && /* @__PURE__ */ createElement4("span", { className: "ml-1 text-[10px] text-warning" }, t("publish.noUpstream")))))
  ) : /* @__PURE__ */ createElement4("span", { className: "flex min-w-0 items-center gap-1" }, /* @__PURE__ */ createElement4(GitBranch, { className: "size-3 shrink-0 text-muted-foreground/70" }), /* @__PURE__ */ createElement4("span", { className: cn4("truncate", detached && "text-warning") }, g.branch ?? t("detached")), published && !g.upstream && g.branch && /* @__PURE__ */ createElement4("span", { className: "shrink-0 text-[10px] text-warning" }, "· ", t("publish.noUpstream")))), published && /* @__PURE__ */ createElement4(Fragment3, null, /* @__PURE__ */ createElement4("span", { className: "text-muted-foreground" }, detached ? t("publish.ahead") : t("publish.toPush")), /* @__PURE__ */ createElement4("span", { className: cn4("tabular-nums", warn && "text-warning"), title: countTitle }, countText)), !!behind && /* @__PURE__ */ createElement4(Fragment3, null, /* @__PURE__ */ createElement4("span", { className: "text-muted-foreground" }, t("publish.behind")), /* @__PURE__ */ createElement4("span", { className: "tabular-nums" }, t("publish.commits", { count: behind }))), !!g.dirty && /* @__PURE__ */ createElement4(Fragment3, null, /* @__PURE__ */ createElement4("span", { className: "text-muted-foreground" }, t("publish.dirty")), /* @__PURE__ */ createElement4("span", { className: "tabular-nums text-muted-foreground/80" }, t("publish.files", { count: g.dirty }))), g.last_commit_at !== null && /* @__PURE__ */ createElement4(Fragment3, null, /* @__PURE__ */ createElement4("span", { className: "text-muted-foreground" }, t("publish.last")), /* @__PURE__ */ createElement4("span", { className: "tabular-nums", suppressHydrationWarning: true }, agoLabel(g.last_commit_at, Date.now())))), g.state === "not-a-repo" && /* @__PURE__ */ createElement4("p", { className: "mt-2 text-[11.5px] text-muted-foreground/70" }, beforeCmd, /* @__PURE__ */ createElement4("code", { className: "font-mono" }, "git init"), afterCmd), g.state === "no-remote" && /* @__PURE__ */ createElement4("p", { className: "mt-2 text-[11.5px] text-muted-foreground/70" }, g.has_commits ? t("publish.noRemote") : t("publish.noRemoteNoCommit")), published && detached && !onOther && /* @__PURE__ */ createElement4("p", { className: "mt-2 text-[11.5px] text-muted-foreground/70" }, t("publish.detachedHint")), published && !detached && !view.upstream && /* @__PURE__ */ createElement4("p", { className: "mt-2 text-[11.5px] text-muted-foreground/70" }, t("publish.neverPushed")), manage.denied && (g.state === "no-remote" || published) && /* @__PURE__ */ createElement4("p", { className: "mt-2 text-[11.5px] text-muted-foreground/70" }, manage.denied), err && /* @__PURE__ */ createElement4("p", { className: "mt-2 break-words text-[11.5px] text-red-400" }, err), /* @__PURE__ */ createElement4("div", { className: "mt-3 flex flex-wrap items-center gap-1.5" }, g.state === "no-remote" && /* @__PURE__ */ createElement4(Fragment3, null, /* @__PURE__ */ createElement4(
    Button2,
    {
      variant: "outline",
      size: "sm",
      className: "h-7 gap-1 px-2 text-[11px]",
      disabled: busy !== null || !manage.allowed || !g.has_commits || !g.gh_available,
      title: manage.denied ? manage.denied : !g.gh_available ? t("publish.ghMissing") : !g.has_commits ? t("publish.noCommit") : `gh repo create ${g.default_repo_name ?? ""} + push`,
      onClick: () => {
        setErr(null);
        setCreateOpen(true);
      }
    },
    /* @__PURE__ */ createElement4(CloudUpload, { className: "size-3" }),
    t("publish.createRemote")
  ), /* @__PURE__ */ createElement4(
    Button2,
    {
      variant: "outline",
      size: "sm",
      className: "h-7 gap-1 px-2 text-[11px]",
      disabled: busy !== null || !manage.allowed,
      title: manage.denied ?? t("publish.addRemoteTitle"),
      onClick: () => setRemotesOpen(true)
    },
    /* @__PURE__ */ createElement4(Link2, { className: "size-3" }),
    t("publish.addRemote")
  )), published ? /* @__PURE__ */ createElement4(Fragment3, null, remotes.length > 1 && /* @__PURE__ */ createElement4(
    Select,
    {
      value: pushRemote ?? "",
      onValueChange: (v) => setSelectedRemote(v === defaultRemote ? null : v),
      disabled: busy !== null || !target
    },
    /* @__PURE__ */ createElement4(
      SelectTrigger,
      {
        className: "h-7 w-auto max-w-[160px] gap-1 px-2 text-[11px] [&>svg]:size-3",
        "aria-label": t("publish.destination"),
        title: t("publish.destination")
      },
      /* @__PURE__ */ createElement4(SelectValue, null, pushRemote)
    ),
    /* @__PURE__ */ createElement4(SelectContent, null, remotes.map((r) => /* @__PURE__ */ createElement4(SelectItem, { key: r.name, value: r.name, className: "text-[12px]" }, /* @__PURE__ */ createElement4("span", { className: "flex min-w-0 flex-col" }, /* @__PURE__ */ createElement4("span", { className: "flex items-center gap-1" }, /* @__PURE__ */ createElement4("span", null, r.name), r.name === defaultRemote && /* @__PURE__ */ createElement4("span", { className: "text-[10px] text-muted-foreground" }, t("publish.upstreamTag")), /* @__PURE__ */ createElement4("span", { className: "text-[10px] tabular-nums text-muted-foreground" }, "· ", pendingLabel(remotePending(g, r.name, target)))), r.url && /* @__PURE__ */ createElement4("span", { className: "truncate text-[10.5px] text-muted-foreground/70" }, shortRepo(r.url))))))
  ), /* @__PURE__ */ createElement4(
    Button2,
    {
      variant: "outline",
      size: "sm",
      className: "h-7 min-w-0 max-w-full gap-1 px-2 text-[11px] tabular-nums",
      disabled: !canPush,
      title: manage.denied ?? void 0,
      onClick: () => {
        void push();
      }
    },
    /* @__PURE__ */ createElement4(Upload, { className: "size-3 shrink-0" }),
    /* @__PURE__ */ createElement4("span", { className: "truncate" }, busy === "push" ? t("publish.pushing") : elsewhere ? there?.published && there.ahead === 0 ? t("publish.upToDate") : [
      t("publish.pushTo", { remote: pushRemote ?? "" }),
      onOther ? selectedBranch : null,
      there?.ahead ? `(${there.ahead})` : null
    ].filter(Boolean).join(" ") : target && ahead === 0 && branchPublished ? t("publish.upToDate") : [
      t(branchPublished || !target ? "publish.push" : "publish.publishBranch"),
      onOther ? selectedBranch : null,
      ahead ? `(${ahead})` : null
    ].filter(Boolean).join(" "))
  ), /* @__PURE__ */ createElement4(
    Button2,
    {
      variant: "ghost",
      size: "sm",
      className: "size-7 shrink-0 p-0",
      disabled: busy !== null || !manage.allowed,
      title: manage.denied ?? t("publish.fetchTitle"),
      "aria-label": t("publish.fetch"),
      onClick: () => act("fetch")
    },
    /* @__PURE__ */ createElement4(CloudDownload, { className: cn4("size-3.5", busy === "fetch" && "animate-pulse") })
  ), /* @__PURE__ */ createElement4(
    Button2,
    {
      variant: "ghost",
      size: "sm",
      className: "size-7 shrink-0 p-0",
      disabled: busy !== null,
      title: t("publish.remotesTitle"),
      "aria-label": t("publish.remotes"),
      onClick: () => setRemotesOpen(true)
    },
    /* @__PURE__ */ createElement4(Settings2, { className: "size-3.5" })
  )) : null), /* @__PURE__ */ createElement4(
    GitRemoteCreateDialog,
    {
      open: createOpen,
      onOpenChange: setCreateOpen,
      defaultName: g.default_repo_name ?? g.slug,
      branch: g.branch,
      commits: g.ahead,
      ghAccount: g.gh_account,
      busy: busy === "create-remote",
      error: err,
      onSubmit: submitCreate
    }
  ), /* @__PURE__ */ createElement4(
    GitRemotesDialog,
    {
      open: remotesOpen,
      onOpenChange: setRemotesOpen,
      slug: g.slug,
      repo,
      publication: g.remote_name
    }
  ));
}

// src/git-panel.tsx
var pickedRepos = /* @__PURE__ */ new Map();
var pickListeners = /* @__PURE__ */ new Set();
function pickRepo(slug, repo) {
  pickedRepos.set(slug, repo);
  for (const listener of pickListeners) listener();
}
function subscribePicks(listener) {
  pickListeners.add(listener);
  return () => {
    pickListeners.delete(listener);
  };
}
function useRepoChoice(slug) {
  const repos = useGit2("repos", slug).data ?? [];
  const picked = useSyncExternalStore(subscribePicks, () => slug ? pickedRepos.get(slug) ?? "" : "", () => "");
  const repo = picked && repos.some((r) => r.path === picked) ? picked : "";
  return { repos, repo, repoId: slug ? gitRepoId3(slug, repo) : null };
}
function publishSummary(g) {
  if (g.state === "no-remote") return t("status.noRemote");
  const v = publishView(g, g.branch);
  if (v.detached || v.ahead === null) return t("status.unknown");
  if (!v.branchPublished) return t("status.unpublished");
  if (v.ahead > 0) return t("status.toPush", { count: v.ahead });
  return t("status.synced");
}
function toPush(g) {
  if (!g || g.state === "no-remote" || g.state === "no-cwd" || g.state === "not-a-repo") return null;
  const v = publishView(g, g.branch);
  return !v.detached && v.ahead !== null && v.ahead > 0 ? v.ahead : null;
}
function PendingRepoMark({ slug, repo, name }) {
  const count = toPush(useGit2("remote", gitRepoId3(slug, repo)).data);
  if (count === null) return null;
  const label = t("repos.otherToPush", { name, count });
  return /* @__PURE__ */ createElement5(
    "button",
    {
      type: "button",
      onClick: () => pickRepo(slug, repo),
      title: label,
      "aria-label": label,
      className: "flex size-5 shrink-0 items-center justify-center rounded-md hover:bg-muted"
    },
    /* @__PURE__ */ createElement5("span", { className: "size-1.5 rounded-full bg-warning", "aria-hidden": true })
  );
}
function RepoPicker({ slug, repos, repo, marks }) {
  if (repos.length < 2) return null;
  return /* @__PURE__ */ createElement5("div", { className: "flex min-w-0 items-center gap-1 px-3 pt-1.5" }, marks && repos.filter((r) => r.path !== repo).map((r) => /* @__PURE__ */ createElement5(PendingRepoMark, { key: r.path, slug, repo: r.path, name: r.name })), /* @__PURE__ */ createElement5(
    "select",
    {
      value: repo,
      onChange: (e) => pickRepo(slug, e.target.value),
      className: cn5(WIDGET_SELECT, "min-w-0 flex-1 truncate"),
      title: t("repos.label"),
      "aria-label": t("repos.label")
    },
    repos.map((r) => /* @__PURE__ */ createElement5("option", { key: r.path, value: r.path }, r.path ? r.name : t("repos.root", { name: r.name })))
  ));
}
function NoProject() {
  return /* @__PURE__ */ createElement5("div", { className: "flex flex-1 items-center justify-center px-4 text-center text-[11px] text-muted-foreground" }, t("noProject"));
}
function ReadError({ error, remote, code }) {
  const quiet = remote?.state === "no-cwd" || remote?.state === "not-a-repo" || code === "not_a_repository";
  return /* @__PURE__ */ createElement5("div", { className: cn5("m-2 rounded-md px-2 py-1.5 text-[11.5px]", quiet ? "bg-foreground/[0.04] text-muted-foreground" : "bg-destructive/10 text-destructive") }, error);
}
function HeadLine({ repoId, remote, publishOn }) {
  const dash = useGit2("dashboard", repoId);
  const data = dash.data;
  const loading = dash.loading;
  const changes = data ? data.staged.length + data.unstaged.length + data.untracked.length : 0;
  const branch = data?.currentBranch ?? remote?.branch ?? null;
  const detached = !!data?.ok && !data.currentBranch;
  const showRemote = publishOn && !!remote && remote.state !== "no-cwd" && remote.state !== "not-a-repo";
  return /* @__PURE__ */ createElement5("div", { "data-git-head": "", className: "flex h-8 min-w-0 shrink-0 items-center gap-1.5 pl-3 pr-1.5 text-[11px]" }, /* @__PURE__ */ createElement5(GitBranch, { className: cn5("size-3.5 shrink-0", detached ? "text-warning" : "text-primary"), "aria-hidden": true }), /* @__PURE__ */ createElement5("span", { className: cn5("min-w-0 truncate font-semibold", detached ? "text-warning" : "text-foreground") }, detached ? t("detached") : branch ?? (loading ? "…" : "—")), changes > 0 && /* @__PURE__ */ createElement5(
    "span",
    {
      className: "shrink-0 rounded-full bg-warning/10 px-1.5 text-[10px] font-bold tabular-nums text-warning",
      title: t("status.changes", { count: changes })
    },
    changes
  ), showRemote && /* @__PURE__ */ createElement5("span", { className: "ml-auto flex shrink-0 items-center gap-1 text-muted-foreground tabular-nums" }, /* @__PURE__ */ createElement5("span", { className: cn5("size-1.5 rounded-full", TONE_DOT[publishTone(publishView(remote, remote.branch))]), "aria-hidden": true }), publishSummary(remote)), /* @__PURE__ */ createElement5(
    WidgetButton,
    {
      onClick: refreshGit,
      disabled: loading,
      className: showRemote ? void 0 : "ml-auto",
      title: t("refresh"),
      "aria-label": t("refresh"),
      icon: /* @__PURE__ */ createElement5(RefreshCw, { className: cn5("size-3.5", loading && "animate-spin") })
    }
  ));
}
function GitBranchesPanel({ agentId, slug }) {
  const publishOn = useZoneVisible("chat.panel.git-remote");
  const { repos, repo, repoId } = useRepoChoice(slug);
  const dash = useGit2("dashboard", repoId);
  const remote = useGit2("remote", publishOn ? repoId : null).data;
  if (!slug) return /* @__PURE__ */ createElement5(NoProject, null);
  const data = dash.data;
  const error = dash.error ?? (data && !data.ok ? apiErrorMessageOrNull2(data) : null);
  return /* @__PURE__ */ createElement5("div", { className: "flex min-h-0 flex-1 flex-col" }, /* @__PURE__ */ createElement5(RepoPicker, { slug, repos, repo, marks: publishOn }), /* @__PURE__ */ createElement5(HeadLine, { repoId, remote, publishOn }), /* @__PURE__ */ createElement5("div", { className: "flex min-h-0 flex-1 flex-col overflow-y-auto" }, error && /* @__PURE__ */ createElement5(ReadError, { error, remote, code: data?.code }), data?.ok && /* @__PURE__ */ createElement5(GitBranches, { slug, repo: repo || null, agentId, data, remote: remote ?? null })));
}
function GitGraphPanel({ slug }) {
  const publishOn = useZoneVisible("chat.panel.git-remote");
  const { repos, repo, repoId } = useRepoChoice(slug);
  const dash = useGit2("dashboard", repoId);
  if (!slug) return /* @__PURE__ */ createElement5(NoProject, null);
  const data = dash.data;
  const error = dash.error ?? (data && !data.ok ? apiErrorMessageOrNull2(data) : null);
  return /* @__PURE__ */ createElement5("div", { className: "flex min-h-0 flex-1 flex-col" }, /* @__PURE__ */ createElement5(RepoPicker, { slug, repos, repo, marks: publishOn }), error ? /* @__PURE__ */ createElement5(ReadError, { error, remote: null, code: data?.code }) : repoId && /* @__PURE__ */ createElement5(GitGraphView, { repoId }));
}
function GitPublishPanel({ slug }) {
  const { repos, repo, repoId } = useRepoChoice(slug);
  const remote = useGit2("remote", repoId).data;
  if (!slug) return /* @__PURE__ */ createElement5(NoProject, null);
  return /* @__PURE__ */ createElement5("div", { className: "flex min-h-0 flex-1 flex-col" }, /* @__PURE__ */ createElement5(RepoPicker, { slug, repos, repo, marks: true }), /* @__PURE__ */ createElement5(HeadLine, { repoId, remote, publishOn: true }), /* @__PURE__ */ createElement5("div", { className: "flex min-h-0 flex-1 flex-col overflow-y-auto" }, remote && remote.state !== "no-cwd" && /* @__PURE__ */ createElement5(GitPublish, { g: remote, repo: repo || null, repoName: repos.length > 1 ? repos.find((r) => r.path === repo)?.name ?? null : null })));
}
export {
  GitBranchesPanel,
  GitGraphPanel,
  GitPublishPanel
};
