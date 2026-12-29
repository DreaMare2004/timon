import {
  ProductPublishDialog
} from "/api/ui/plugin-bundles/kanban/client-chunk-N2ICLENY.js";
import {
  bodyProblem,
  createProposal,
  discardProposal,
  editProposal,
  getProposal,
  isEditable,
  projectAccount,
  publishProposal
} from "/api/ui/plugin-bundles/kanban/client-chunk-FPVXZCKS.js";

// src/publish-dialog.tsx
import { createElement, useCallback, useEffect, useMemo, useState } from "react";
import {
  PUBLISH_DIALOG_SLOT,
  PublishDialogContext,
  SlotSingle,
  toast,
  useSlotEntries
} from "@timon/system";
import { t } from "@timon/ui";
function PublishDialog({ project, proposalId, proposal: given, target, onClose, onChange }) {
  const id = proposalId ?? given?.id ?? null;
  const [proposal, setProposal] = useState(given ?? null);
  const [body, setBody] = useState(given?.body ?? "");
  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    let alive = true;
    void Promise.all([id ? getProposal(project, id) : Promise.resolve(null), projectAccount(project)]).then(([read, acc]) => {
      if (!alive) return;
      setAccount(acc);
      if (read && read.ok) {
        setProposal(read.value);
        setBody(read.value.body);
      } else if (read) setError(read.message);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [project, id]);
  const ensure = useCallback(async () => {
    if (proposal) return { ok: true, value: proposal };
    if (!target) return { ok: false, message: t("forgePublish.noTarget") };
    return createProposal(project, { type: target.type, number: target.number }, body);
  }, [proposal, target, project, body]);
  const run = useCallback(async (kind, step, done) => {
    setBusy(kind);
    setError(null);
    const out = await step();
    setBusy(null);
    if (!out.ok) {
      setError(out.message);
      return false;
    }
    setProposal(out.value);
    onChange?.();
    done(out.value);
    return true;
  }, [onChange]);
  const value = useMemo(() => {
    const where = proposal ? { type: proposal.target.type, number: proposal.target.number, url: proposal.target.url } : { type: target?.type ?? "pull", number: target?.number ?? 0, url: target?.url ?? null };
    const editable = proposal ? isEditable(proposal) : true;
    return {
      project,
      proposal,
      loading,
      repo: proposal?.repo ?? target?.repo ?? null,
      target: where,
      account,
      body,
      setBody,
      editable,
      problem: editable ? bodyProblem(body) : null,
      busy,
      error,
      publish: () => run("publish", async () => {
        const made = await ensure();
        if (!made.ok) return made;
        return publishProposal(project, made.value.id, isEditable(made.value) ? body : made.value.body);
      }, (p) => {
        toast.success(t("forgePublish.published"), p.url ? { action: { label: t("forgePublish.openComment"), onClick: () => window.open(p.url, "_blank", "noopener,noreferrer") } } : void 0);
        onClose();
      }),
      save: () => run("save", async () => {
        const made = await ensure();
        if (!made.ok || made.value.body === body) return made;
        return editProposal(project, made.value.id, body);
      }, () => {
        toast.success(t("forgePublish.saved"));
      }),
      // A comment never saved has nothing to close on the daemon.
      discard: proposal ? () => run("discard", () => discardProposal(project, proposal.id), () => onClose()) : async () => {
        onClose();
        return true;
      },
      close: onClose
    };
  }, [project, proposal, loading, target, account, body, busy, error, run, ensure, onClose]);
  const occupant = useSlotEntries(PUBLISH_DIALOG_SLOT)[0];
  return /* @__PURE__ */ createElement(PublishDialogContext.Provider, { value }, occupant && !occupant.fallback ? /* @__PURE__ */ createElement(SlotSingle, { name: PUBLISH_DIALOG_SLOT }) : /* @__PURE__ */ createElement(ProductPublishDialog, null));
}

export {
  PublishDialog
};
