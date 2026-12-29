import {
  PullRequestSetupDialog
} from "/api/ui/plugin-bundles/kanban/client-chunk-FHWO3QYH.js";
import {
  announceIntegrationChanged,
  onIntegrationChanged,
  readIntegration,
  readLandingMode
} from "/api/ui/plugin-bundles/kanban/client-chunk-2DJRN5I4.js";
import {
  Settings2
} from "/api/ui/plugin-bundles/kanban/client-chunk-D7X7F4J5.js";

// src/local-landing.tsx
import { createElement, Fragment, useCallback, useEffect, useState } from "react";
import { useAccess, WidgetButton } from "@timon/system";
import { t } from "@timon/ui";
function useLandingMode(project) {
  const [read, setRead] = useState(null);
  const reload = useCallback(async (alive = () => true) => {
    if (!project) {
      setRead(null);
      return;
    }
    const out = await readLandingMode(project);
    if (alive()) setRead(out.ok ? { project, value: out.value } : null);
  }, [project]);
  useEffect(() => {
    let alive = true;
    void reload(() => alive);
    return () => {
      alive = false;
    };
  }, [reload]);
  useEffect(() => project ? onIntegrationChanged(project, () => {
    void reload();
  }) : void 0, [project, reload]);
  return read && read.project === project ? read.value : null;
}
function useProjectIntegration(project) {
  const manage = useAccess("projects:manage");
  const [read, setRead] = useState(null);
  const reload = useCallback(async (alive = () => true) => {
    if (!project || !manage.allowed) {
      setRead(null);
      return;
    }
    const out = await readIntegration(project);
    if (alive()) setRead(out.ok ? { project, value: out.value } : null);
  }, [project, manage.allowed]);
  useEffect(() => {
    let alive = true;
    void reload(() => alive);
    return () => {
      alive = false;
    };
  }, [reload]);
  useEffect(() => project ? onIntegrationChanged(project, () => {
    void reload();
  }) : void 0, [project, reload]);
  return read && read.project === project ? read.value : null;
}
function landsLocally(read) {
  return !!read && read.valid && read.mode === "local";
}
function LocalLandingEmpty({ project }) {
  const read = useProjectIntegration(project);
  return /* @__PURE__ */ createElement("div", { "data-local-landing": project, className: "flex items-center gap-2 px-1 py-2" }, /* @__PURE__ */ createElement("span", { className: "min-w-0 flex-1 text-xs text-muted-foreground" }, t("landings.local.text")), read && /* @__PURE__ */ createElement(LocalLandingSetup, { project, read }));
}
function LocalLandingSetup({ project, read }) {
  const [open, setOpen] = useState(false);
  const label = t("landings.local.setUp");
  return /* @__PURE__ */ createElement(Fragment, null, /* @__PURE__ */ createElement(
    WidgetButton,
    {
      "data-local-landing-setup": "",
      title: label,
      "aria-label": label,
      icon: /* @__PURE__ */ createElement(Settings2, { className: "size-3.5", "aria-hidden": true }),
      onClick: () => setOpen(true)
    }
  ), open && /* @__PURE__ */ createElement(
    PullRequestSetupDialog,
    {
      project,
      current: read,
      onClose: () => setOpen(false),
      onSaved: () => {
        setOpen(false);
        announceIntegrationChanged(project);
      }
    }
  ));
}

export {
  useLandingMode,
  landsLocally,
  LocalLandingEmpty
};
