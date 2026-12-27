import {
  ChevronDown
} from "/api/ui/plugin-bundles/kanban/client-chunk-D7X7F4J5.js";

// src/queue-rail.tsx
import { createElement, useEffect, useMemo, useState } from "react";
import {
  ALL_FILTER as ALL_FILTER2,
  ChatLink,
  chatHref,
  machineScopedStorage,
  missionActivity,
  sharedGet,
  sseOn,
  startSecondaryPoll,
  taskRunView,
  useAgentLabels,
  useChatRail
} from "@timon/system";
import { BrandMark, t, Tile, useBackendCatalog } from "@timon/ui";

// src/queue-rail-filter.ts
import { ALL_FILTER, taskProject } from "@timon/system";
var QUEUE_RAIL_PROJECT_KEY = "timon.queue-rail.project";
function filterQueueByProject(tasks, slug, projectByAgent) {
  const matching = tasks.filter((task) => !slug || slug === ALL_FILTER || taskProject(task, projectByAgent) === slug);
  return {
    running: matching.filter((task) => task.status === "IN_PROGRESS"),
    queued: matching.filter((task) => task.status === "PENDING")
  };
}
function readQueueRailProject(storage) {
  try {
    return storage?.getItem(QUEUE_RAIL_PROJECT_KEY) || ALL_FILTER;
  } catch {
    return ALL_FILTER;
  }
}
function writeQueueRailProject(storage, slug) {
  try {
    if (slug === ALL_FILTER) storage?.removeItem(QUEUE_RAIL_PROJECT_KEY);
    else storage?.setItem(QUEUE_RAIL_PROJECT_KEY, slug);
  } catch {
  }
}
var QUEUE_MISSIONS_MAX = 200;
function queueMissionIds(tasks) {
  const ids = /* @__PURE__ */ new Set();
  for (const task of tasks) if (task.status === "IN_PROGRESS" && task.mission_id) ids.add(task.mission_id);
  return [...ids].slice(0, QUEUE_MISSIONS_MAX);
}

// src/queue-rail.tsx
function firstLine(s, max = 64) {
  if (!s) return "—";
  const lines = s.split("\n").map((l) => l.trim()).filter(Boolean);
  const meaningful = lines.find((l) => !/^TASK_ID:/i.test(l)) ?? lines[0] ?? "—";
  return meaningful.length > max ? meaningful.slice(0, max - 1) + "…" : meaningful;
}
function TaskModel({ run }) {
  if (!run.model) return null;
  return /* @__PURE__ */ createElement("span", { className: "ml-auto inline-flex min-w-0 max-w-[45%] shrink items-center gap-1 text-[10.5px] text-muted-foreground", "data-task-model": run.model }, !run.mark.empty && /* @__PURE__ */ createElement(
    BrandMark,
    {
      icon: run.mark.icon,
      brand: run.mark.brand,
      slug: run.mark.slug,
      fallbackIcon: run.mark.fallbackIcon,
      fallbackBrand: run.mark.fallbackBrand,
      className: "size-3 flex-none"
    }
  ), /* @__PURE__ */ createElement("span", { className: "truncate" }, run.model));
}
function QueueRail({ handle, className }) {
  const [missions, setMissions] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [agentProjects, setAgentProjects] = useState(/* @__PURE__ */ new Map());
  const [projects, setProjects] = useState([]);
  const [choice, setChoice] = useState(ALL_FILTER2);
  const catalog = useBackendCatalog();
  const labelOf = useAgentLabels();
  const chatSlug = useChatRail()?.slug ?? null;
  const slug = chatSlug ?? choice;
  useEffect(() => {
    setChoice(readQueueRailProject(machineScopedStorage(window.localStorage)));
  }, []);
  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const [ar, pr] = await Promise.all([
          sharedGet("/api/ui/agents"),
          chatSlug ? Promise.resolve(null) : sharedGet("/api/ui/projects")
        ]);
        if (ar.ok) {
          const aj = await ar.json();
          if (alive) setAgentProjects(new Map((aj.agents ?? []).map((a) => [a.name, a.project ?? null])));
        }
        if (pr?.ok) {
          const pj = await pr.json();
          if (alive) setProjects(pj.projects ?? []);
        }
      } catch {
      }
    })();
    return () => {
      alive = false;
    };
  }, [chatSlug]);
  useEffect(() => {
    async function refresh(signal) {
      try {
        const tr = await fetch("/api/ui/tasks?view=queue&done_limit=1", { cache: "no-store", signal });
        if (!tr.ok) {
          console.error("Task queue refresh failed", tr.status);
          return;
        }
        const tj = await tr.json();
        if (signal.aborted) return;
        setTasks(tj.tasks ?? []);
        const wanted = queueMissionIds(tj.tasks ?? []);
        if (wanted.length === 0) {
          setMissions([]);
          return;
        }
        const mr = await fetch(`/api/ui/missions?${new URLSearchParams({ ids: wanted.join(",") })}`, { cache: "no-store", signal });
        if (!mr.ok) {
          console.error("Task queue activity refresh failed", mr.status);
          return;
        }
        const mj = await mr.json();
        if (!signal.aborted) setMissions(mj.missions ?? []);
      } catch {
        if (!signal.aborted) console.error("Task queue refresh failed");
      }
    }
    const poll = startSecondaryPoll(refresh, 5e3);
    const h = () => poll.now();
    const unsubs = [sseOn("mission_complete", h), sseOn("turn_complete", h)];
    return () => {
      poll();
      unsubs.forEach((u) => u());
    };
  }, []);
  const filtered = useMemo(
    () => filterQueueByProject(tasks, slug, agentProjects),
    [tasks, slug, agentProjects]
  );
  const missionById = useMemo(() => new Map(missions.map((m) => [m.id, m])), [missions]);
  const runningShown = filtered.running.slice(0, 12);
  const queuedShown = filtered.queued.slice(0, 20);
  const empty = filtered.running.length === 0 && filtered.queued.length === 0;
  const picker = chatSlug ? null : /* @__PURE__ */ createElement("div", { className: "pointer-events-auto relative" }, /* @__PURE__ */ createElement(
    "select",
    {
      value: choice,
      "aria-label": t("agentsLayout.projectFilter"),
      onChange: (e) => {
        setChoice(e.target.value);
        writeQueueRailProject(machineScopedStorage(window.localStorage), e.target.value);
      },
      className: "h-8 w-full cursor-pointer appearance-none rounded-lg border border-transparent bg-field-ink/[0.06] pl-2.5 pr-8 text-[12px] text-foreground outline-none transition-colors focus:border-primary/60 [@media_(pointer:coarse)]:text-[16px]"
    },
    /* @__PURE__ */ createElement("option", { value: ALL_FILTER2 }, t("agentsLayout.allProjects")),
    projects.map((p) => /* @__PURE__ */ createElement("option", { key: p.slug, value: p.slug }, p.name || p.slug))
  ), /* @__PURE__ */ createElement(ChevronDown, { className: "pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground", "aria-hidden": true }));
  return /* @__PURE__ */ createElement(Tile, { title: t("agentsLayout.tasks"), subtitle: filtered.running.length + filtered.queued.length || void 0, actions: handle, className, bodyClassName: "p-3" }, /* @__PURE__ */ createElement("div", { className: "flex flex-col gap-3 overflow-y-auto pr-1 scrollbar-none flex-1 pointer-events-auto" }, picker, runningShown.length > 0 && /* @__PURE__ */ createElement("section", { className: "flex flex-col gap-2 pointer-events-auto" }, /* @__PURE__ */ createElement("h3", { className: "px-1 text-[10px] uppercase tracking-[0.12em] text-muted-foreground" }, /* @__PURE__ */ createElement("span", { className: "mr-1.5 inline-block size-1.5 animate-pulse rounded-full bg-[hsl(var(--warning))] align-middle shadow-[0_0_6px_hsl(var(--warning))]" }), t("agentsLayout.runningCount", { count: filtered.running.length })), runningShown.map((task) => {
    const run = taskRunView(catalog, task);
    const mission = task.mission_id ? missionById.get(task.mission_id) : void 0;
    const activity = missionActivity(mission ?? {});
    return /* @__PURE__ */ createElement(
      ChatLink,
      {
        key: task.id,
        "data-task-id": task.id,
        href: chatHref(run.agent, task.mission_id ?? void 0),
        className: "qr-card group relative block rounded-xl border border-border/60 bg-panel-card/70 px-3 py-2.5 shadow-lg backdrop-blur transition-all hover:border-primary/60 hover:bg-card/90"
      },
      /* @__PURE__ */ createElement("div", { className: "flex min-w-0 items-center gap-2", title: run.title, "data-task-runner": run.agent }, activity === "thinking" ? /* @__PURE__ */ createElement("span", { className: "qr-thinking shrink-0", "aria-label": t("agentsLayout.activityThinking") }, /* @__PURE__ */ createElement("span", { className: "qr-dot" }), /* @__PURE__ */ createElement("span", { className: "qr-dot" }), /* @__PURE__ */ createElement("span", { className: "qr-dot" })) : activity === "needs_action" ? /* @__PURE__ */ createElement("span", { className: "qr-needs-action shrink-0", "aria-label": t("agentsLayout.activityNeedsAction") }, "⚠") : /* @__PURE__ */ createElement(
        "span",
        {
          className: "size-1.5 shrink-0 rounded-full bg-muted-foreground/40",
          "aria-label": t("agentsLayout.activityIdle")
        }
      ), /* @__PURE__ */ createElement("span", { className: "min-w-0 truncate text-[11px] font-medium text-foreground" }, labelOf(run.agent)), task.type && /* @__PURE__ */ createElement("span", { className: "shrink-0 rounded border border-border/60 bg-muted/30 px-1 text-[9px] uppercase tracking-wider text-muted-foreground" }, task.type), /* @__PURE__ */ createElement(TaskModel, { run })),
      /* @__PURE__ */ createElement("p", { className: "mt-1.5 line-clamp-2 text-[11.5px] leading-snug text-muted-foreground group-hover:text-foreground/85" }, firstLine(task.title, 140)),
      activity === "needs_action" && /* @__PURE__ */ createElement("div", { className: "qr-validation-badge mt-1.5 flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold" }, /* @__PURE__ */ createElement("span", null, "⚠"), /* @__PURE__ */ createElement("span", null, t("agentsLayout.validationRequired")))
    );
  })), queuedShown.length > 0 && /* @__PURE__ */ createElement("section", { className: "flex flex-col gap-2 pointer-events-auto" }, /* @__PURE__ */ createElement("h3", { className: "px-1 text-[10px] uppercase tracking-[0.12em] text-muted-foreground" }, /* @__PURE__ */ createElement("span", { className: "mr-1.5 inline-block size-1.5 rounded-full bg-muted-foreground/40 align-middle" }), t("agentsLayout.queuedCount", { count: filtered.queued.length })), queuedShown.map((task) => {
    const run = taskRunView(catalog, task);
    return /* @__PURE__ */ createElement(
      ChatLink,
      {
        key: task.id,
        "data-task-id": task.id,
        href: chatHref(run.agent),
        className: "qr-card group relative block rounded-xl border border-border/50 bg-panel-card/55 px-3 py-2.5 shadow-md backdrop-blur transition-all hover:border-primary/50 hover:bg-card/85"
      },
      /* @__PURE__ */ createElement("span", { className: "qr-zzz", "aria-hidden": true }, /* @__PURE__ */ createElement("span", { className: "qr-z" }, "Z"), /* @__PURE__ */ createElement("span", { className: "qr-z" }, "Z"), /* @__PURE__ */ createElement("span", { className: "qr-z" }, "Z")),
      /* @__PURE__ */ createElement("div", { className: "flex min-w-0 items-center gap-2", title: run.title, "data-task-runner": run.agent }, /* @__PURE__ */ createElement("span", { className: "min-w-0 truncate text-[11px] font-medium text-foreground/85" }, labelOf(run.agent)), task.type && /* @__PURE__ */ createElement("span", { className: "shrink-0 rounded border border-border/60 bg-muted/30 px-1 text-[9px] uppercase tracking-wider text-muted-foreground" }, task.type), /* @__PURE__ */ createElement(TaskModel, { run })),
      /* @__PURE__ */ createElement("p", { className: "mt-1.5 line-clamp-2 text-[11.5px] leading-snug text-muted-foreground group-hover:text-foreground/80" }, firstLine(task.title, 140))
    );
  })), empty && /* @__PURE__ */ createElement("div", { className: "pointer-events-auto rounded-xl bg-panel-card/40 px-3 py-4 text-center backdrop-blur" }, /* @__PURE__ */ createElement("p", { className: "text-[12.5px] font-medium text-foreground/80" }, t("agentsLayout.emptyTitle")), /* @__PURE__ */ createElement("p", { className: "mt-1 text-[11.5px] leading-snug text-muted-foreground" }, t("agentsLayout.emptyBody")))), /* @__PURE__ */ createElement("style", null, `
        .qr-card { transform: translateZ(0); }
        .qr-thinking { display: inline-flex; align-items: center; gap: 3px; height: 10px; }
        .qr-thinking .qr-dot {
          width: 4px; height: 4px; border-radius: 50%;
          background: hsl(var(--warning));
          box-shadow: 0 0 6px hsl(var(--warning) / 0.6);
          animation: qr-bounce 1.05s ease-in-out infinite;
        }
        .qr-thinking .qr-dot:nth-child(2) { animation-delay: 0.15s; }
        .qr-thinking .qr-dot:nth-child(3) { animation-delay: 0.3s; }
        @keyframes qr-bounce {
          0%, 80%, 100% { transform: translateY(0); opacity: 0.55; }
          40% { transform: translateY(-4px); opacity: 1; }
        }

        .qr-needs-action {
          font-size: 10px;
          color: hsl(var(--warning));
          text-shadow: 0 0 6px hsl(var(--warning) / 0.7);
          animation: qr-na-blink 1.4s ease-in-out infinite;
        }
        @keyframes qr-na-blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
        .qr-validation-badge {
          background: hsl(var(--warning) / 0.1);
          border: 1px solid hsl(var(--warning) / 0.4);
          color: hsl(var(--warning));
          text-shadow: 0 0 4px hsl(var(--warning) / 0.4);
          animation: qr-na-blink 1.4s ease-in-out infinite;
        }

        .qr-zzz {
          position: absolute;
          top: 6px; right: 10px;
          width: 28px; height: 28px;
          pointer-events: none;
        }
        .qr-zzz .qr-z {
          position: absolute;
          left: 50%;
          bottom: 0;
          font-weight: 700;
          color: hsl(var(--primary) / 0.75);
          text-shadow: 0 0 4px hsl(var(--primary) / 0.35);
          opacity: 0;
          transform: translate(-50%, 0) rotate(0deg) scale(0.85);
          animation: qr-zfly 2.4s ease-in-out infinite;
        }
        .qr-zzz .qr-z:nth-child(1) { font-size: 9px;  animation-delay: 0s;    }
        .qr-zzz .qr-z:nth-child(2) { font-size: 11px; animation-delay: 0.8s;  }
        .qr-zzz .qr-z:nth-child(3) { font-size: 13px; animation-delay: 1.6s;  }
        @keyframes qr-zfly {
          0%   { opacity: 0;   transform: translate(-50%, 6px)   rotate(-6deg) scale(0.75); }
          15%  { opacity: 0.95; }
          60%  { opacity: 0.6; transform: translate(-30%, -16px) rotate(10deg) scale(1);    }
          100% { opacity: 0;   transform: translate(-10%, -28px) rotate(22deg) scale(1.1);  }
        }
      `));
}
export {
  QueueRail
};
