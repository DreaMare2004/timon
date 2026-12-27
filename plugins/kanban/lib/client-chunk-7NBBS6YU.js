import {
  ProductJobDialog,
  askLand,
  askRepair,
  landBlocked
} from "/api/ui/plugin-bundles/kanban/client-chunk-UALQXE7V.js";
import {
  useLandingChanges
} from "/api/ui/plugin-bundles/kanban/client-chunk-XSAZZMXI.js";
import {
  getLanding,
  landable,
  previewLanding,
  refreshLandingChecks
} from "/api/ui/plugin-bundles/kanban/client-chunk-AJ6I3JEB.js";

// src/job-dialog.tsx
import { createElement, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  chatMissionHref,
  JOB_DIALOG_SLOT,
  JobDialogContext,
  requestNavigation,
  SlotSingle,
  toast,
  useAccess,
  useSlotEntries
} from "@timon/system";
import { t } from "@timon/ui";
function JobDialog({ landing, onClose, openTodo = null, onChange }) {
  const [current, setCurrent] = useState(landing);
  const [busy, setBusy] = useState(null);
  useEffect(() => {
    setCurrent(landing);
  }, [landing]);
  const update = useCallback((fresh) => {
    setCurrent(fresh);
    onChange?.(fresh);
  }, [onChange]);
  const reads = useRef(0);
  useEffect(() => () => {
    reads.current += 1;
  }, [current.id]);
  useLandingChanges(() => {
    const read = ++reads.current;
    const id = current.id;
    void getLanding(id).then((out) => {
      if (out.ok && read === reads.current) update(out.value);
    });
  }, (change) => change.integrationId === current.id, current.id);
  const refresh = useCallback(async () => {
    setBusy("refresh");
    const out = await refreshLandingChecks(current.id);
    setBusy(null);
    if (out.ok) update(out.value);
    else toast.error(t("landings.refresh"), { description: out.message });
  }, [current.id, update]);
  const repair = useCallback(async (kind) => {
    setBusy(kind);
    const fresh = await askRepair(current, kind);
    setBusy(null);
    if (fresh) update(fresh);
    return fresh !== null;
  }, [current, update]);
  const manage = useAccess("projects:manage");
  const land = useCallback(async (request = {}, commits = null) => {
    setBusy("land");
    try {
      let count = commits;
      if (count === null) {
        const preview = await previewLanding(current.id);
        count = preview.ok ? preview.value.commit_count : null;
      }
      const fresh = await askLand(current, count, request);
      if (fresh) update(fresh);
      return fresh !== null;
    } finally {
      setBusy(null);
    }
  }, [current, update]);
  const kept = landable(current);
  const value = useMemo(() => ({
    landing: current,
    busy,
    refresh,
    repair,
    land: kept ? land : null,
    landBlocked: kept ? landBlocked(current, manage.denied) : null,
    close: onClose,
    openTodo: openTodo ? (id) => {
      onClose();
      openTodo(id);
    } : null,
    openMission: (missionId) => {
      onClose();
      requestNavigation(chatMissionHref(missionId));
    }
  }), [current, busy, refresh, repair, kept, land, manage.denied, onClose, openTodo]);
  const occupant = useSlotEntries(JOB_DIALOG_SLOT)[0];
  return /* @__PURE__ */ createElement(JobDialogContext.Provider, { value }, occupant && !occupant.fallback ? /* @__PURE__ */ createElement(SlotSingle, { name: JOB_DIALOG_SLOT }) : /* @__PURE__ */ createElement(ProductJobDialog, null));
}

export {
  JobDialog
};
