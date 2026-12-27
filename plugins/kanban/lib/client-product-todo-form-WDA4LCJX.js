import {
  AuthorBadge,
  MetaBadge,
  ProgressMenu,
  ProgressPicker,
  TodoLandingSlot,
  TodoOriginChips,
  UrgencyMenu,
  UrgencyPicker
} from "/api/ui/plugin-bundles/kanban/client-chunk-EMF3ANAS.js";
import "/api/ui/plugin-bundles/kanban/client-chunk-W42TNDDN.js";
import "/api/ui/plugin-bundles/kanban/client-chunk-AJ6I3JEB.js";
import {
  ExternalLink
} from "/api/ui/plugin-bundles/kanban/client-chunk-TN5ISWK5.js";
import {
  Eye,
  FolderGit2,
  Pencil,
  Send,
  X
} from "/api/ui/plugin-bundles/kanban/client-chunk-D7X7F4J5.js";

// src/product-todo-form.tsx
import { createElement as createElement4 } from "react";
import { useTodoForm as useTodoForm3 } from "@timon/ui";

// src/project-todo-create-dialog.tsx
import { createElement as createElement2, Fragment, useState } from "react";
import {
  AttachmentsField,
  pastedFiles,
  Textarea,
  toast,
  useAttachmentItems
} from "@timon/system";
import { Button, DetailShell, Input, t as t2, useTodoForm } from "@timon/ui";

// src/todo-form-parts.tsx
import { createElement } from "react";
import { t } from "@timon/ui";
function RailGroup({ label, hint, children }) {
  return /* @__PURE__ */ createElement("section", { className: "flex flex-col gap-1.5", title: hint }, /* @__PURE__ */ createElement("h3", { className: "text-[11px] font-medium text-muted-foreground first-letter:uppercase" }, label), /* @__PURE__ */ createElement("div", { className: "text-[12.5px] text-foreground" }, children));
}
function TodoFormClose({ onClose }) {
  return /* @__PURE__ */ createElement(
    "button",
    {
      type: "button",
      onClick: onClose,
      "aria-label": t("common.close"),
      className: "grid size-8 flex-none place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    },
    /* @__PURE__ */ createElement(X, { className: "size-4", "aria-hidden": true })
  );
}

// src/project-todo-create-dialog.tsx
function Champ({ label, htmlFor, children }) {
  return /* @__PURE__ */ createElement2("div", { className: "flex flex-col gap-1.5" }, /* @__PURE__ */ createElement2("label", { htmlFor, className: "text-[11px] font-medium text-muted-foreground first-letter:uppercase" }, label), children);
}
function ProjectTodoCreate() {
  const host = useTodoForm();
  if (!host) return null;
  return /* @__PURE__ */ createElement2(Create, { host });
}
function Create({ host }) {
  const [titre, setTitre] = useState("");
  const [slug, setSlug] = useState(host.defaultProject ?? "");
  const [description, setDescription] = useState("");
  const [enCours, setEnCours] = useState(false);
  const [urgency, setUrgency] = useState(null);
  const [progress, setProgress] = useState("todo");
  const files = useAttachmentItems(null, host.attachments, "todo");
  const ids = { title: `${host.titleId}-text`, project: `${host.titleId}-project`, notes: `${host.titleId}-notes` };
  const creer = async () => {
    const text = titre.trim();
    if (!text) {
      toast.error(t2("projectTodo.titleRequired"));
      return;
    }
    setEnCours(true);
    try {
      const result = await host.submit({
        text,
        project: slug.trim() || null,
        notes: description.trim() || null,
        urgency,
        progress
      });
      if (!result.ok) {
        toast.error(t2("projectTodo.createFailed"), { description: result.error });
        return;
      }
      const failed = await files.sendQueued(result.id);
      toast.success(t2("projectTodo.created"));
      if (failed.length > 0) toast.error(t2("projectTodo.attachments.partial", { names: failed.join(", ") }));
      host.finish();
    } finally {
      setEnCours(false);
    }
  };
  const header = /* @__PURE__ */ createElement2("div", { className: "flex items-center gap-3" }, /* @__PURE__ */ createElement2("h2", { id: host.titleId, className: "flex-1 text-[15px] font-semibold text-foreground" }, t2("projectTodo.newIdea")), /* @__PURE__ */ createElement2(TodoFormClose, { onClose: host.close }));
  const rail = /* @__PURE__ */ createElement2(Fragment, null, /* @__PURE__ */ createElement2(RailGroup, { label: t2("projectTodo.fieldProject") }, /* @__PURE__ */ createElement2(
    Input,
    {
      id: ids.project,
      "aria-label": t2("projectTodo.fieldProject"),
      value: slug,
      onChange: (e) => setSlug(e.target.value),
      onKeyDown: (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          void creer();
        }
      },
      placeholder: t2("projectTodo.projectPlaceholder"),
      className: "h-8 text-[12px]"
    }
  )), /* @__PURE__ */ createElement2(RailGroup, { label: t2("projectTodo.fieldUrgency") }, /* @__PURE__ */ createElement2(UrgencyPicker, { value: urgency, onChange: setUrgency })), /* @__PURE__ */ createElement2(RailGroup, { label: t2("projectTodo.fieldProgress") }, /* @__PURE__ */ createElement2(ProgressPicker, { value: progress, onChange: setProgress })));
  const footer = /* @__PURE__ */ createElement2(Fragment, null, /* @__PURE__ */ createElement2("span", { className: "text-[11.5px] text-muted-foreground" }, t2("projectTodo.submitHint")), /* @__PURE__ */ createElement2(Button, { type: "button", disabled: enCours || !titre.trim(), onClick: () => void creer() }, t2("projectTodo.create")));
  const attachments = /* @__PURE__ */ createElement2(
    AttachmentsField,
    {
      items: files.items,
      errors: files.errors,
      url: host.attachments.url,
      onAdd: files.add,
      onRemove: files.remove,
      onDismissErrors: files.dismissErrors,
      disabled: enCours,
      queuedLabel: t2("projectTodo.attachments.queued")
    }
  );
  return /* @__PURE__ */ createElement2(
    "div",
    {
      className: "contents",
      onPaste: (e) => {
        const pasted = pastedFiles(e);
        if (pasted.length === 0) return;
        e.preventDefault();
        files.add(pasted);
      }
    },
    /* @__PURE__ */ createElement2(
      DetailShell,
      {
        header,
        rail,
        footer,
        attachments,
        attachmentsLabel: t2("taskForm.attachments.label")
      },
      /* @__PURE__ */ createElement2(Champ, { label: t2("projectTodo.fieldTitle"), htmlFor: ids.title }, /* @__PURE__ */ createElement2(
        Input,
        {
          id: ids.title,
          autoFocus: true,
          value: titre,
          onChange: (e) => setTitre(e.target.value),
          onKeyDown: (e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void creer();
            }
          },
          placeholder: t2("projectTodo.titlePlaceholder"),
          className: "h-9 text-[13px]"
        }
      )),
      /* @__PURE__ */ createElement2(Champ, { label: t2("projectTodo.fieldDescription"), htmlFor: ids.notes }, /* @__PURE__ */ createElement2(
        Textarea,
        {
          id: ids.notes,
          value: description,
          onChange: (e) => setDescription(e.target.value),
          onKeyDown: (e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              void creer();
            }
          },
          rows: 12,
          placeholder: t2("projectTodo.descriptionPlaceholder"),
          className: "min-h-[12rem] font-mono text-[12px]"
        }
      ))
    )
  );
}

// src/project-todo-detail-dialog.tsx
import { createElement as createElement3, Fragment as Fragment2, useEffect, useRef, useState as useState2 } from "react";
import {
  AttachmentsField as AttachmentsField2,
  effectiveProgress,
  mdToSafeHtml,
  pastedFiles as pastedFiles2,
  taskRunView,
  Textarea as Textarea2,
  toast as toast2,
  TodoBadgeSlot,
  TodoDetailSlot,
  useAttachmentItems as useAttachmentItems2
} from "@timon/system";
import { BrandMark, Button as Button2, DetailShell as DetailShell2, formatDateTime, Input as Input2, t as t3, useBackendCatalog, useTodoForm as useTodoForm2 } from "@timon/ui";
function when(ts) {
  return ts ? formatDateTime(ts, { dateStyle: "short", timeStyle: "short" }) : "—";
}
function ProjectTodoDetail() {
  const host = useTodoForm2();
  if (!host?.item) return null;
  return /* @__PURE__ */ createElement3(Detail, { host, item: host.item });
}
function Detail({ host, item }) {
  const [titre, setTitre] = useState2(item.text);
  const [projet, setProjet] = useState2(item.project ?? "");
  const [description, setDescription] = useState2(item.notes ?? "");
  const [editionMd, setEditionMd] = useState2(!item.notes);
  const [urgency, setUrgency] = useState2(item.urgency);
  const [progress, setProgress] = useState2(effectiveProgress(item.progress));
  const [enCours, setEnCours] = useState2(false);
  const [linked, setLinked] = useState2([]);
  const catalog = useBackendCatalog();
  const titreRef = useRef(null);
  const files = useAttachmentItems2(item.id, host.attachments, "todo");
  useEffect(() => {
    setTitre(item.text);
    setProjet(item.project ?? "");
    setDescription(item.notes ?? "");
    setEditionMd(!item.notes);
    setUrgency(item.urgency);
    setProgress(effectiveProgress(item.progress));
  }, [item.id, item.text, item.project, item.notes, item.urgency, item.progress]);
  useEffect(() => {
    const el = titreRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
  }, [titre, item]);
  const itemId = item.id;
  useEffect(() => {
    setLinked([]);
    let alive = true;
    fetch(`/api/ui/tasks?todo_id=${itemId}`).then((r) => r.ok ? r.json() : { tasks: [] }).then((j) => {
      if (alive) setLinked(j.tasks ?? []);
    }).catch(() => {
    });
    return () => {
      alive = false;
    };
  }, [itemId]);
  const modifie = titre.trim() !== item.text || (projet.trim() || null) !== item.project || (description || null) !== (item.notes ?? null) || urgency !== item.urgency || progress !== effectiveProgress(item.progress);
  const enregistrer = async () => {
    const text = titre.trim();
    if (!text) {
      toast2.error(t3("projectTodo.detail.emptyTitle"));
      return;
    }
    setEnCours(true);
    try {
      const result = await host.submit({
        text,
        project: projet.trim() || null,
        notes: description || null,
        urgency,
        progress
      });
      if (!result.ok) {
        toast2.error(t3("projectTodo.detail.saveError"), { description: result.error });
        return;
      }
      await host.refresh();
      toast2.success(t3("projectTodo.detail.saved"));
    } finally {
      setEnCours(false);
    }
  };
  const handoff = host.handoff;
  const renvoyer = async () => {
    if (!handoff) return;
    setEnCours(true);
    try {
      const result = await handoff();
      if (!result.ok) {
        toast2.error(t3("projectTodo.detail.handoffError"), { description: result.error });
        return;
      }
      toast2.success(t3("projectTodo.detail.handoffSent", { agent: result.agent }), {
        description: t3("projectTodo.detail.handoffSentHint")
      });
      host.close();
    } finally {
      setEnCours(false);
    }
  };
  const statut = item.promoted_task_id ? t3("projectTodo.detail.statusPromoted", { task: item.promoted_task_id.slice(0, 8) }) : item.status === "done" ? t3("projectTodo.detail.statusDone") : t3("projectTodo.detail.statusOpen");
  const header = /* @__PURE__ */ createElement3(Fragment2, null, /* @__PURE__ */ createElement3("h2", { id: host.titleId, className: "sr-only" }, t3("projectTodo.detail.title", { id: item.id })), /* @__PURE__ */ createElement3("div", { className: "flex items-start gap-3" }, /* @__PURE__ */ createElement3(
    "textarea",
    {
      ref: titreRef,
      rows: 1,
      value: titre,
      onChange: (e) => setTitre(e.target.value.replace(/\n/g, " ")),
      "aria-label": t3("projectTodo.detail.titleLabel"),
      placeholder: t3("projectTodo.detail.titleLabel"),
      className: "-mx-2 min-w-0 flex-1 resize-none overflow-hidden rounded-md border border-transparent bg-transparent px-2 py-1 text-[17px] font-medium leading-snug text-foreground outline-none transition-colors hover:bg-muted/40 focus-visible:border-input focus-visible:bg-background"
    }
  ), /* @__PURE__ */ createElement3(TodoFormClose, { onClose: host.close })), /* @__PURE__ */ createElement3("div", { className: "flex flex-wrap items-center gap-2" }, /* @__PURE__ */ createElement3(MetaBadge, null, "#", item.id), /* @__PURE__ */ createElement3(UrgencyMenu, { value: urgency, onChange: setUrgency }), /* @__PURE__ */ createElement3(ProgressMenu, { value: progress, onChange: setProgress }), /* @__PURE__ */ createElement3("label", { className: "inline-flex items-center gap-1 text-muted-foreground" }, /* @__PURE__ */ createElement3(FolderGit2, { className: "size-3.5", "aria-hidden": true }), /* @__PURE__ */ createElement3(
    Input2,
    {
      value: projet,
      onChange: (e) => setProjet(e.target.value),
      "aria-label": t3("projectTodo.detail.projectLabel"),
      placeholder: t3("projectTodo.detail.projectPlaceholder"),
      className: "h-6 w-32 border-transparent bg-transparent px-1.5 text-[12px] hover:bg-muted/40 focus-visible:border-input"
    }
  )), item.author ? /* @__PURE__ */ createElement3(AuthorBadge, { author: item.author, links: item.links }) : /* @__PURE__ */ createElement3("span", { className: "text-[11.5px] text-muted-foreground/60" }, t3("projectTodo.authorUnknown")), /* @__PURE__ */ createElement3(TodoOriginChips, { item }), /* @__PURE__ */ createElement3(TodoLandingSlot, { item }), /* @__PURE__ */ createElement3(TodoBadgeSlot, { item })));
  const rail = /* @__PURE__ */ createElement3(Fragment2, null, (item.links?.length ?? 0) > 0 && /* @__PURE__ */ createElement3(RailGroup, { label: t3("projectTodo.fieldExternalLinks"), hint: t3("projectTodo.externalLinksHint") }, /* @__PURE__ */ createElement3("ul", { className: "flex flex-col gap-0.5" }, item.links.map((link) => /* @__PURE__ */ createElement3(ExternalLink, { key: `${link.provider}:${link.ref}`, link })))), linked.length > 0 && /* @__PURE__ */ createElement3(RailGroup, { label: t3("projectTodo.fieldLinkedTasks"), hint: t3("projectTodo.linkedTasksHint") }, /* @__PURE__ */ createElement3("ul", { className: "flex flex-col gap-1.5" }, linked.map((task) => {
    const run = taskRunView(catalog, task);
    return /* @__PURE__ */ createElement3("li", { key: task.id, className: "flex min-w-0 flex-col text-[12.5px]" }, /* @__PURE__ */ createElement3("span", { className: "text-[11px] text-muted-foreground", title: task.id }, task.type, " · ", task.status), /* @__PURE__ */ createElement3("span", { className: "line-clamp-2" }, task.title), /* @__PURE__ */ createElement3("span", { className: "flex min-w-0 items-center gap-1 text-[11px] text-muted-foreground", title: run.title, "data-task-runner": run.agent }, /* @__PURE__ */ createElement3("span", { className: "min-w-0 truncate" }, run.agent), run.model && /* @__PURE__ */ createElement3("span", { className: "inline-flex min-w-0 shrink items-center gap-1", "data-task-model": run.model }, !run.mark.empty && /* @__PURE__ */ createElement3(
      BrandMark,
      {
        icon: run.mark.icon,
        brand: run.mark.brand,
        slug: run.mark.slug,
        fallbackIcon: run.mark.fallbackIcon,
        fallbackBrand: run.mark.fallbackBrand,
        className: "size-3 flex-none"
      }
    ), /* @__PURE__ */ createElement3("span", { className: "truncate" }, run.model))));
  }))), /* @__PURE__ */ createElement3(TodoDetailSlot, { item, saved: host.refresh }), /* @__PURE__ */ createElement3("ul", { className: "mt-auto flex flex-col gap-0.5 text-[11.5px] tabular-nums text-muted-foreground" }, /* @__PURE__ */ createElement3("li", { title: item.promoted_task_id ?? void 0 }, statut), /* @__PURE__ */ createElement3("li", null, t3("projectTodo.detail.created", { date: when(item.created_at) })), /* @__PURE__ */ createElement3("li", null, item.status === "done" ? t3("projectTodo.detail.doneAt", { date: when(item.done_at) }) : t3("projectTodo.detail.modified", { date: when(item.updated_at) }))));
  const footer = /* @__PURE__ */ createElement3(Fragment2, null, /* @__PURE__ */ createElement3(
    Button2,
    {
      type: "button",
      variant: "secondary",
      disabled: enCours || !handoff,
      title: handoff ? void 0 : t3("projectTodo.detail.handoffNeedsProject"),
      onClick: () => void renvoyer()
    },
    /* @__PURE__ */ createElement3(Send, { className: "mr-1.5 size-3.5" }),
    t3("projectTodo.detail.handoff")
  ), /* @__PURE__ */ createElement3(Button2, { type: "button", disabled: enCours || !modifie, onClick: () => void enregistrer() }, t3("projectTodo.detail.save")));
  const attachments = /* @__PURE__ */ createElement3(
    AttachmentsField2,
    {
      items: files.items,
      errors: files.errors,
      url: host.attachments.url,
      onAdd: files.add,
      onRemove: files.remove,
      onDismissErrors: files.dismissErrors
    }
  );
  return /* @__PURE__ */ createElement3(
    "div",
    {
      className: "contents",
      onPaste: (e) => {
        const pasted = pastedFiles2(e);
        if (pasted.length === 0) return;
        e.preventDefault();
        files.add(pasted);
      }
    },
    /* @__PURE__ */ createElement3(
      DetailShell2,
      {
        header,
        rail,
        footer,
        attachments,
        attachmentsLabel: t3("taskForm.attachments.label")
      },
      /* @__PURE__ */ createElement3("div", { className: "flex items-center justify-between" }, /* @__PURE__ */ createElement3("h3", { className: "text-[11px] font-medium text-muted-foreground" }, t3("projectTodo.detail.description")), /* @__PURE__ */ createElement3(
        "button",
        {
          type: "button",
          onClick: () => setEditionMd((v) => !v),
          className: "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11.5px] text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
        },
        editionMd ? /* @__PURE__ */ createElement3(Eye, { className: "size-3", "aria-hidden": true }) : /* @__PURE__ */ createElement3(Pencil, { className: "size-3", "aria-hidden": true }),
        editionMd ? t3("projectTodo.detail.preview") : t3("projectTodo.detail.edit")
      )),
      editionMd ? /* @__PURE__ */ createElement3(
        Textarea2,
        {
          value: description,
          onChange: (e) => setDescription(e.target.value),
          rows: 16,
          placeholder: t3("projectTodo.detail.descriptionPlaceholder"),
          className: "min-h-[16rem] flex-1 font-mono text-[12px]"
        }
      ) : (
        // `chat-bubble` carries the typography of rendered markdown
        // (globals.css): reusing it avoids a second set of styles that would
        // drift from the chat's.
        /* @__PURE__ */ createElement3(
          "div",
          {
            className: "chat-bubble min-h-[6rem] text-[13px]",
            dangerouslySetInnerHTML: { __html: mdToSafeHtml(description) }
          }
        )
      )
    )
  );
}

// src/product-todo-form.tsx
function ProductTodoForm() {
  const host = useTodoForm3();
  if (!host) return null;
  return host.mode === "edit" && host.item ? /* @__PURE__ */ createElement4(ProjectTodoDetail, null) : /* @__PURE__ */ createElement4(ProjectTodoCreate, null);
}
export {
  ProductTodoForm
};
