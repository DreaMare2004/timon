import {
  JobLinksMenuItems
} from "/api/ui/plugin-bundles/kanban/client-chunk-XCT667DP.js";
import {
  DIFF_LINE_CLASS
} from "/api/ui/plugin-bundles/kanban/client-chunk-UALQXE7V.js";
import {
  diffLineKind,
  patchBody
} from "/api/ui/plugin-bundles/kanban/client-chunk-AJ6I3JEB.js";
import {
  ChevronRight,
  CircleAlert,
  CircleCheck,
  CircleDot,
  CircleHelp,
  CircleMinus,
  Ellipsis,
  ExternalLink,
  Eye,
  FileText,
  GitCommitHorizontal,
  GitMerge,
  GitPullRequest,
  GitPullRequestArrow,
  GitPullRequestClosed,
  GitPullRequestDraft,
  LoaderCircle,
  Lock,
  MessageSquarePlus,
  MessageSquareWarning,
  RefreshCw,
  ScanSearch,
  ScrollText,
  Tag,
  X
} from "/api/ui/plugin-bundles/kanban/client-chunk-D7X7F4J5.js";

// src/product-pull-request-dialog.tsx
import {
  createContext,
  createElement as createElement2,
  Fragment as Fragment2,
  useContext,
  useLayoutEffect,
  useMemo,
  useState
} from "react";
import {
  Dropdown as Dropdown2,
  numberFormat,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  WidgetButton,
  widgetButtonClass
} from "@timon/system";
import {
  cn as cn2,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  formatDateTime,
  formatRelativeTime,
  NativeViewCover,
  t as t2,
  usePullRequestDialog
} from "@timon/ui";

// src/pull-request-actions.tsx
import { Dropdown } from "@timon/system";
import { createElement, Fragment, useId } from "react";
import { Button, cn, t } from "@timon/ui";
var ICON = {
  review: ScanSearch,
  report: FileText,
  updateBranch: GitPullRequestArrow,
  resolveConflict: GitMerge,
  askContributor: MessageSquareWarning,
  comment: MessageSquarePlus,
  forge: ExternalLink
};
var LABEL = {
  review: "pullRequests.reviewBrief",
  report: "pullRequests.showReport",
  updateBranch: "pullRequests.updateBranch",
  resolveConflict: "pullRequests.resolveConflict",
  askContributor: "pullRequests.askContributor",
  comment: "pullRequests.proposeComment",
  forge: "pullRequests.openOnForge"
};
var MENU_HOOK = {
  review: "data-menu-review",
  report: "data-menu-report",
  updateBranch: "data-menu-update-branch",
  resolveConflict: "data-menu-resolve-conflict",
  askContributor: "data-menu-ask-contributor",
  comment: "data-menu-comment",
  forge: "data-menu-forge"
};
function pullActionLabel(action) {
  if (action.busy) return t(action.id === "review" ? "pullRequests.briefPreparing" : "pullRequests.branchPreparing");
  return t(LABEL[action.id]);
}
function pullActionReason(blocked) {
  if (blocked === null) return null;
  if (blocked === "branch_busy") return t("pullRequests.blocked.branchBusy");
  if (blocked === "review_running") return t("pullRequests.blocked.reviewRunning");
  return t(`pullRequests.lockedHint.${blocked}`);
}
function ActionIcon({ action, className }) {
  if (action.busy) return /* @__PURE__ */ createElement(LoaderCircle, { className: cn(className, "animate-spin"), "aria-hidden": true });
  const Icon = ICON[action.id];
  return /* @__PURE__ */ createElement(Icon, { className });
}
function PullActionButton({ action, primary = false, block = false, onRun }) {
  const reasonId = useId();
  const reason = pullActionReason(action.blocked);
  const label = pullActionLabel(action);
  return /* @__PURE__ */ createElement("span", { title: reason ?? void 0, "data-pull-action-reason": reason ? action.id : void 0, className: block ? "flex min-w-0" : "inline-flex shrink-0" }, /* @__PURE__ */ createElement(
    Button,
    {
      type: "button",
      size: "sm",
      variant: primary ? "default" : "outline",
      "data-pull-action": action.id,
      "data-pull-action-primary": primary ? "" : void 0,
      disabled: action.blocked !== null || action.busy,
      "aria-busy": action.busy || void 0,
      "aria-describedby": reason ? reasonId : void 0,
      onClick: () => onRun(action.id),
      className: cn("h-7 gap-1.5 px-2.5 text-[11.5px] [&_svg]:size-3.5", block && "w-full min-w-0")
    },
    /* @__PURE__ */ createElement(ActionIcon, { action, className: "size-3.5" }),
    /* @__PURE__ */ createElement("span", { className: "min-w-0 truncate" }, label)
  ), reason && /* @__PURE__ */ createElement("span", { id: reasonId, className: "sr-only" }, reason));
}
var PULL_MENU_ITEM = "flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 outline-none focus:bg-muted focus:text-foreground data-[disabled]:cursor-default data-[disabled]:opacity-50";
function PullActionMenuItem({ action, onRun }) {
  const reasonId = useId();
  const reason = pullActionReason(action.blocked);
  return /* @__PURE__ */ createElement(
    Dropdown.Item,
    {
      ...{ [MENU_HOOK[action.id]]: "" },
      disabled: action.blocked !== null || action.busy,
      title: reason ?? void 0,
      "aria-describedby": reason ? reasonId : void 0,
      onSelect: () => onRun(action.id),
      className: PULL_MENU_ITEM
    },
    /* @__PURE__ */ createElement(ActionIcon, { action, className: "size-3.5 shrink-0" }),
    pullActionLabel(action),
    reason && /* @__PURE__ */ createElement("span", { id: reasonId, className: "sr-only" }, reason)
  );
}
function PullActionMenuItems({ actions, onRun }) {
  return /* @__PURE__ */ createElement(Fragment, null, actions.map((action) => /* @__PURE__ */ createElement(PullActionMenuItem, { key: action.id, action, onRun })));
}
function PullLinkItems({ pull, onOpenJob, onOpenTodo }) {
  const jobId = pull.links?.job_id ?? null;
  return /* @__PURE__ */ createElement(Fragment, null, jobId && /* @__PURE__ */ createElement(Dropdown.Item, { "data-menu-job": jobId, onSelect: () => onOpenJob(jobId), className: PULL_MENU_ITEM }, /* @__PURE__ */ createElement(Eye, { className: "size-3.5" }), t("pullRequests.showJob")), /* @__PURE__ */ createElement(JobLinksMenuItems, { links: pull.links, onOpenTodo, itemClassName: PULL_MENU_ITEM }));
}

// src/pull-request-page-api.ts
import { apiErrorMessage } from "@timon/ui";
import { forgeMarkdownHtml } from "@timon/system";
var isPageText = (item) => item.kind === "comment" || item.kind === "review";
var pagePath = (slug, number) => `/api/ui/projects/${encodeURIComponent(slug)}/pull-requests/${number}`;
async function readJson(url, pick) {
  try {
    const res = await fetch(url, { cache: "no-store" });
    const json = await res.json().catch(() => ({}));
    const value = res.ok ? pick(json) : null;
    return value === null ? { ok: false, message: apiErrorMessage(json, { status: res.status }) } : { ok: true, value };
  } catch (err) {
    return { ok: false, message: err.message };
  }
}
function getPullRequestPage(slug, number, opts = {}) {
  const query = new URLSearchParams();
  if (opts.fresh) query.set("fresh", "1");
  if (opts.updated) query.set("updated", opts.updated);
  const suffix = query.toString() ? `?${query}` : "";
  return readJson(`${pagePath(slug, number)}${suffix}`, (json) => json.pull && typeof json.pull === "object" ? json.pull : null);
}
function getCheckLog(slug, number, checkUrl) {
  return readJson(
    `${pagePath(slug, number)}/check-log?${new URLSearchParams({ url: checkUrl })}`,
    (json) => json.log && typeof json.log === "object" ? json.log : null
  );
}
function getPullRequestDiff(slug, number) {
  return readJson(`${pagePath(slug, number)}/diff`, (json) => typeof json.diff === "string" ? { diff: json.diff, truncated: json.truncated === true } : null);
}
var GITHUB_HOST = /^(?:[a-z0-9-]+\.)*(?:github\.com|githubusercontent\.com)$/i;
function forgeHref(url) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && !parsed.username && !parsed.password && GITHUB_HOST.test(parsed.hostname) ? url : null;
  } catch {
    return null;
  }
}
var AVATAR_PREFIX = "https://avatars.githubusercontent.com/";
function forgeAvatarSrc(url) {
  if (typeof url !== "string" || !url.startsWith(AVATAR_PREFIX) || url.length > 500) return null;
  return `/api/ui/forge-avatar?${new URLSearchParams({ url })}`;
}
function avatarOf(avatars, login) {
  if (!avatars || !login || !Object.hasOwn(avatars, login)) return null;
  return forgeAvatarSrc(avatars[login]);
}
function splitDiffByFile(diff) {
  const files = /* @__PURE__ */ new Map();
  let path = null;
  let lines = [];
  const flush = () => {
    if (path !== null) files.set(path, lines.join("\n"));
  };
  for (const line of diff.split("\n")) {
    if (line.startsWith("diff --git ")) {
      flush();
      const m = / b\/(.+)$/.exec(line);
      path = m?.[1] ?? null;
      lines = [line];
      continue;
    }
    if (line.startsWith("+++ b/")) path = line.slice("+++ b/".length);
    lines.push(line);
  }
  flush();
  return files;
}
function checkSeconds(check) {
  if (!check.startedAt || !check.completedAt) return null;
  const ms = Date.parse(check.completedAt) - Date.parse(check.startedAt);
  return Number.isFinite(ms) && ms >= 0 ? Math.round(ms / 1e3) : null;
}
function placeThreads(lines, threads) {
  const byLine = /* @__PURE__ */ new Map();
  let next = null;
  lines.forEach((line, i) => {
    const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line);
    if (hunk) {
      next = Number(hunk[1]);
      return;
    }
    if (next === null || line.startsWith("-") || line.startsWith("\\")) return;
    byLine.set(next, i);
    next += 1;
  });
  const at = /* @__PURE__ */ new Map();
  const unplaced = [];
  for (const thread of threads) {
    const index = !thread.outdated && thread.line !== null ? byLine.get(thread.line) : void 0;
    if (index === void 0) {
      unplaced.push(thread);
      continue;
    }
    at.set(index, [...at.get(index) ?? [], thread]);
  }
  return { at, unplaced };
}
function checkCounts(checks) {
  const counts = { fail: 0, pending: 0, pass: 0, skipped: 0 };
  for (const c of checks) counts[c.status] += 1;
  return counts;
}
function mergeState(page) {
  if (page.state !== "open") return page.state;
  if (page.isDraft) return "draft";
  if (page.mergeable === "conflicting" || page.mergeStateStatus === "dirty") return "conflict";
  if (page.mergeStateStatus === "behind") return "behind";
  if (page.mergeStateStatus === "blocked") return "blocked";
  if (["clean", "has_hooks", "unstable"].includes(page.mergeStateStatus)) return "ready";
  return "unknown";
}

// src/pull-requests-model.ts
import {
  currentAccount,
  onAccountChange
} from "@timon/system";
function pullAuthors(pulls) {
  return [...new Set(pulls.map((p) => p.author).filter((a) => !!a))].sort((a, b) => a.localeCompare(b));
}
function filterByAuthor(pulls, author) {
  return author === null ? [...pulls] : pulls.filter((p) => p.author === author);
}
function reviewBadge(pull) {
  const review = pull.review;
  if (!review || review.state === "draft") return null;
  if (review.state === "running") return { kind: "running" };
  if (review.state === "failed") return { kind: "failed" };
  const outdated = !!review.pr_updated_at && !!pull.updatedAt && pull.updatedAt > review.pr_updated_at;
  return { kind: "verdict", verdict: review.verdict, outdated };
}
function anyReviewRunning(pulls) {
  return pulls.some((p) => p.review?.state === "running");
}
function branchChip(pull) {
  if (pull.mergeStateStatus === "dirty") return "conflict";
  if (pull.mergeStateStatus === "behind" && pull.gestures?.update_branch) return "behind";
  return null;
}
function branchLock(pull) {
  return pull.gestures?.locked ?? null;
}
var HIDDEN_PULLS_FRESH_MS = 6e4;
function shouldReadPulls(front, readAt, now) {
  return front || readAt === null || now - readAt >= HIDDEN_PULLS_FRESH_MS;
}
var HIDDEN_PULLS_CHECK_MS = HIDDEN_PULLS_FRESH_MS / 4;
function canReadPulls(mode, front) {
  if (!mode || mode.valid && mode.mode === "local") return false;
  return front || mode.valid && mode.forgeReady !== false;
}
var lastRead = /* @__PURE__ */ new Map();
var lastTry = /* @__PURE__ */ new Map();
function lastPullList(slug) {
  return lastRead.get(slug);
}
function keepPullList(slug, list, at = Date.now()) {
  lastRead.set(slug, { list, at });
  lastTry.set(slug, at);
}
function notePullsTried(slug, at = Date.now()) {
  lastTry.set(slug, at);
}
function pullsCheckedAt(slug) {
  return lastTry.get(slug) ?? null;
}
function forgetPullList(slug) {
  lastRead.delete(slug);
  lastTry.delete(slug);
}
var followedAccount = currentAccount();
onAccountChange((owner) => {
  if (followedAccount !== null && owner !== followedAccount) {
    lastRead.clear();
    lastTry.clear();
  }
  followedAccount = owner;
});
var BRANCH_GESTURES = /* @__PURE__ */ new Set(["updateBranch", "resolveConflict", "askContributor"]);
var OVERFLOW_ORDER = ["review", "report", "updateBranch", "resolveConflict", "askContributor", "comment", "forge"];
var MAX_SECONDARY = 2;
var MAX_SECONDARY_ALONE = 3;
function pullRequestActions(pull, work = {}) {
  const gestures = pull.gestures;
  const lock = gestures?.locked ?? null;
  const badge = reviewBadge(pull);
  const conflict = pull.mergeStateStatus === "dirty";
  const behind = pull.mergeStateStatus === "behind";
  const hasReport = !!pull.review?.report;
  const freshReport = hasReport && badge?.kind === "verdict" && !badge.outdated;
  const action = (id, refused2 = null) => {
    const branchBusy = BRANCH_GESTURES.has(id) && !!work.branch;
    const busy = id === "review" && !!work.preparing || BRANCH_GESTURES.has(id) && work.branch === id;
    const blocked = refused2 ?? (id === "review" && badge?.kind === "running" ? "review_running" : null) ?? (branchBusy && !busy ? "branch_busy" : null);
    return { id, blocked, busy };
  };
  const allowed = {
    review: true,
    report: hasReport,
    updateBranch: !!gestures?.update_branch,
    resolveConflict: !!gestures?.resolve_conflict,
    askContributor: !!gestures?.ask_contributor,
    comment: true,
    forge: true
  };
  const primaryId = conflict && allowed.resolveConflict ? "resolveConflict" : behind && allowed.updateBranch ? "updateBranch" : pull.isDraft ? "comment" : freshReport ? "report" : null;
  const refused = [];
  if (lock && conflict && !allowed.resolveConflict) refused.push(action("resolveConflict", lock));
  if (lock && behind && !allowed.updateBranch) refused.push(action("updateBranch", lock));
  const reading = freshReport ? "report" : "review";
  const candidates = [];
  if (allowed.askContributor) candidates.push("askContributor");
  if (primaryId !== null && (BRANCH_GESTURES.has(primaryId) || primaryId === "comment")) candidates.push(reading);
  candidates.push("comment");
  const max = primaryId === null ? MAX_SECONDARY_ALONE : MAX_SECONDARY;
  const taken = new Set(primaryId === null ? ["review"] : [primaryId]);
  const secondary = primaryId === null ? [action("review")] : [];
  for (const a of refused) {
    if (secondary.length < max && !taken.has(a.id)) {
      secondary.push(a);
      taken.add(a.id);
    }
  }
  for (const id of candidates) {
    if (secondary.length < max && !taken.has(id)) {
      secondary.push(action(id));
      taken.add(id);
    }
  }
  const overflow = [
    ...refused.filter((a) => !taken.has(a.id)),
    ...OVERFLOW_ORDER.filter((id) => allowed[id] && !taken.has(id)).map((id) => action(id))
  ];
  return { primary: primaryId === null ? null : action(primaryId), secondary, overflow };
}
function pullMenuActions(actions) {
  return [...actions.primary ? [actions.primary] : [], ...actions.secondary, ...actions.overflow];
}

// src/product-pull-request-dialog.tsx
var ISLAND = "rounded-lg bg-foreground/[0.035]";
var CHIP = "inline-flex h-5 shrink-0 items-center gap-1 rounded-md px-1.5 text-[10.5px] font-medium tabular-nums";
var NOTE = "rounded-md bg-warning/10 px-2.5 py-1.5 text-[11.5px] text-warning";
var MUTED_CHIP = "bg-foreground/[0.06] text-muted-foreground";
var FILE_LINES_SHOWN = 1500;
var DIFF_LINES_SHOWN = 6e3;
var NARROW_WINDOW_PX = 640;
var TAB_BAR = "h-8";
var tabPanel = (narrow) => cn2(
  "scrollbar-thin col-start-1 row-start-2 mt-0 min-h-0 flex-1 overflow-y-auto pr-1",
  !narrow && "[scrollbar-gutter:stable]"
);
var STATE_TONE = {
  open: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  draft: MUTED_CHIP,
  merged: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
  closed: "bg-red-500/15 text-red-700 dark:text-red-300"
};
var REVIEW_TONE = {
  approved: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  changes_requested: "bg-warning/10 text-warning",
  review_required: MUTED_CHIP,
  commented: MUTED_CHIP,
  dismissed: MUTED_CHIP,
  pending: MUTED_CHIP
};
var CHECK_TONE = {
  fail: "text-red-600 dark:text-red-400",
  pass: "text-emerald-600 dark:text-emerald-400",
  pending: "text-warning",
  skipped: "text-muted-foreground"
};
var CHECK_ICON = { fail: CircleAlert, pass: CircleCheck, pending: CircleDot, skipped: CircleMinus };
function ForgeLink({ href, children, className, label }) {
  const safe = forgeHref(href);
  if (!safe) return /* @__PURE__ */ createElement2("span", { className }, children);
  return /* @__PURE__ */ createElement2(
    "a",
    {
      href: safe,
      target: "_blank",
      rel: "noopener noreferrer",
      title: label,
      "aria-label": label,
      className: cn2("underline-offset-2 hover:underline", className)
    },
    children
  );
}
var AvatarsContext = createContext(void 0);
function Avatar({ login }) {
  const src = avatarOf(useContext(AvatarsContext), login);
  const [failed, setFailed] = useState(null);
  if (src && failed !== src) {
    return /* @__PURE__ */ createElement2(
      "img",
      {
        src,
        alt: "",
        "aria-hidden": true,
        "data-pull-avatar": "",
        loading: "lazy",
        decoding: "async",
        onError: () => setFailed(src),
        className: "size-5 shrink-0 rounded-full bg-foreground/[0.08] object-cover"
      }
    );
  }
  return /* @__PURE__ */ createElement2("span", { "aria-hidden": true, className: "inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-foreground/[0.08] text-[10px] font-semibold uppercase text-foreground/75" }, (login ?? "?").slice(0, 1));
}
function When({ iso }) {
  if (!iso) return null;
  return /* @__PURE__ */ createElement2("time", { dateTime: iso, title: formatDateTime(iso), className: "shrink-0 tabular-nums" }, formatRelativeTime(iso));
}
function Markdown({ text, truncated }) {
  const html = useMemo(() => forgeMarkdownHtml(text), [text]);
  if (!html) return /* @__PURE__ */ createElement2("p", { className: "text-[12px] italic text-muted-foreground" }, t2("pullRequests.detail.noDescription"));
  return /* @__PURE__ */ createElement2(Fragment2, null, /* @__PURE__ */ createElement2("div", { "data-pull-markdown": "", className: "chat-bubble min-w-0 break-words text-[12.5px]", dangerouslySetInnerHTML: { __html: html } }), truncated && /* @__PURE__ */ createElement2("p", { className: "mt-1 text-[11px] text-muted-foreground" }, t2("pullRequests.detail.textCut")));
}
var REACTION_EMOJI = {
  thumbs_up: "👍",
  thumbs_down: "👎",
  laugh: "😄",
  hooray: "🎉",
  confused: "😕",
  heart: "❤️",
  rocket: "🚀",
  eyes: "👀"
};
function Reactions({ reactions }) {
  if (!reactions || reactions.length === 0) return null;
  return /* @__PURE__ */ createElement2("ul", { "data-pull-reactions": "", "aria-label": t2("pullRequests.detail.reactions"), className: "flex flex-wrap items-center gap-1" }, reactions.map((r) => /* @__PURE__ */ createElement2(
    "li",
    {
      key: r.content,
      "data-pull-reaction": r.content,
      "aria-label": t2("pullRequests.detail.reaction", { count: r.count, emoji: REACTION_EMOJI[r.content] }),
      className: cn2(CHIP, "h-6 bg-foreground/[0.05] px-2 text-[11px] text-foreground/80")
    },
    /* @__PURE__ */ createElement2("span", { "aria-hidden": true }, REACTION_EMOJI[r.content]),
    /* @__PURE__ */ createElement2("span", { "aria-hidden": true }, r.count)
  )));
}
function LabelChip({ label }) {
  return /* @__PURE__ */ createElement2("span", { className: cn2(CHIP, MUTED_CHIP, "min-w-0 max-w-[14rem]") }, label.color && /^[0-9a-f]{6}$/i.test(label.color) && /* @__PURE__ */ createElement2("span", { "aria-hidden": true, className: "size-2 shrink-0 rounded-full", style: { backgroundColor: `#${label.color}` } }), /* @__PURE__ */ createElement2("span", { className: "truncate" }, label.name));
}
function More({ count, what }) {
  if (count <= 0) return null;
  return /* @__PURE__ */ createElement2("p", { "data-pull-more": what, className: "text-[11px] tabular-nums text-muted-foreground" }, t2(`pullRequests.detail.more.${what}`, { count }));
}
function stateOf(page) {
  return page.state === "open" && page.isDraft ? "draft" : page.state;
}
var STATE_ICON = { open: GitPullRequest, draft: GitPullRequestDraft, merged: GitMerge, closed: GitPullRequestClosed };
function EventEntry({ event }) {
  const Icon = event.kind === "force_pushed" ? GitCommitHorizontal : Tag;
  return /* @__PURE__ */ createElement2("li", { "data-pull-timeline": event.kind, className: "flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 px-3 py-0.5 text-[11.5px] text-muted-foreground" }, /* @__PURE__ */ createElement2(Icon, { className: "size-3.5 shrink-0", "aria-hidden": true }), /* @__PURE__ */ createElement2("span", { className: "min-w-0 truncate font-medium text-foreground/90" }, event.actor ?? t2("pullRequests.deletedAuthor")), event.kind === "force_pushed" ? /* @__PURE__ */ createElement2(Fragment2, null, /* @__PURE__ */ createElement2("span", null, t2("pullRequests.detail.event.forcePushed")), event.before && event.after && /* @__PURE__ */ createElement2(ForgeLink, { href: event.url, label: t2("pullRequests.detail.event.compare") }, /* @__PURE__ */ createElement2("span", { className: "font-mono text-[11px]" }, event.before.slice(0, 7), " → ", event.after.slice(0, 7)))) : /* @__PURE__ */ createElement2(Fragment2, null, /* @__PURE__ */ createElement2("span", null, t2(event.kind === "labeled" ? "pullRequests.detail.event.labeled" : "pullRequests.detail.event.unlabeled")), /* @__PURE__ */ createElement2(LabelChip, { label: event.label })), /* @__PURE__ */ createElement2("span", { className: "ml-auto" }), /* @__PURE__ */ createElement2(When, { iso: event.createdAt }));
}
function TimelineEntry({ item }) {
  if (!isPageText(item)) return /* @__PURE__ */ createElement2(EventEntry, { event: item });
  const head = /* @__PURE__ */ createElement2("div", { className: "flex min-w-0 items-center gap-1.5 text-[11.5px] text-muted-foreground" }, /* @__PURE__ */ createElement2(Avatar, { login: item.author }), /* @__PURE__ */ createElement2("span", { className: "min-w-0 truncate font-medium text-foreground/90" }, item.author ?? t2("pullRequests.deletedAuthor")), item.kind === "review" && /* @__PURE__ */ createElement2("span", { "data-pull-review-state": item.state, className: cn2(CHIP, REVIEW_TONE[item.state]) }, t2(`pullRequests.detail.reviewState.${item.state}`)), /* @__PURE__ */ createElement2("span", { className: "ml-auto" }), item.kind === "comment" && item.url ? /* @__PURE__ */ createElement2(ForgeLink, { href: item.url }, /* @__PURE__ */ createElement2(When, { iso: item.createdAt })) : /* @__PURE__ */ createElement2(When, { iso: item.createdAt }));
  if (item.kind === "comment" && item.hidden) {
    return /* @__PURE__ */ createElement2("li", { "data-pull-timeline": "comment", className: cn2(ISLAND, "flex flex-col gap-1 px-3 py-2") }, head, /* @__PURE__ */ createElement2("p", { className: "text-[11.5px] italic text-muted-foreground" }, t2("pullRequests.detail.hiddenComment")));
  }
  return /* @__PURE__ */ createElement2("li", { "data-pull-timeline": item.kind, className: cn2(ISLAND, "flex flex-col gap-1.5 px-3 py-2") }, head, item.body.trim() && /* @__PURE__ */ createElement2(Markdown, { text: item.body, truncated: item.bodyTruncated }), /* @__PURE__ */ createElement2(Reactions, { reactions: item.reactions }));
}
function ThreadComments({ thread }) {
  return /* @__PURE__ */ createElement2("div", { className: "flex flex-col gap-2" }, thread.comments.map((c, i) => /* @__PURE__ */ createElement2("div", { key: i, className: "flex flex-col gap-1" }, /* @__PURE__ */ createElement2("div", { className: "flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground" }, /* @__PURE__ */ createElement2(Avatar, { login: c.author }), /* @__PURE__ */ createElement2("span", { className: "min-w-0 truncate font-medium text-foreground/90" }, c.author ?? t2("pullRequests.deletedAuthor")), /* @__PURE__ */ createElement2("span", { className: "ml-auto" }), /* @__PURE__ */ createElement2(ForgeLink, { href: c.url }, /* @__PURE__ */ createElement2(When, { iso: c.createdAt }))), /* @__PURE__ */ createElement2(Markdown, { text: c.body, truncated: c.bodyTruncated }), /* @__PURE__ */ createElement2(Reactions, { reactions: c.reactions }))), /* @__PURE__ */ createElement2(More, { count: thread.commentsMore, what: "comments" }));
}
function ThreadChips({ thread }) {
  return /* @__PURE__ */ createElement2(Fragment2, null, /* @__PURE__ */ createElement2(
    "span",
    {
      "data-pull-thread-state": thread.resolved ? "resolved" : "open",
      className: cn2(CHIP, thread.resolved ? MUTED_CHIP : "bg-warning/10 text-warning")
    },
    t2(thread.resolved ? "pullRequests.detail.thread.resolved" : "pullRequests.detail.thread.open")
  ), thread.outdated && /* @__PURE__ */ createElement2("span", { className: cn2(CHIP, MUTED_CHIP) }, t2("pullRequests.detail.thread.outdated")));
}
function Thread({ thread, showPath }) {
  const [open, setOpen] = useState(!thread.resolved);
  return /* @__PURE__ */ createElement2("li", { "data-pull-thread": "", className: cn2(ISLAND, "flex flex-col gap-1.5 px-3 py-2") }, /* @__PURE__ */ createElement2(
    "button",
    {
      type: "button",
      onClick: () => setOpen((o) => !o),
      "aria-expanded": open,
      className: "flex min-w-0 items-center gap-1.5 rounded-sm text-left text-[11.5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    },
    /* @__PURE__ */ createElement2(ChevronRight, { className: cn2("size-3.5 shrink-0 text-muted-foreground transition-transform", open && "rotate-90"), "aria-hidden": true }),
    showPath && // code-font: a file path
    /* @__PURE__ */ createElement2("span", { className: "min-w-0 truncate font-mono text-[11px]", title: thread.path ?? void 0 }, thread.path ?? t2("pullRequests.detail.thread.noFile")),
    thread.line !== null && /* @__PURE__ */ createElement2("span", { className: "shrink-0 tabular-nums text-muted-foreground" }, t2("pullRequests.detail.thread.line", { line: thread.line })),
    /* @__PURE__ */ createElement2(ThreadChips, { thread })
  ), open && /* @__PURE__ */ createElement2(ThreadComments, { thread }));
}
var TONE = {
  good: "text-emerald-600 dark:text-emerald-400",
  warn: "text-warning",
  bad: "text-red-600 dark:text-red-400",
  quiet: "text-muted-foreground"
};
var BOX_CHECKS = {
  none: { icon: CircleMinus, tone: TONE.quiet },
  unreadable: { icon: CircleHelp, tone: TONE.quiet },
  failed: { icon: CircleAlert, tone: TONE.bad },
  pending: { icon: CircleDot, tone: TONE.warn },
  passed: { icon: CircleCheck, tone: TONE.good }
};
var BOX_MERGE = {
  ready: { icon: CircleCheck, tone: TONE.good },
  conflict: { icon: CircleAlert, tone: TONE.warn },
  behind: { icon: GitPullRequestArrow, tone: TONE.warn },
  blocked: { icon: CircleAlert, tone: TONE.warn },
  draft: { icon: GitPullRequestDraft, tone: TONE.quiet },
  unknown: { icon: CircleDot, tone: TONE.quiet },
  merged: { icon: GitMerge, tone: "text-violet-600 dark:text-violet-400" },
  closed: { icon: GitPullRequestClosed, tone: TONE.bad }
};
var BOX_LOCK = { icon: Lock, tone: TONE.quiet };
var BOX_VERDICT = { icon: ScrollText, tone: TONE.quiet };
var BOX_DECISION = {
  approved: { icon: CircleCheck, tone: TONE.good },
  changes_requested: { icon: CircleAlert, tone: TONE.warn },
  review_required: { icon: CircleDot, tone: TONE.quiet }
};
function BoxIcon({ line }) {
  const Icon = line.icon;
  return /* @__PURE__ */ createElement2(Icon, { className: cn2("size-4 shrink-0", line.tone), "aria-hidden": true });
}
var STATUS_LINE = "flex min-w-0 items-start gap-2 px-1.5 py-1 text-xs font-medium leading-4";
function PageLines({ page, onShowChecks }) {
  const counts = checkCounts(page.checks);
  const checks = page.checks.length === 0 ? checksUnreadable(page) ? "unreadable" : "none" : counts.fail > 0 ? "failed" : counts.pending > 0 ? "pending" : "passed";
  const merge = mergeState(page);
  return /* @__PURE__ */ createElement2(Fragment2, null, /* @__PURE__ */ createElement2(
    "button",
    {
      type: "button",
      "data-pull-box-checks": checks,
      onClick: onShowChecks,
      title: t2("pullRequests.detail.box.showChecks"),
      className: "flex min-w-0 items-start gap-2 rounded-md px-1.5 py-1 text-left hover:bg-foreground/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    },
    /* @__PURE__ */ createElement2(BoxIcon, { line: BOX_CHECKS[checks] }),
    /* @__PURE__ */ createElement2("span", { className: "min-w-0 flex-1" }, /* @__PURE__ */ createElement2("span", { className: "block text-xs font-medium leading-4" }, t2(`pullRequests.detail.box.checks.${checks}`)), checks !== "none" && checks !== "unreadable" && /* @__PURE__ */ createElement2("span", { className: "block text-[11px] tabular-nums text-muted-foreground" }, t2("pullRequests.detail.box.checksCount", counts))),
    /* @__PURE__ */ createElement2(ChevronRight, { className: "size-3.5 shrink-0 self-center text-muted-foreground", "aria-hidden": true })
  ), /* @__PURE__ */ createElement2("div", { "data-pull-box-merge": merge, className: STATUS_LINE }, /* @__PURE__ */ createElement2(BoxIcon, { line: BOX_MERGE[merge] }), /* @__PURE__ */ createElement2("span", { className: "min-w-0" }, t2(`pullRequests.detail.box.merge.${merge}`))), page.reviewDecision && /* @__PURE__ */ createElement2("div", { "data-pull-box-decision": page.reviewDecision, className: STATUS_LINE }, /* @__PURE__ */ createElement2(BoxIcon, { line: BOX_DECISION[page.reviewDecision] }), /* @__PURE__ */ createElement2("span", { className: "min-w-0" }, t2(`pullRequests.detail.box.decision.${page.reviewDecision}`))));
}
function StatusCard({ load, pull, actions, onAction, onShowChecks, onRetry, across = false }) {
  const page = load.kind === "ready" ? load.page : null;
  const lock = branchLock(pull);
  const badge = reviewBadge(pull);
  return /* @__PURE__ */ createElement2("section", { "data-pull-status-card": across ? "across" : "column", "aria-label": t2("pullRequests.detail.box.label"), className: cn2(ISLAND, "flex flex-col gap-0.5 p-2") }, /* @__PURE__ */ createElement2("div", { className: across ? "flex flex-wrap gap-x-3 gap-y-0.5 [&>*]:min-w-48 [&>*]:flex-1" : "contents" }, load.kind === "ready" && /* @__PURE__ */ createElement2(PageLines, { page: load.page, onShowChecks }), load.kind === "loading" && /* @__PURE__ */ createElement2("div", { "data-pull-box-reading": "", role: "status", className: STATUS_LINE }, /* @__PURE__ */ createElement2(LoaderCircle, { className: "size-4 shrink-0 animate-spin text-muted-foreground", "aria-hidden": true }), /* @__PURE__ */ createElement2("span", { className: "min-w-0" }, t2("pullRequests.detail.box.reading"))), load.kind === "error" && /* @__PURE__ */ createElement2("div", { "data-pull-box-error": "", role: "alert", className: cn2(STATUS_LINE, "flex-wrap") }, /* @__PURE__ */ createElement2(BoxIcon, { line: { icon: CircleAlert, tone: TONE.bad } }), /* @__PURE__ */ createElement2("span", { className: "min-w-0 flex-1 break-words" }, load.message), /* @__PURE__ */ createElement2(WidgetButton, { "data-pull-retry": "", onClick: onRetry, label: t2("pullRequests.detail.retry") })), lock && /* @__PURE__ */ createElement2("div", { "data-pull-box-lock": lock, title: t2(`pullRequests.lockedHint.${lock}`), className: STATUS_LINE }, /* @__PURE__ */ createElement2(BoxIcon, { line: BOX_LOCK }), /* @__PURE__ */ createElement2("span", { className: "min-w-0" }, t2(`pullRequests.locked.${lock}`))), badge?.kind === "verdict" && /* @__PURE__ */ createElement2("div", { "data-pull-box-verdict": badge.verdict ?? "none", title: badge.outdated ? t2("pullRequests.outdated") : void 0, className: STATUS_LINE }, /* @__PURE__ */ createElement2(BoxIcon, { line: BOX_VERDICT }), /* @__PURE__ */ createElement2("span", { className: "min-w-0" }, t2("pullRequests.detail.timonVerdict", { verdict: t2(`pullRequests.verdict.${badge.verdict ?? "none"}`) })))), (!page || page.state === "open") && /* @__PURE__ */ createElement2(
    "div",
    {
      "data-pull-box-actions": "",
      role: "group",
      "aria-label": t2("pullRequests.detail.actions"),
      className: cn2("px-1.5 pb-0.5 pt-2", across ? "flex flex-wrap gap-1.5 [&>*]:flex-1 [&>*]:basis-40" : "flex flex-col gap-1.5")
    },
    actions.primary && /* @__PURE__ */ createElement2(PullActionButton, { action: actions.primary, primary: true, block: true, onRun: onAction }),
    actions.secondary.map((action) => /* @__PURE__ */ createElement2(PullActionButton, { key: action.id, action, block: true, onRun: onAction }))
  ));
}
function ConversationTab({ page, end }) {
  return /* @__PURE__ */ createElement2("div", { className: "flex flex-col gap-3" }, /* @__PURE__ */ createElement2("section", { "data-pull-body": "", className: cn2(ISLAND, "flex flex-col gap-1.5 px-3 py-2.5") }, /* @__PURE__ */ createElement2("div", { className: "flex min-w-0 items-center gap-1.5 text-[11.5px] text-muted-foreground" }, /* @__PURE__ */ createElement2(Avatar, { login: page.author }), /* @__PURE__ */ createElement2("span", { className: "min-w-0 truncate font-medium text-foreground/90" }, page.author ?? t2("pullRequests.deletedAuthor")), /* @__PURE__ */ createElement2("span", { className: "ml-auto" }), /* @__PURE__ */ createElement2(When, { iso: page.createdAt })), /* @__PURE__ */ createElement2(Markdown, { text: page.body, truncated: page.bodyTruncated }), /* @__PURE__ */ createElement2(Reactions, { reactions: page.reactions })), /* @__PURE__ */ createElement2(More, { count: page.timelineMore, what: "timeline" }), page.timeline.length > 0 && /* @__PURE__ */ createElement2("ul", { className: "flex flex-col gap-2" }, page.timeline.map((item, i) => /* @__PURE__ */ createElement2(TimelineEntry, { key: i, item }))), (page.threads.length > 0 || page.threadsError) && /* @__PURE__ */ createElement2("section", { "aria-label": t2("pullRequests.detail.threadsTitle"), className: "flex flex-col gap-2" }, /* @__PURE__ */ createElement2("h3", { className: "text-[11.5px] font-medium text-muted-foreground" }, t2("pullRequests.detail.threadsTitle"), page.threads.length > 0 && /* @__PURE__ */ createElement2("span", { className: "ml-1.5 tabular-nums" }, t2("pullRequests.detail.threadsCount", { open: page.threads.filter((th) => !th.resolved).length, total: page.threads.length }))), page.threadsError && /* @__PURE__ */ createElement2("p", { className: "text-[11.5px] text-muted-foreground" }, t2("pullRequests.detail.threadsError", { detail: page.threadsError })), /* @__PURE__ */ createElement2("ul", { className: "flex flex-col gap-1.5" }, page.threads.map((thread, i) => /* @__PURE__ */ createElement2(Thread, { key: i, thread, showPath: true }))), /* @__PURE__ */ createElement2(More, { count: page.threadsMore, what: "threads" })), end);
}
function CommitsTab({ page }) {
  if (page.commits.length === 0) return /* @__PURE__ */ createElement2("p", { className: "text-xs text-muted-foreground" }, t2("pullRequests.detail.noCommits"));
  return /* @__PURE__ */ createElement2("div", { className: "flex flex-col gap-2" }, /* @__PURE__ */ createElement2("ul", { className: "flex flex-col gap-1" }, page.commits.map((c) => /* @__PURE__ */ createElement2("li", { key: c.sha, "data-pull-commit": c.sha, className: cn2(ISLAND, "flex min-w-0 items-center gap-2 px-2.5 py-1.5") }, /* @__PURE__ */ createElement2(GitCommitHorizontal, { className: "size-3.5 shrink-0 text-muted-foreground", "aria-hidden": true }), /* @__PURE__ */ createElement2("span", { className: "min-w-0 flex-1 truncate text-xs", title: c.headline }, c.headline), /* @__PURE__ */ createElement2("span", { className: "shrink-0 truncate text-[11px] text-muted-foreground" }, c.author ?? ""), /* @__PURE__ */ createElement2("span", { className: "shrink-0 text-[11px] text-muted-foreground" }, /* @__PURE__ */ createElement2(When, { iso: c.date || null })), /* @__PURE__ */ createElement2(ForgeLink, { href: c.url, label: t2("pullRequests.detail.openCommit") }, /* @__PURE__ */ createElement2("span", { className: "shrink-0 font-mono text-[11px] text-muted-foreground" }, c.sha.slice(0, 7)))))), /* @__PURE__ */ createElement2(More, { count: page.commitsMore, what: "commits" }));
}
function duration(seconds) {
  const unit = (n, u) => numberFormat({ style: "unit", unit: u, unitDisplay: "narrow" }).format(n);
  return seconds < 60 ? unit(seconds, "second") : `${unit(Math.floor(seconds / 60), "minute")} ${unit(seconds % 60, "second")}`;
}
function CheckRow({ check, readLog: read }) {
  const [log, setLog] = useState(null);
  const Icon = CHECK_ICON[check.status];
  const seconds = checkSeconds(check);
  const readLog = async () => {
    if (log) {
      setLog(null);
      return;
    }
    if (!check.url) return;
    setLog({ kind: "loading" });
    const out = await read(check.url);
    setLog(out.ok ? { kind: "ready", log: out.value } : { kind: "error", message: out.message });
  };
  return /* @__PURE__ */ createElement2("li", { "data-pull-check": check.name, "data-status": check.status, className: cn2(ISLAND, "flex flex-col gap-1.5 px-2.5 py-1.5") }, /* @__PURE__ */ createElement2("div", { className: "flex min-h-7 min-w-0 items-center gap-2" }, /* @__PURE__ */ createElement2(Icon, { className: cn2("size-3.5 shrink-0", CHECK_TONE[check.status]), "aria-label": t2(`landings.checksIsland.status.${check.status}`) }), /* @__PURE__ */ createElement2("span", { className: "min-w-0 flex-1 truncate text-xs", title: check.name }, check.workflow && /* @__PURE__ */ createElement2("span", { className: "text-muted-foreground" }, check.workflow, " · "), check.name), seconds !== null && /* @__PURE__ */ createElement2("span", { className: "shrink-0 text-[11px] tabular-nums text-muted-foreground" }, duration(seconds)), check.status === "fail" && check.url && /* @__PURE__ */ createElement2(
    WidgetButton,
    {
      "data-pull-check-log": "",
      onClick: () => {
        void readLog();
      },
      title: t2("pullRequests.detail.checkLog"),
      "aria-label": t2("pullRequests.detail.checkLog"),
      "aria-expanded": log !== null,
      icon: log?.kind === "loading" ? /* @__PURE__ */ createElement2(LoaderCircle, { className: "size-3.5 animate-spin" }) : /* @__PURE__ */ createElement2(ScrollText, { className: "size-3.5" })
    }
  ), forgeHref(check.url) && /* @__PURE__ */ createElement2(
    "a",
    {
      href: forgeHref(check.url),
      target: "_blank",
      rel: "noopener noreferrer",
      title: t2("pullRequests.detail.openCheck"),
      "aria-label": t2("pullRequests.detail.openCheck"),
      className: widgetButtonClass({ iconOnly: true })
    },
    /* @__PURE__ */ createElement2(ExternalLink, { className: "size-3.5" })
  )), log?.kind === "error" && /* @__PURE__ */ createElement2("p", { className: "text-[11.5px] text-red-600 dark:text-red-400" }, log.message), log?.kind === "ready" && /* @__PURE__ */ createElement2(Fragment2, null, /* @__PURE__ */ createElement2("pre", { "data-pull-check-tail": "", className: "scrollbar-thin max-h-72 overflow-auto whitespace-pre rounded-md bg-background/70 px-2 py-1.5 font-mono text-[11px] leading-[1.5]" }, log.log.tail || t2("pullRequests.detail.emptyLog")), log.log.truncated && /* @__PURE__ */ createElement2("p", { className: "text-[11px] text-muted-foreground" }, t2("pullRequests.detail.logCut"))));
}
function checksUnreadable(page) {
  return page.unreadable?.includes("statusCheckRollup") === true;
}
var CHECK_ORDER = { fail: 0, pending: 1, pass: 2, skipped: 3 };
function ChecksTab({ page, readLog }) {
  if (page.checks.length === 0) {
    return /* @__PURE__ */ createElement2("p", { className: "text-xs text-muted-foreground" }, t2(checksUnreadable(page) ? "pullRequests.detail.checksUnreadable" : "pullRequests.detail.noChecks"));
  }
  const sorted = [...page.checks].sort((a, b) => CHECK_ORDER[a.status] - CHECK_ORDER[b.status]);
  const counts = checkCounts(page.checks);
  return /* @__PURE__ */ createElement2("div", { className: "flex flex-col gap-2" }, /* @__PURE__ */ createElement2("p", { className: "text-[11.5px] tabular-nums text-muted-foreground" }, t2("pullRequests.detail.checksSummary", counts)), /* @__PURE__ */ createElement2("ul", { className: "flex flex-col gap-1" }, sorted.map((check, i) => /* @__PURE__ */ createElement2(CheckRow, { key: `${check.name}-${i}`, check, readLog }))), /* @__PURE__ */ createElement2(More, { count: page.checksMore, what: "checks" }));
}
function FilePatch({ patch, threads }) {
  const lines = patchBody(patch);
  const shown = lines.slice(0, FILE_LINES_SHOWN);
  const { at, unplaced } = placeThreads(shown, threads);
  return /* @__PURE__ */ createElement2("div", { className: "flex flex-col gap-1.5 px-2 pb-2" }, /* @__PURE__ */ createElement2("pre", { "data-pull-file-diff": "", className: "scrollbar-thin overflow-x-auto rounded-md bg-background/70 py-1.5 font-mono text-[11px] leading-[1.5]" }, /* @__PURE__ */ createElement2("div", { className: "w-max min-w-full" }, shown.map((line, i) => /* @__PURE__ */ createElement2("div", { key: i }, /* @__PURE__ */ createElement2("div", { className: cn2("whitespace-pre px-2", DIFF_LINE_CLASS[diffLineKind(line)]), "data-kind": diffLineKind(line) }, line || " "), at.get(i)?.map((thread, j) => (
    // The thread reads in the product's font: it is prose, not code.
    /* @__PURE__ */ createElement2("div", { key: j, "data-pull-inline-thread": "", className: "sticky left-0 my-1 ml-2 mr-2 flex max-w-[44rem] flex-col gap-1.5 whitespace-normal rounded-md bg-card px-3 py-2 font-sans text-foreground shadow-elev-1" }, /* @__PURE__ */ createElement2("div", { className: "flex items-center gap-1.5 text-[11px]" }, /* @__PURE__ */ createElement2(ThreadChips, { thread })), /* @__PURE__ */ createElement2(ThreadComments, { thread }))
  )))))), lines.length > FILE_LINES_SHOWN && /* @__PURE__ */ createElement2("p", { className: "text-[11px] text-muted-foreground" }, t2("pullRequests.detail.fileCut")), unplaced.length > 0 && /* @__PURE__ */ createElement2("ul", { className: "flex flex-col gap-1.5" }, unplaced.map((thread, i) => /* @__PURE__ */ createElement2(Thread, { key: i, thread, showPath: false }))));
}
function FilesTab({ page, readDiff }) {
  const [diff, setDiff] = useState({ kind: "idle" });
  const [open, setOpen] = useState(/* @__PURE__ */ new Set());
  const threadsByPath = useMemo(() => {
    const map = /* @__PURE__ */ new Map();
    for (const thread of page.threads) if (thread.path) map.set(thread.path, [...map.get(thread.path) ?? [], thread]);
    return map;
  }, [page.threads]);
  const toggle = (path) => {
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(path)) n.delete(path);
      else n.add(path);
      return n;
    });
    if (diff.kind !== "idle") return;
    setDiff({ kind: "loading" });
    void readDiff().then((out) => {
      if (!out.ok) {
        setDiff({ kind: "error", message: out.message });
        return;
      }
      const lines = out.value.diff.split("\n");
      const cut = lines.length > DIFF_LINES_SHOWN;
      setDiff({ kind: "ready", files: splitDiffByFile(cut ? lines.slice(0, DIFF_LINES_SHOWN).join("\n") : out.value.diff), truncated: out.value.truncated || cut });
    });
  };
  if (page.files.length === 0) return /* @__PURE__ */ createElement2("p", { className: "text-xs text-muted-foreground" }, t2("pullRequests.detail.noFiles"));
  return /* @__PURE__ */ createElement2("div", { className: "flex flex-col gap-2" }, /* @__PURE__ */ createElement2("p", { className: "text-[11.5px] tabular-nums text-muted-foreground" }, t2("pullRequests.detail.filesSummary", { files: page.changedFiles }), " ", /* @__PURE__ */ createElement2("span", { className: "text-emerald-700 dark:text-emerald-300" }, "+", page.additions), " ", /* @__PURE__ */ createElement2("span", { className: "text-red-700 dark:text-red-300" }, "−", page.deletions)), diff.kind === "error" && /* @__PURE__ */ createElement2("p", { className: "text-xs text-red-600 dark:text-red-400" }, diff.message), diff.kind === "ready" && diff.truncated && /* @__PURE__ */ createElement2("p", { className: NOTE }, t2("pullRequests.dialog.diffCut")), /* @__PURE__ */ createElement2("ul", { className: "flex flex-col gap-1.5" }, page.files.map((file) => {
    const isOpen = open.has(file.path);
    const threads = threadsByPath.get(file.path) ?? [];
    const patch = diff.kind === "ready" ? diff.files.get(file.path) : void 0;
    return /* @__PURE__ */ createElement2("li", { key: file.path, "data-pull-file": file.path, className: ISLAND }, /* @__PURE__ */ createElement2(
      "button",
      {
        type: "button",
        onClick: () => toggle(file.path),
        "aria-expanded": isOpen,
        className: "flex w-full min-w-0 items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-foreground/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      },
      /* @__PURE__ */ createElement2(ChevronRight, { className: cn2("size-3.5 shrink-0 text-muted-foreground transition-transform", isOpen && "rotate-90"), "aria-hidden": true }),
      /* @__PURE__ */ createElement2("span", { className: "min-w-0 flex-1 truncate font-mono text-[11.5px]", title: file.path }, file.path),
      threads.length > 0 && /* @__PURE__ */ createElement2("span", { className: cn2(CHIP, MUTED_CHIP), title: t2("pullRequests.detail.threadsTitle") }, t2("pullRequests.detail.fileThreads", { count: threads.length })),
      /* @__PURE__ */ createElement2("span", { className: "shrink-0 text-[11px] tabular-nums" }, /* @__PURE__ */ createElement2("span", { className: "text-emerald-700 dark:text-emerald-300" }, "+", file.additions), " ", /* @__PURE__ */ createElement2("span", { className: "text-red-700 dark:text-red-300" }, "−", file.deletions))
    ), isOpen && (diff.kind === "loading" || diff.kind === "idle" ? /* @__PURE__ */ createElement2("p", { className: "px-3 pb-2 text-[11.5px] text-muted-foreground" }, t2("pullRequests.loading")) : diff.kind === "ready" && patch !== void 0 ? /* @__PURE__ */ createElement2(FilePatch, { patch, threads }) : diff.kind === "ready" && /* @__PURE__ */ createElement2("p", { className: "px-3 pb-2 text-[11.5px] text-muted-foreground" }, t2("pullRequests.detail.noPatch"))));
  })), /* @__PURE__ */ createElement2(More, { count: page.filesMore, what: "files" }));
}
function SideRow({ label, children, data }) {
  return /* @__PURE__ */ createElement2("div", { "data-pull-side": data, className: "flex flex-col gap-1" }, /* @__PURE__ */ createElement2("dt", { className: "text-[11px] font-medium text-muted-foreground" }, label), /* @__PURE__ */ createElement2("dd", { className: "flex min-w-0 flex-wrap items-center gap-1 text-xs" }, children));
}
function People({ logins, more }) {
  return /* @__PURE__ */ createElement2(Fragment2, null, logins.map((login) => /* @__PURE__ */ createElement2("span", { key: login, className: "inline-flex min-w-0 items-center gap-1" }, /* @__PURE__ */ createElement2(Avatar, { login }), /* @__PURE__ */ createElement2("span", { className: "truncate" }, login))), more > 0 && /* @__PURE__ */ createElement2("span", { className: "tabular-nums text-muted-foreground" }, t2("pullRequests.detail.more.people", { count: more })));
}
function TimonLinks({ pull, onOpenJob, onOpenTodo }) {
  const links = pull.links;
  if (!links || !links.job_id && links.todos.length === 0) return null;
  return /* @__PURE__ */ createElement2("dl", { "data-pull-timon": "", className: cn2(ISLAND, "flex flex-col gap-3 px-3 py-2.5") }, links.job_id && /* @__PURE__ */ createElement2(SideRow, { label: t2("pullRequests.detail.job"), data: "job" }, /* @__PURE__ */ createElement2(
    "button",
    {
      type: "button",
      "data-pull-open-job": links.job_id,
      onClick: () => onOpenJob(links.job_id),
      className: "rounded-sm text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    },
    t2("pullRequests.showJob")
  )), links.todos.length > 0 && /* @__PURE__ */ createElement2(SideRow, { label: t2("landings.links.todo", { count: links.todos.length }), data: "todos" }, links.todos.map((todo) => /* @__PURE__ */ createElement2(
    "button",
    {
      key: todo.id,
      type: "button",
      "data-pull-open-todo": todo.id,
      onClick: () => onOpenTodo(todo.id),
      title: todo.text,
      className: "min-w-0 max-w-full truncate rounded-sm text-left text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    },
    todo.text
  ))));
}
function Metadata({ page, repo, timon }) {
  const hasMeta = page.reviewRequests.length + page.reviewRequestsMore + page.assignees.length + page.assigneesMore + page.labels.length + page.closingIssues.length > 0 || page.milestone !== null;
  return /* @__PURE__ */ createElement2(Fragment2, null, hasMeta && /* @__PURE__ */ createElement2("dl", { className: cn2(ISLAND, "flex flex-col gap-3 px-3 py-2.5") }, page.reviewRequests.length + page.reviewRequestsMore > 0 && /* @__PURE__ */ createElement2(SideRow, { label: t2("pullRequests.detail.reviewers"), data: "reviewers" }, /* @__PURE__ */ createElement2(People, { logins: page.reviewRequests, more: page.reviewRequestsMore })), page.assignees.length + page.assigneesMore > 0 && /* @__PURE__ */ createElement2(SideRow, { label: t2("pullRequests.detail.assignees"), data: "assignees" }, /* @__PURE__ */ createElement2(People, { logins: page.assignees, more: page.assigneesMore })), page.labels.length > 0 && /* @__PURE__ */ createElement2(SideRow, { label: t2("pullRequests.detail.labels"), data: "labels" }, page.labels.map((label) => /* @__PURE__ */ createElement2(LabelChip, { key: label.name, label }))), page.milestone && /* @__PURE__ */ createElement2(SideRow, { label: t2("pullRequests.detail.milestone"), data: "milestone" }, /* @__PURE__ */ createElement2(ForgeLink, { href: page.milestone.url }, page.milestone.title)), page.closingIssues.length > 0 && /* @__PURE__ */ createElement2(SideRow, { label: t2("pullRequests.detail.issues"), data: "issues" }, page.closingIssues.map((issue) => {
    const same = issue.repo !== null && repo !== null && issue.repo.toLowerCase() === repo.toLowerCase();
    const text = same || issue.repo === null ? `#${issue.number}` : `${issue.repo}#${issue.number}`;
    return /* @__PURE__ */ createElement2(ForgeLink, { key: text, href: issue.url, className: "tabular-nums text-primary" }, text);
  }))), timon);
}
function SideColumn({ card, children }) {
  return /* @__PURE__ */ createElement2("div", { "data-pull-side-column": "", className: "col-start-2 row-start-2 flex min-h-0 flex-col gap-3" }, /* @__PURE__ */ createElement2("div", { className: "shrink-0" }, card), /* @__PURE__ */ createElement2("div", { "data-pull-side-rows": "", className: "scrollbar-none flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto" }, children));
}
function useNarrow(el, px) {
  const [narrow, setNarrow] = useState(false);
  useLayoutEffect(() => {
    if (!el) return;
    const measure = (width) => setNarrow(width > 0 && width < px);
    measure(el.getBoundingClientRect().width);
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) measure(entry.contentRect.width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [el, px]);
  return narrow;
}
function ProductPullRequestDialog() {
  const host = usePullRequestDialog();
  if (!host) return null;
  return /* @__PURE__ */ createElement2(PullRequestWindow, { host });
}
function PullRequestWindow({ host }) {
  const { repo, pull, actions, load, refreshing, refresh, run: onAction, close: onClose, openJob: onOpenJob, openTodo: onOpenTodo } = host;
  const [tab, setTab] = useState("conversation");
  const [body, setBody] = useState(null);
  const narrow = useNarrow(body, NARROW_WINDOW_PX);
  const page = load.kind === "ready" ? load.page : null;
  const state = stateOf(page ?? { state: "open", isDraft: pull.isDraft });
  const StateIcon = STATE_ICON[state];
  const author = page?.author ?? pull.author;
  const statusCard = (across) => /* @__PURE__ */ createElement2(
    StatusCard,
    {
      load,
      pull,
      actions,
      onAction,
      onShowChecks: () => setTab("checks"),
      onRetry: () => {
        void refresh();
      },
      across
    }
  );
  const metadata = (shown) => /* @__PURE__ */ createElement2(Metadata, { page: shown, repo, timon: /* @__PURE__ */ createElement2(TimonLinks, { pull, onOpenJob, onOpenTodo }) });
  const head = page ? page.isCrossRepository && page.headOwner ? `${page.headOwner}:${page.headRef}` : page.headRef : null;
  return /* @__PURE__ */ createElement2(AvatarsContext.Provider, { value: page?.avatars }, /* @__PURE__ */ createElement2(Dialog, { open: true, onOpenChange: (o) => {
    if (!o) onClose();
  } }, /* @__PURE__ */ createElement2(DialogContent, { hideClose: true, "data-pull-dialog": pull.number, className: "flex h-[min(88vh,52rem)] max-w-[1000px] flex-col gap-3 overflow-hidden" }, /* @__PURE__ */ createElement2("div", { className: "flex min-w-0 items-start gap-2" }, /* @__PURE__ */ createElement2(DialogTitle, { className: "flex min-w-0 flex-1 items-start gap-2 text-sm leading-5" }, /* @__PURE__ */ createElement2(StateIcon, { className: cn2("mt-0.5 size-4 shrink-0", state === "open" ? "text-emerald-600 dark:text-emerald-400" : state === "merged" ? "text-violet-600 dark:text-violet-400" : state === "closed" ? "text-red-600 dark:text-red-400" : "text-muted-foreground"), "aria-hidden": true }), /* @__PURE__ */ createElement2("span", { "data-pull-title": "", className: "line-clamp-2 min-w-0 break-words", title: page?.title ?? pull.title }, page?.title ?? pull.title), /* @__PURE__ */ createElement2("span", { className: "shrink-0 font-normal tabular-nums text-muted-foreground" }, "#", pull.number)), /* @__PURE__ */ createElement2("div", { "data-pull-header-tools": "", className: "-mt-0.5 flex shrink-0 items-center" }, /* @__PURE__ */ createElement2("span", { className: "flex items-center gap-0.5" }, /* @__PURE__ */ createElement2(
    WidgetButton,
    {
      "data-pull-refresh": "",
      onClick: () => {
        void refresh();
      },
      disabled: refreshing || load.kind === "loading",
      title: t2("pullRequests.detail.refresh"),
      "aria-label": t2("pullRequests.detail.refresh"),
      icon: /* @__PURE__ */ createElement2(RefreshCw, { className: cn2("size-3.5", refreshing && "animate-spin") })
    }
  ), forgeHref(pull.url) && /* @__PURE__ */ createElement2(
    "a",
    {
      href: forgeHref(pull.url),
      target: "_blank",
      rel: "noopener noreferrer",
      "data-pull-forge": "",
      title: t2("pullRequests.openOnForge"),
      "aria-label": t2("pullRequests.openOnForge"),
      className: widgetButtonClass({ iconOnly: true })
    },
    /* @__PURE__ */ createElement2(ExternalLink, { className: "size-3.5" })
  ), /* @__PURE__ */ createElement2(Dropdown2.Root, { modal: false }, /* @__PURE__ */ createElement2(Dropdown2.Trigger, { asChild: true }, /* @__PURE__ */ createElement2("button", { type: "button", "data-pull-dialog-menu": "", title: t2("pullRequests.more"), "aria-label": t2("pullRequests.more"), className: widgetButtonClass({ iconOnly: true }) }, /* @__PURE__ */ createElement2(Ellipsis, { className: "size-3.5" }))), /* @__PURE__ */ createElement2(Dropdown2.Portal, null, /* @__PURE__ */ createElement2(Dropdown2.Content, { sideOffset: 6, align: "end", className: "z-[60] min-w-44 rounded-lg border border-border bg-popover p-1 text-xs text-popover-foreground shadow-elev-2" }, /* @__PURE__ */ createElement2(NativeViewCover, null), /* @__PURE__ */ createElement2(PullActionMenuItems, { actions: actions.overflow, onRun: onAction }), /* @__PURE__ */ createElement2(PullLinkItems, { pull, onOpenJob, onOpenTodo })))), /* @__PURE__ */ createElement2(DialogClose, { asChild: true }, /* @__PURE__ */ createElement2("button", { type: "button", "data-pull-close": "", title: t2("common.close"), "aria-label": t2("common.close"), className: widgetButtonClass({ iconOnly: true }) }, /* @__PURE__ */ createElement2(X, { className: "size-3.5" })))))), /* @__PURE__ */ createElement2(DialogDescription, { className: "sr-only" }, t2("pullRequests.detail.description")), /* @__PURE__ */ createElement2("div", { "data-pull-header": "", className: "flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-muted-foreground" }, /* @__PURE__ */ createElement2("span", { "data-pull-state": state, className: cn2(CHIP, STATE_TONE[state]) }, t2(`pullRequests.detail.state.${state}`)), /* @__PURE__ */ createElement2("span", { className: "inline-flex min-w-0 items-center gap-1.5" }, /* @__PURE__ */ createElement2(Avatar, { login: author }), /* @__PURE__ */ createElement2("span", { className: "font-medium text-foreground/90" }, author ?? t2("pullRequests.deletedAuthor"))), page && head && /* @__PURE__ */ createElement2("span", { className: "min-w-0 truncate", title: `${head} → ${page.baseRef}` }, t2("pullRequests.detail.branches", { commits: page.commits.length + page.commitsMore, base: page.baseRef, head })), page?.createdAt && /* @__PURE__ */ createElement2("span", null, t2("pullRequests.detail.opened"), " ", /* @__PURE__ */ createElement2(When, { iso: page.createdAt }))), /* @__PURE__ */ createElement2(
    "div",
    {
      ref: setBody,
      "data-pull-body-layout": narrow ? "narrow" : "wide",
      className: cn2("min-h-0 flex-1", narrow ? "flex flex-col gap-3" : "grid grid-cols-[minmax(0,1fr)_16rem] grid-rows-[auto_minmax(0,1fr)] gap-x-3 gap-y-2")
    },
    narrow && /* @__PURE__ */ createElement2("div", { className: "shrink-0" }, statusCard(true)),
    page ? /* @__PURE__ */ createElement2(Tabs, { value: tab, onValueChange: setTab, className: narrow ? "flex min-h-0 min-w-0 flex-1 flex-col gap-2" : "contents" }, /* @__PURE__ */ createElement2(TabsList, { className: cn2(TAB_BAR, "col-start-1 row-start-1 self-start justify-self-start") }, /* @__PURE__ */ createElement2(TabsTrigger, { value: "conversation", "data-pull-tab": "conversation", className: "text-xs" }, t2("pullRequests.detail.tab.conversation"), /* @__PURE__ */ createElement2("span", { className: "ml-1.5 tabular-nums text-muted-foreground" }, page.timeline.filter(isPageText).length + page.timelineMore)), /* @__PURE__ */ createElement2(TabsTrigger, { value: "commits", "data-pull-tab": "commits", className: "text-xs" }, t2("pullRequests.detail.tab.commits"), /* @__PURE__ */ createElement2("span", { className: "ml-1.5 tabular-nums text-muted-foreground" }, page.commits.length + page.commitsMore)), /* @__PURE__ */ createElement2(TabsTrigger, { value: "checks", "data-pull-tab": "checks", className: "text-xs" }, t2("pullRequests.detail.tab.checks"), /* @__PURE__ */ createElement2("span", { className: "ml-1.5 tabular-nums text-muted-foreground" }, page.checks.length + page.checksMore)), /* @__PURE__ */ createElement2(TabsTrigger, { value: "files", "data-pull-tab": "files", className: "text-xs" }, t2("pullRequests.detail.tab.files"), /* @__PURE__ */ createElement2("span", { className: "ml-1.5 tabular-nums text-muted-foreground" }, page.changedFiles))), /* @__PURE__ */ createElement2(TabsContent, { value: "conversation", className: tabPanel(narrow) }, /* @__PURE__ */ createElement2(ConversationTab, { page, end: narrow ? metadata(page) : null })), /* @__PURE__ */ createElement2(TabsContent, { value: "commits", className: tabPanel(narrow) }, /* @__PURE__ */ createElement2(CommitsTab, { page })), /* @__PURE__ */ createElement2(TabsContent, { value: "checks", className: tabPanel(narrow) }, /* @__PURE__ */ createElement2(ChecksTab, { page, readLog: host.readCheckLog })), /* @__PURE__ */ createElement2(TabsContent, { value: "files", className: tabPanel(narrow) }, /* @__PURE__ */ createElement2(FilesTab, { page, readDiff: host.readDiff }))) : /* @__PURE__ */ createElement2("div", { "aria-hidden": true, className: narrow ? "min-h-0 flex-1" : cn2(TAB_BAR, "col-start-1 row-start-1") }),
    !narrow && /* @__PURE__ */ createElement2(SideColumn, { card: statusCard(false) }, page && metadata(page))
  ))));
}

export {
  PullActionMenuItems,
  PullLinkItems,
  getPullRequestPage,
  getCheckLog,
  getPullRequestDiff,
  pullAuthors,
  filterByAuthor,
  reviewBadge,
  anyReviewRunning,
  branchChip,
  branchLock,
  shouldReadPulls,
  HIDDEN_PULLS_CHECK_MS,
  canReadPulls,
  lastPullList,
  keepPullList,
  notePullsTried,
  pullsCheckedAt,
  forgetPullList,
  pullRequestActions,
  pullMenuActions,
  NARROW_WINDOW_PX,
  ProductPullRequestDialog
};
