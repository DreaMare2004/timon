import {
  isPending,
  listProposals
} from "/api/ui/plugin-bundles/kanban/client-chunk-FPVXZCKS.js";
import {
  Send
} from "/api/ui/plugin-bundles/kanban/client-chunk-D7X7F4J5.js";

// src/proposal-chip.tsx
import { createElement } from "react";
import { cn, t } from "@timon/ui";
function ProposalChip({ proposals, onOpen, className }) {
  const first = proposals[0];
  if (!first) return null;
  const label = t("forgePublish.toApprove", { count: proposals.length });
  return /* @__PURE__ */ createElement(
    "button",
    {
      type: "button",
      "data-proposal-chip": first.id,
      onClick: (e) => {
        e.stopPropagation();
        onOpen(first);
      },
      title: t("forgePublish.title"),
      "aria-label": `${label} · ${t("forgePublish.title")}`,
      className: cn(
        "inline-flex h-5 shrink-0 items-center gap-1 rounded-md bg-warning/10 px-1.5 text-[10.5px] font-medium tabular-nums text-warning hover:bg-warning/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className
      )
    },
    /* @__PURE__ */ createElement(Send, { className: "size-3", "aria-hidden": true }),
    label
  );
}

// src/use-forge-proposals.ts
import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { currentAccount, onAccountChange, sseOn } from "@timon/system";
var entries = /* @__PURE__ */ new Map();
var listeners = /* @__PURE__ */ new Set();
var version = 0;
var stopSignal = null;
function changed() {
  version += 1;
  for (const listener of listeners) listener();
}
function read(slug) {
  const entry = entries.get(slug);
  if (!entry) return;
  const ask = ++entry.ask;
  void listProposals(slug).then((out) => {
    const current = entries.get(slug);
    if (current !== entry || ask !== entry.ask) return;
    entry.pending = out.ok ? out.value.filter(isPending) : [];
    changed();
  });
}
function changedProject(event) {
  const data = event.data;
  if (typeof data !== "string") return null;
  try {
    const parsed = JSON.parse(data);
    const project = parsed && typeof parsed === "object" ? parsed.project : null;
    return typeof project === "string" && project.length > 0 ? project : null;
  } catch {
    return null;
  }
}
function hold(slugs) {
  for (const slug of slugs) {
    const entry = entries.get(slug);
    if (entry) {
      entry.readers += 1;
      continue;
    }
    entries.set(slug, { pending: [], readers: 1, ask: 0 });
    read(slug);
  }
  stopSignal ??= sseOn("forge_proposals_changed", (event) => {
    const project = changedProject(event);
    if (project === null) {
      for (const slug of entries.keys()) read(slug);
    } else read(project);
  });
  return () => {
    for (const slug of slugs) {
      const entry = entries.get(slug);
      if (entry && --entry.readers <= 0) entries.delete(slug);
    }
    if (entries.size === 0 && stopSignal) {
      stopSignal();
      stopSignal = null;
    }
  };
}
var followedAccount = currentAccount();
onAccountChange((owner) => {
  const switched = followedAccount !== null && owner !== followedAccount;
  followedAccount = owner;
  if (!switched || entries.size === 0) return;
  for (const [slug, entry] of entries) {
    entry.pending = [];
    if (owner === null) entry.ask += 1;
    else read(slug);
  }
  changed();
});
var subscribe = (listener) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
var snapshot = () => version;
function useForgeProposals(projects) {
  const key = [...new Set(projects.filter(Boolean))].sort().join("\n");
  const at = useSyncExternalStore(subscribe, snapshot, snapshot);
  useEffect(() => key ? hold(key.split("\n")) : void 0, [key]);
  const pending = useMemo(
    () => key ? key.split("\n").flatMap((slug) => entries.get(slug)?.pending ?? []) : [],
    // `at` moves with every answer the store keeps.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, at]
  );
  const reload = useCallback(() => {
    if (key) for (const slug of key.split("\n")) read(slug);
  }, [key]);
  return { pending, reload };
}

export {
  ProposalChip,
  useForgeProposals
};
