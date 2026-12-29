import {
  LocalLandingEmpty,
  landsLocally,
  useLandingMode
} from "/api/ui/plugin-bundles/kanban/client-chunk-EUA3D2SS.js";
import {
  discardConflict,
  getConflict,
  prepareConflict,
  proposeAskContributor,
  proposeBranchUpdate,
  proposeResolution,
  resolveFile,
  suggestResolution
} from "/api/ui/plugin-bundles/kanban/client-chunk-E5FJKOHE.js";
import {
  ConflictDialogContext,
  ProductConflictDialog
} from "/api/ui/plugin-bundles/kanban/client-chunk-KDP3FGT3.js";
import "/api/ui/plugin-bundles/kanban/client-chunk-FHWO3QYH.js";
import {
  onIntegrationChanged
} from "/api/ui/plugin-bundles/kanban/client-chunk-2DJRN5I4.js";
import {
  HIDDEN_PULLS_CHECK_MS,
  ProductPullRequestDialog,
  PullActionMenuItems,
  PullLinkItems,
  anyReviewRunning,
  branchChip,
  branchLock,
  canReadPulls,
  filterByAuthor,
  forgetPullList,
  getCheckLog,
  getPullRequestDiff,
  getPullRequestPage,
  keepPullList,
  lastPullList,
  notePullsTried,
  pullAuthors,
  pullMenuActions,
  pullRequestActions,
  pullsCheckedAt,
  reviewBadge,
  shouldReadPulls
} from "/api/ui/plugin-bundles/kanban/client-chunk-LLW5KJ6Z.js";
import "/api/ui/plugin-bundles/kanban/client-chunk-XCT667DP.js";
import "/api/ui/plugin-bundles/kanban/client-chunk-QIOVRIUR.js";
import {
  PublishDialog
} from "/api/ui/plugin-bundles/kanban/client-chunk-XCQNBKGX.js";
import "/api/ui/plugin-bundles/kanban/client-chunk-N2ICLENY.js";
import {
  JobDialog
} from "/api/ui/plugin-bundles/kanban/client-chunk-7NBBS6YU.js";
import {
  DIFF_LINE_CLASS
} from "/api/ui/plugin-bundles/kanban/client-chunk-UALQXE7V.js";
import {
  useLandingChanges,
  useLandingFallbackPoll
} from "/api/ui/plugin-bundles/kanban/client-chunk-XSAZZMXI.js";
import {
  ProposalChip,
  useForgeProposals
} from "/api/ui/plugin-bundles/kanban/client-chunk-LAFDJLG4.js";
import {
  projectAccount,
  proposalsForPull,
  waitingCount
} from "/api/ui/plugin-bundles/kanban/client-chunk-FPVXZCKS.js";
import {
  diffLineKind,
  getLanding
} from "/api/ui/plugin-bundles/kanban/client-chunk-AJ6I3JEB.js";
import "/api/ui/plugin-bundles/kanban/client-chunk-TN5ISWK5.js";
import {
  Copy,
  Ellipsis,
  GitPullRequest,
  LoaderCircle,
  ScanSearch
} from "/api/ui/plugin-bundles/kanban/client-chunk-D7X7F4J5.js";

// src/pull-requests-widget.tsx
import { createElement as createElement3, Fragment, useCallback as useCallback3, useEffect as useEffect3, useMemo as useMemo3, useRef, useState as useState3 } from "react";
import {
  copyToClipboard,
  Dropdown,
  sharedGet,
  StackProjectPicker,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  toast as toast2,
  useStackProject,
  WIDGET_SELECT,
  WidgetButton,
  widgetButtonClass
} from "@timon/system";
import {
  apiErrorMessage,
  cn,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  HUD_SURFACE,
  NativeViewCover,
  t as t2,
  Tile,
  useTodoOpener,
  useWidgetAttention,
  useWidgetCount,
  useWidgetInFront
} from "@timon/ui";

// src/conflict-dialog.tsx
import { createElement, useCallback, useEffect, useMemo, useState } from "react";
import { CONFLICT_DIALOG_SLOT, SlotSingle, toast, useSlotEntries } from "@timon/system";
import { t } from "@timon/ui";
function without(map, path) {
  const next = { ...map };
  delete next[path];
  return next;
}
function ConflictDialog({ project, pull, onClose, onPublish }) {
  const [load, setLoad] = useState({ kind: "loading" });
  const [conflict, setConflict] = useState(null);
  const [diff, setDiff] = useState(null);
  const [account, setAccount] = useState(null);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const [suggestions, setSuggestions] = useState({});
  useEffect(() => {
    let alive = true;
    void (async () => {
      const [prepared, acc] = await Promise.all([prepareConflict(project, pull.number), projectAccount(project)]);
      if (!alive) return;
      setAccount(acc);
      if (!prepared.ok) {
        setLoad({ kind: "error", message: prepared.message });
        return;
      }
      setConflict(prepared.value);
      if (prepared.value.state === "proposed") {
        const read = await getConflict(project, prepared.value.id);
        if (!alive) return;
        if (read.ok) {
          setConflict(read.value.conflict);
          setDiff(read.value.diff);
        }
      }
      setLoad({ kind: "ready" });
    })();
    return () => {
      alive = false;
    };
  }, [project, pull.number]);
  const run = useCallback(async (what, step) => {
    setBusy(what);
    setError(null);
    const out = await step();
    setBusy(null);
    if (!out.ok) {
      setError(out.message);
      return null;
    }
    return out.value;
  }, []);
  const value = useMemo(() => ({
    project,
    pull,
    load,
    conflict,
    diff,
    account,
    busy,
    error,
    suggestions,
    resolve: async (path, resolution) => {
      if (!conflict) return false;
      const view = await run({ what: "file", path }, () => resolveFile(project, conflict.id, path, resolution));
      if (!view) return false;
      setConflict(view);
      setSuggestions((m) => without(m, path));
      return true;
    },
    suggest: async (path) => {
      if (!conflict) return false;
      const text = await run({ what: "suggest", path }, () => suggestResolution(project, conflict.id, path));
      if (text === null) return false;
      setSuggestions((m) => ({ ...m, [path]: text }));
      return true;
    },
    ignoreSuggestion: (path) => setSuggestions((m) => without(m, path)),
    propose: async () => {
      if (!conflict) return false;
      const out = await run({ what: "propose" }, () => proposeResolution(project, conflict.id));
      if (!out) return false;
      setConflict(out.conflict);
      setDiff(out.diff);
      return true;
    },
    discard: async () => {
      if (!conflict) {
        onClose();
        return true;
      }
      const state = await run({ what: "discard" }, () => discardConflict(project, conflict.id));
      if (state === null) return false;
      toast.success(t("forgeConflict.discarded"));
      onClose();
      return true;
    },
    publish: () => {
      if (conflict?.proposal_id) onPublish(conflict.proposal_id);
    },
    close: onClose
  }), [project, pull, load, conflict, diff, account, busy, error, suggestions, run, onClose, onPublish]);
  const occupant = useSlotEntries(CONFLICT_DIALOG_SLOT)[0];
  return /* @__PURE__ */ createElement(ConflictDialogContext.Provider, { value }, occupant && !occupant.fallback ? /* @__PURE__ */ createElement(SlotSingle, { name: CONFLICT_DIALOG_SLOT }) : /* @__PURE__ */ createElement(ProductConflictDialog, null));
}

// src/pull-request-dialog.tsx
import { createElement as createElement2, useCallback as useCallback2, useEffect as useEffect2, useMemo as useMemo2, useState as useState2 } from "react";
import {
  PULL_REQUEST_DIALOG_SLOT,
  PullRequestDialogContext,
  SlotSingle as SlotSingle2,
  useSlotEntries as useSlotEntries2
} from "@timon/system";
function PullRequestDialog({ project, repo, pull, actions, onAction, onOpenJob, onOpenTodo, onClose }) {
  const [load, setLoad] = useState2({ kind: "loading" });
  const [refreshing, setRefreshing] = useState2(false);
  useEffect2(() => {
    let alive = true;
    setLoad({ kind: "loading" });
    void getPullRequestPage(project, pull.number, pull.updatedAt ? { updated: pull.updatedAt } : {}).then((out) => {
      if (!alive) return;
      setLoad(out.ok ? { kind: "ready", page: out.value } : { kind: "error", message: out.message });
    });
    return () => {
      alive = false;
    };
  }, [project, pull.number, pull.updatedAt]);
  const refresh = useCallback2(async () => {
    setRefreshing(true);
    const out = await getPullRequestPage(project, pull.number, { fresh: true });
    setRefreshing(false);
    setLoad(out.ok ? { kind: "ready", page: out.value } : { kind: "error", message: out.message });
  }, [project, pull.number]);
  const value = useMemo2(() => ({
    project,
    repo,
    pull,
    load,
    refreshing,
    refresh,
    actions,
    run: onAction,
    readCheckLog: (checkUrl) => getCheckLog(project, pull.number, checkUrl),
    readDiff: () => getPullRequestDiff(project, pull.number),
    close: onClose,
    openJob: onOpenJob,
    openTodo: onOpenTodo
  }), [project, repo, pull, load, refreshing, refresh, actions, onAction, onClose, onOpenJob, onOpenTodo]);
  const occupant = useSlotEntries2(PULL_REQUEST_DIALOG_SLOT)[0];
  return /* @__PURE__ */ createElement2(PullRequestDialogContext.Provider, { value }, occupant && !occupant.fallback ? /* @__PURE__ */ createElement2(SlotSingle2, { name: PULL_REQUEST_DIALOG_SLOT }) : /* @__PURE__ */ createElement2(ProductPullRequestDialog, null));
}

// src/pull-requests-widget.tsx
var RUNNING_POLL_MS = 15e3;
var DIFF_LINES_SHOWN = 3e3;
var projectPath = (slug) => `/api/ui/projects/${encodeURIComponent(slug)}/pull-requests`;
function PullRequestsWidget({ handle, className }) {
  const project = useStackProject();
  const slug = project.slug;
  const [load, setLoad] = useState3({ kind: "idle" });
  const [author, setAuthor] = useState3(null);
  const [preparing, setPreparing] = useState3(null);
  const [draft, setDraft] = useState3(null);
  const [diff, setDiff] = useState3({ number: 0, kind: "loading" });
  const [report, setReport] = useState3(null);
  const [job, setJob] = useState3(null);
  const { openTodo, todoModal } = useTodoOpener();
  const closeJob = useCallback3(() => setJob(null), []);
  const proposals = useForgeProposals(useMemo3(() => slug ? [slug] : [], [slug]));
  const [publishing, setPublishing] = useState3(null);
  const [resolving, setResolving] = useState3(null);
  const [branchBusy, setBranchBusy] = useState3(null);
  const [detail, setDetail] = useState3(null);
  const prepareWrite = async (pull, work) => {
    if (!slug) return;
    const [step, failure] = work === "updateBranch" ? [proposeBranchUpdate, t2("pullRequests.updateBranchError")] : [proposeAskContributor, t2("pullRequests.askContributorError")];
    setBranchBusy({ number: pull.number, work });
    const out = await step(slug, pull.number);
    setBranchBusy(null);
    if (!out.ok) {
      toast2.error(failure, { description: out.message });
      return;
    }
    proposals.reload();
    setDetail(null);
    setPublishing({ proposal: out.value });
  };
  const openJob = async (id) => {
    const out = await getLanding(id);
    if (out.ok) setJob(out.value);
    else toast2.error(out.message);
  };
  const front = useWidgetInFront();
  const frontNow = useRef(front);
  frontNow.current = front;
  const landingMode = useLandingMode(slug);
  const modeNow = useRef(landingMode);
  modeNow.current = landingMode;
  const reload = useCallback3(async (quiet = false) => {
    if (!slug) {
      setLoad({ kind: "idle" });
      return;
    }
    if (!canReadPulls(modeNow.current, frontNow.current)) return;
    if (!quiet) setLoad({ kind: "loading" });
    try {
      const res = await sharedGet(projectPath(slug));
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notePullsTried(slug);
        setLoad({ kind: "error", message: apiErrorMessage(json, { status: res.status }) });
        return;
      }
      keepPullList(slug, json);
      setLoad({ kind: "ready", list: json });
    } catch (err) {
      notePullsTried(slug);
      setLoad({ kind: "error", message: err.message });
    }
  }, [slug]);
  useEffect3(() => {
    setAuthor(null);
  }, [slug]);
  useEffect3(() => {
    if (slug && landsLocally(landingMode)) {
      forgetPullList(slug);
      setLoad({ kind: "idle" });
      return;
    }
    const known = slug ? lastPullList(slug) : void 0;
    setLoad(known ? { kind: "ready", list: known.list } : { kind: "idle" });
    if (shouldReadPulls(frontNow.current, slug ? pullsCheckedAt(slug) : null, Date.now())) void reload(!!known);
  }, [reload, slug, landingMode]);
  const wasFront = useRef(front);
  useEffect3(() => {
    if (front && !wasFront.current) void reload(true);
    wasFront.current = front;
  }, [front, reload]);
  const hiddenReads = canReadPulls(landingMode, false);
  useEffect3(() => {
    if (front || !slug || !hiddenReads) return;
    const timer = setInterval(() => {
      if (shouldReadPulls(false, pullsCheckedAt(slug), Date.now())) void reload(true);
    }, HIDDEN_PULLS_CHECK_MS);
    return () => clearInterval(timer);
  }, [front, slug, hiddenReads, reload]);
  useLandingChanges(() => {
    void reload(true);
  }, useCallback3(
    (change) => change.project === slug && change.changed.some((c) => c === "state" || c === "pull_request"),
    [slug]
  ), slug);
  useLandingFallbackPoll(() => {
    if (frontNow.current) void reload(true);
  });
  useEffect3(() => slug ? onIntegrationChanged(slug, () => {
    forgetPullList(slug);
  }) : void 0, [slug]);
  const pulls = load.kind === "ready" ? load.list.pulls : [];
  const running = anyReviewRunning(pulls);
  useEffect3(() => {
    if (!running || !front) return;
    const timer = setInterval(() => {
      void reload(true);
    }, RUNNING_POLL_MS);
    return () => clearInterval(timer);
  }, [running, front, reload]);
  const authors = useMemo3(() => pullAuthors(pulls), [pulls]);
  const shown = useMemo3(() => filterByAuthor(pulls, author), [pulls, author]);
  const countOnTab = useWidgetCount(load.kind === "ready" ? shown.length : null);
  const repo = load.kind === "ready" ? load.list.repo : null;
  const waiting = useMemo3(
    () => repo ? waitingCount(pulls.map((pull) => proposalsForPull(proposals.pending, repo, pull))) : 0,
    [repo, pulls, proposals.pending]
  );
  useWidgetAttention(waiting > 0 ? t2("forgePublish.tabWaiting", { count: waiting }) : null);
  const prepare = async (pull) => {
    if (!slug) return;
    setPreparing(pull.number);
    try {
      const res = await fetch(`${projectPath(slug)}/${pull.number}/review`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{}"
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.brief) {
        toast2.error(t2("pullRequests.briefError"), { description: apiErrorMessage(json, { status: res.status }) });
        return;
      }
      setDiff({ number: pull.number, kind: "loading" });
      setDetail(null);
      setDraft({ number: pull.number, title: pull.title, brief: json.brief });
      void readDiff(slug, pull.number);
    } catch (err) {
      toast2.error(t2("pullRequests.briefError"), { description: err.message });
    } finally {
      setPreparing(null);
    }
  };
  const readDiff = async (project2, number) => {
    const show = (next) => setDiff((current) => current.number === number ? next : current);
    try {
      const res = await fetch(`${projectPath(project2)}/${number}/diff`, { cache: "no-store" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || typeof json.diff !== "string") {
        show({ number, kind: "error", message: apiErrorMessage(json, { status: res.status }) });
        return;
      }
      show({ number, kind: "ready", diff: json.diff, truncated: json.truncated === true });
    } catch (err) {
      show({ number, kind: "error", message: err.message });
    }
  };
  const copyBrief = async () => {
    if (!draft) return;
    if (await copyToClipboard(draft.brief)) toast2.success(t2("pullRequests.dialog.copied"));
    else toast2.error(t2("pullRequests.dialog.copyFailed"));
  };
  const workOn = (pull) => ({
    branch: branchBusy?.number === pull.number ? branchBusy.work : null,
    preparing: preparing === pull.number
  });
  const run = (pull, id) => {
    const opens = (fn) => {
      setDetail(null);
      fn();
    };
    switch (id) {
      case "review":
        void prepare(pull);
        return;
      case "updateBranch":
      case "askContributor":
        void prepareWrite(pull, id);
        return;
      case "report":
        opens(() => setReport(pull));
        return;
      case "resolveConflict":
        opens(() => setResolving(pull));
        return;
      case "comment":
        opens(() => setPublishing({ target: { type: "pull", number: pull.number, url: pull.url, repo } }));
        return;
      case "forge":
        window.open(pull.url, "_blank", "noopener,noreferrer");
        return;
    }
  };
  const projectPicker = /* @__PURE__ */ createElement3(StackProjectPicker, { project, none: t2("pullRequests.noProjectOption"), label: t2("pullRequests.selectProject") });
  const authorFilter = authors.length > 1 ? /* @__PURE__ */ createElement3(
    "select",
    {
      "data-pull-author-filter": "",
      value: author ?? "",
      "aria-label": t2("pullRequests.filterAuthor"),
      onChange: (e) => setAuthor(e.target.value || null),
      className: cn(WIDGET_SELECT, "max-w-[8rem]")
    },
    /* @__PURE__ */ createElement3("option", { value: "" }, t2("pullRequests.allAuthors")),
    authors.map((a) => /* @__PURE__ */ createElement3("option", { key: a, value: a }, a))
  ) : null;
  return /* @__PURE__ */ createElement3(
    Tile,
    {
      title: t2("pullRequests.title"),
      subtitle: load.kind === "ready" && !countOnTab ? String(shown.length) : void 0,
      className: cn(HUD_SURFACE, className),
      bodyClassName: "px-1.5 pb-3 pt-1",
      actions: /* @__PURE__ */ createElement3(Fragment, null, authorFilter, projectPicker, handle)
    },
    !slug ? /* @__PURE__ */ createElement3(Empty, { text: t2("pullRequests.chooseProject") }) : landsLocally(landingMode) ? /* @__PURE__ */ createElement3(LocalLandingEmpty, { project: slug }) : load.kind === "loading" || load.kind === "idle" ? /* @__PURE__ */ createElement3(Empty, { text: t2("pullRequests.loading") }) : load.kind === "error" ? /* @__PURE__ */ createElement3(Empty, { text: load.message }) : shown.length === 0 ? /* @__PURE__ */ createElement3(Empty, { text: author ? t2("pullRequests.emptyAuthor") : t2("pullRequests.empty") }) : /* @__PURE__ */ createElement3("ul", { className: "flex flex-col gap-1" }, shown.map((pull) => /* @__PURE__ */ createElement3(
      PullRow,
      {
        key: pull.number,
        pull,
        preparing: preparing === pull.number,
        branchBusy: branchBusy?.number === pull.number,
        proposals: load.kind === "ready" ? proposalsForPull(proposals.pending, load.list.repo, pull) : [],
        onOpenProposal: (proposal) => setPublishing({ proposal }),
        onOpen: () => setDetail(pull),
        onReview: () => void prepare(pull),
        menu: /* @__PURE__ */ createElement3(
          PullMenuItems,
          {
            pull,
            actions: pullMenuActions(pullRequestActions(pull, workOn(pull))).filter((a) => a.id !== "review"),
            onRun: (id) => run(pull, id),
            onOpenJob: (id) => {
              void openJob(id);
            },
            onOpenTodo: openTodo
          }
        )
      }
    ))),
    detail && slug && /* @__PURE__ */ createElement3(
      PullRequestDialog,
      {
        key: detail.number,
        project: slug,
        repo,
        pull: detail,
        onClose: () => setDetail(null),
        onOpenJob: (id) => {
          setDetail(null);
          void openJob(id);
        },
        onOpenTodo: (id) => {
          setDetail(null);
          openTodo(id);
        },
        actions: pullRequestActions(detail, workOn(detail)),
        onAction: (id) => run(detail, id)
      }
    ),
    draft && /* @__PURE__ */ createElement3(Dialog, { open: true, onOpenChange: (open) => {
      if (!open) setDraft(null);
    } }, /* @__PURE__ */ createElement3(DialogContent, { className: "max-w-3xl" }, /* @__PURE__ */ createElement3(DialogTitle, { className: "text-sm" }, t2("pullRequests.dialog.title", { number: draft.number })), /* @__PURE__ */ createElement3(DialogDescription, { "data-pull-brief-description": "", className: "text-xs text-muted-foreground" }, t2("pullRequests.dialog.description")), /* @__PURE__ */ createElement3(Tabs, { defaultValue: "brief", className: "flex min-h-0 min-w-0 flex-col gap-2" }, /* @__PURE__ */ createElement3(TabsList, { className: "h-8 self-start" }, /* @__PURE__ */ createElement3(TabsTrigger, { value: "brief", className: "text-xs" }, t2("pullRequests.dialog.tabBrief")), /* @__PURE__ */ createElement3(TabsTrigger, { value: "diff", "data-pull-diff-tab": "", className: "text-xs" }, t2("pullRequests.dialog.tabDiff"))), /* @__PURE__ */ createElement3(TabsContent, { value: "brief", className: "mt-0 min-w-0" }, /* @__PURE__ */ createElement3("div", { "data-pull-brief": "", className: "scrollbar-thin max-h-[55vh] overflow-y-auto whitespace-pre-wrap break-words rounded-lg bg-muted/40 p-3 text-[12px] leading-relaxed text-foreground" }, draft.brief)), /* @__PURE__ */ createElement3(TabsContent, { value: "diff", className: "mt-0 min-w-0" }, /* @__PURE__ */ createElement3(DiffView, { load: diff }))), /* @__PURE__ */ createElement3("div", { className: "flex justify-end gap-2" }, /* @__PURE__ */ createElement3(WidgetButton, { onClick: () => setDraft(null), label: t2("pullRequests.dialog.close") }), /* @__PURE__ */ createElement3(WidgetButton, { primary: true, "data-pull-copy": "", onClick: () => void copyBrief(), icon: /* @__PURE__ */ createElement3(Copy, { className: "size-3" }), label: t2("pullRequests.dialog.copy") })))),
    job && /* @__PURE__ */ createElement3(JobDialog, { landing: job, onClose: closeJob, openTodo }),
    todoModal,
    publishing && slug && /* @__PURE__ */ createElement3(
      PublishDialog,
      {
        key: publishing.proposal?.id ?? publishing.proposalId ?? `new:${publishing.target?.number}`,
        project: slug,
        ...publishing.proposal ? { proposal: publishing.proposal } : {},
        ...publishing.proposalId ? { proposalId: publishing.proposalId } : {},
        ...publishing.target ? { target: publishing.target } : {},
        onClose: () => setPublishing(null),
        onChange: () => {
          proposals.reload();
          void reload(true);
        }
      }
    ),
    resolving && slug && /* @__PURE__ */ createElement3(
      ConflictDialog,
      {
        key: resolving.number,
        project: slug,
        pull: { number: resolving.number, title: resolving.title },
        onClose: () => {
          setResolving(null);
          proposals.reload();
        },
        onPublish: (proposalId) => {
          setResolving(null);
          proposals.reload();
          setPublishing({ proposalId });
        }
      }
    ),
    report?.review?.report && /* @__PURE__ */ createElement3(Dialog, { open: true, onOpenChange: (open) => {
      if (!open) setReport(null);
    } }, /* @__PURE__ */ createElement3(DialogContent, { className: "max-w-2xl" }, /* @__PURE__ */ createElement3(DialogTitle, { className: "text-sm" }, t2("pullRequests.report.title", { number: report.number })), /* @__PURE__ */ createElement3(DialogDescription, { className: "sr-only" }, report.title), /* @__PURE__ */ createElement3("div", { className: "scrollbar-thin max-h-[60vh] overflow-y-auto whitespace-pre-wrap break-words rounded-lg bg-muted/40 p-3 text-[12.5px] leading-relaxed text-foreground" }, report.review.report)))
  );
}
function DiffView({ load }) {
  if (load.kind === "loading") return /* @__PURE__ */ createElement3("p", { className: "text-xs text-muted-foreground" }, t2("pullRequests.loading"));
  if (load.kind === "error") return /* @__PURE__ */ createElement3("p", { className: "text-xs text-red-600 dark:text-red-400" }, load.message);
  if (!load.diff.trim()) return /* @__PURE__ */ createElement3("p", { className: "text-xs text-muted-foreground" }, t2("pullRequests.dialog.diffEmpty"));
  const lines = load.diff.split("\n");
  const cut = load.truncated || lines.length > DIFF_LINES_SHOWN;
  return /* @__PURE__ */ createElement3("div", { className: "flex min-w-0 flex-col gap-1.5" }, /* @__PURE__ */ createElement3("pre", { "data-pull-diff": "", className: "scrollbar-thin max-h-[55vh] w-full overflow-auto rounded-lg bg-muted/40 py-1.5 font-mono text-[11px] leading-[1.5]" }, /* @__PURE__ */ createElement3("div", { className: "w-max min-w-full" }, lines.slice(0, DIFF_LINES_SHOWN).map((line, i) => /* @__PURE__ */ createElement3("div", { key: i, className: cn("whitespace-pre px-2", DIFF_LINE_CLASS[diffLineKind(line)]) }, line || " ")))), cut && /* @__PURE__ */ createElement3("p", { className: "text-[11px] text-muted-foreground" }, t2("pullRequests.dialog.diffCut")));
}
function Empty({ text }) {
  return /* @__PURE__ */ createElement3("div", { className: "flex flex-col items-center justify-center gap-2 py-6" }, /* @__PURE__ */ createElement3(GitPullRequest, { className: "size-4 text-muted-foreground/60", "aria-hidden": true }), /* @__PURE__ */ createElement3("span", { className: "text-center text-[12.5px] text-muted-foreground" }, text));
}
var VERDICT_TONE = {
  mergeable: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  changes_requested: "bg-warning/10 text-warning",
  reject: "bg-red-500/15 text-red-700 dark:text-red-300",
  product_decision: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  none: "bg-muted text-muted-foreground"
};
function VerdictChip({ badge }) {
  const label = badge.kind === "running" ? t2("pullRequests.reviewing") : badge.kind === "failed" ? t2("pullRequests.verdict.failed") : t2(`pullRequests.verdict.${badge.verdict ?? "none"}`);
  const tone = badge.kind === "verdict" ? VERDICT_TONE[badge.verdict ?? "none"] : VERDICT_TONE.none;
  const outdated = badge.kind === "verdict" && badge.outdated;
  return /* @__PURE__ */ createElement3(
    "span",
    {
      title: outdated ? t2("pullRequests.outdated") : void 0,
      "data-pull-verdict": badge.kind === "verdict" ? badge.verdict ?? "none" : badge.kind,
      className: cn("inline-flex shrink-0 items-center rounded-md px-1.5 py-0.5 text-[10.5px] font-medium", tone, outdated && "opacity-60")
    },
    label,
    outdated ? " *" : ""
  );
}
var BRANCH_CHIP_TONE = {
  conflict: "bg-warning/10 text-warning",
  behind: "bg-foreground/[0.06] text-muted-foreground"
};
function PullMenuItems({ pull, actions, onRun, onOpenJob, onOpenTodo }) {
  return /* @__PURE__ */ createElement3(Fragment, null, /* @__PURE__ */ createElement3(PullActionMenuItems, { actions, onRun }), /* @__PURE__ */ createElement3(PullLinkItems, { pull, onOpenJob, onOpenTodo }));
}
var keepInside = (e) => {
  e.stopPropagation();
};
function PullRow({
  pull,
  preparing,
  proposals,
  branchBusy,
  onOpen,
  onReview,
  onOpenProposal,
  menu
}) {
  const chip = branchChip(pull);
  const lock = branchLock(pull);
  const badge = reviewBadge(pull);
  const running = badge?.kind === "running";
  const meta = [`#${pull.number}`, pull.author ?? t2("pullRequests.deletedAuthor")];
  if (pull.isDraft) meta.push(t2("pullRequests.draft"));
  return (
    // The row opens the window through one real button, its title, whose
    // `::after` covers the whole row: the chip and the buttons beside it are
    // its siblings, raised above that cover, never controls nested inside it.
    /* @__PURE__ */ createElement3("li", { "data-pull-row": pull.number, className: "group/pull relative flex items-center gap-1 rounded-lg bg-muted/30 py-2 pl-2.5 pr-1 transition-colors hover:bg-muted/50 has-[[data-pull-open]:focus-visible]:bg-muted/50 has-[[data-pull-open]:focus-visible]:ring-2 has-[[data-pull-open]:focus-visible]:ring-ring" }, /* @__PURE__ */ createElement3("div", { className: "min-w-0 flex-1" }, /* @__PURE__ */ createElement3(
      "button",
      {
        type: "button",
        "data-pull-open": "",
        "aria-label": t2("pullRequests.openDetail", { number: pull.number, title: pull.title }),
        onClick: onOpen,
        className: "line-clamp-2 block w-full cursor-pointer break-words text-left text-[12.5px] font-medium leading-snug text-foreground outline-none after:absolute after:inset-0 after:rounded-lg group-hover/pull:underline group-hover/pull:decoration-foreground/30 group-hover/pull:underline-offset-2",
        title: pull.title
      },
      pull.title
    ), /* @__PURE__ */ createElement3("div", { className: "mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] text-muted-foreground" }, /* @__PURE__ */ createElement3("span", { className: "truncate tabular-nums" }, meta.join(" · ")), chip && /* @__PURE__ */ createElement3("span", { "data-pull-branch": chip, className: cn("inline-flex shrink-0 items-center rounded-md px-1.5 py-0.5 text-[10.5px] font-medium", BRANCH_CHIP_TONE[chip]) }, t2(`pullRequests.branch.${chip}`)), lock && /* @__PURE__ */ createElement3("span", { "data-pull-locked": lock, title: t2(`pullRequests.lockedHint.${lock}`), className: "inline-flex max-w-full items-center rounded-md bg-foreground/[0.06] px-1.5 py-0.5 text-[10.5px] font-medium text-muted-foreground" }, t2(`pullRequests.locked.${lock}`)), branchBusy && /* @__PURE__ */ createElement3(LoaderCircle, { className: "size-3 shrink-0 animate-spin", "aria-label": t2("pullRequests.branchPreparing") }), badge && /* @__PURE__ */ createElement3(VerdictChip, { badge }), /* @__PURE__ */ createElement3(ProposalChip, { proposals, onOpen: onOpenProposal, className: "relative z-10" }))), /* @__PURE__ */ createElement3("div", { className: "relative z-10 flex shrink-0 items-center gap-1", onClick: keepInside, onKeyDown: keepInside }, /* @__PURE__ */ createElement3(
      WidgetButton,
      {
        "data-pull-review": "",
        onClick: onReview,
        disabled: running || preparing,
        title: preparing ? t2("pullRequests.briefPreparing") : t2("pullRequests.reviewBrief"),
        "aria-label": preparing ? t2("pullRequests.briefPreparing") : t2("pullRequests.reviewBrief"),
        icon: preparing ? /* @__PURE__ */ createElement3(LoaderCircle, { className: "size-3.5 animate-spin" }) : /* @__PURE__ */ createElement3(ScanSearch, { className: "size-3.5" })
      }
    ), /* @__PURE__ */ createElement3(Dropdown.Root, { modal: false }, /* @__PURE__ */ createElement3(Dropdown.Trigger, { asChild: true }, /* @__PURE__ */ createElement3("button", { type: "button", "data-pull-menu": "", title: t2("pullRequests.more"), "aria-label": t2("pullRequests.more"), className: widgetButtonClass({ iconOnly: true }) }, /* @__PURE__ */ createElement3(Ellipsis, { className: "size-3.5" }))), /* @__PURE__ */ createElement3(Dropdown.Portal, null, /* @__PURE__ */ createElement3(Dropdown.Content, { sideOffset: 6, align: "end", className: "z-50 min-w-44 rounded-lg border border-border bg-popover p-1 text-xs text-popover-foreground shadow-elev-2" }, /* @__PURE__ */ createElement3(NativeViewCover, null), menu)))))
  );
}
export {
  PullRequestsWidget
};
