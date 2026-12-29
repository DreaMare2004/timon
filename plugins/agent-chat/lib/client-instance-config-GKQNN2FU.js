import {
  AgentPicker,
  ArrowDown,
  ArrowUp,
  X
} from "/api/ui/plugin-bundles/agent-chat/client-chunk-PPRRBLEF.js";
import {
  newInstanceId,
  t
} from "/api/ui/plugin-bundles/agent-chat/client-chunk-C7TBGLG2.js";

// src/instance-config.tsx
import { createElement, Fragment, useId, useMemo, useState } from "react";
import { cn } from "@timon/ui";
import { agentFace, FramedFace, useAgents, useProjects } from "@timon/system";
var CHAMP = "w-full rounded-lg border border-border bg-background/60 px-2.5 py-1.5 text-[12px] outline-none focus:border-primary/60 [@media_(pointer:coarse)]:text-[16px]";
var BOUTON_ICONE = "grid size-6 place-items-center rounded-md text-muted-foreground/70 transition-colors hover:text-primary disabled:opacity-30";
function deplacer(liste, index, delta) {
  const cible = index + delta;
  if (cible < 0 || cible >= liste.length) return liste;
  const suivante = [...liste];
  const [item] = suivante.splice(index, 1);
  if (item) suivante.splice(cible, 0, item);
  return suivante;
}
function InstanceConfig({
  instance,
  onSave,
  onCancel,
  onDelete
}) {
  const agents = useAgents();
  const projets = useProjects();
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [brouillon, setBrouillon] = useState(
    () => instance ?? { id: newInstanceId(), agent: "", title: "", avatar: "", zone: "", subAgents: [] }
  );
  const patch = (champs) => setBrouillon((b) => ({ ...b, ...champs }));
  const ajouterSousAgent = (agent) => patch({ subAgents: [...brouillon.subAgents, { agent }] });
  const onCard = useMemo(
    () => new Set([brouillon.agent, ...brouillon.subAgents.map((s) => s.agent)].map((n) => n.trim().toLowerCase())),
    [brouillon.agent, brouillon.subAgents]
  );
  return /* @__PURE__ */ createElement(
    "form",
    {
      className: "flex flex-col gap-3 p-3",
      onSubmit: async (e) => {
        e.preventDefault();
        if (saving || !brouillon.agent.trim()) return;
        setSaving(true);
        setSaveError(false);
        try {
          const ok = await onSave({
            ...brouillon,
            agent: brouillon.agent.trim()
          });
          setSaveError(ok === false);
        } catch {
          setSaveError(true);
        } finally {
          setSaving(false);
        }
      }
    },
    /* @__PURE__ */ createElement("label", { className: "flex flex-col gap-1" }, /* @__PURE__ */ createElement("span", { className: "text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground" }, t("agentChat.config.agent")), /* @__PURE__ */ createElement(
      ChoixAgent,
      {
        agents,
        value: brouillon.agent,
        onChange: (agent) => patch({ agent })
      }
    )),
    /* @__PURE__ */ createElement("label", { className: "flex flex-col gap-1" }, /* @__PURE__ */ createElement("span", { className: "text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground" }, t("agentChat.config.title")), /* @__PURE__ */ createElement(
      "input",
      {
        className: CHAMP,
        value: brouillon.title,
        placeholder: brouillon.agent || t("agentChat.config.titlePlaceholder"),
        onChange: (e) => patch({ title: e.target.value })
      }
    )),
    /* @__PURE__ */ createElement("div", { className: "flex flex-col gap-1.5" }, /* @__PURE__ */ createElement("span", { className: "text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground" }, t("agentChat.config.subAgents")), brouillon.subAgents.length === 0 ? /* @__PURE__ */ createElement("p", { className: "text-[11px] leading-snug text-muted-foreground/70" }, t("agentChat.config.subAgentsHint")) : /* @__PURE__ */ createElement("ul", { className: "flex flex-col gap-0.5" }, brouillon.subAgents.map((sous, index) => (
      // The name is the key: the list holds each agent once
      // (`normaliserSousAgents`, and the picker greys those present).
      /* @__PURE__ */ createElement(
        "li",
        {
          key: sous.agent,
          className: "group flex items-center gap-2 rounded-lg px-1.5 py-1 transition-colors hover:bg-muted/40"
        },
        /* @__PURE__ */ createElement(FramedFace, { visage: agentFace(sous.agent, agents, projets), className: "size-6", glyphClassName: "text-[10px]" }),
        /* @__PURE__ */ createElement("span", { className: "min-w-0 flex-1 truncate text-[12px]" }, sous.agent),
        /* @__PURE__ */ createElement(
          "button",
          {
            type: "button",
            className: BOUTON_ICONE,
            disabled: index === 0,
            onClick: () => patch({ subAgents: deplacer(brouillon.subAgents, index, -1) }),
            "aria-label": t("agentChat.config.moveUp", { name: sous.agent }),
            title: t("agentChat.config.moveUp", { name: sous.agent })
          },
          /* @__PURE__ */ createElement(ArrowUp, { className: "size-3.5" })
        ),
        /* @__PURE__ */ createElement(
          "button",
          {
            type: "button",
            className: BOUTON_ICONE,
            disabled: index === brouillon.subAgents.length - 1,
            onClick: () => patch({ subAgents: deplacer(brouillon.subAgents, index, 1) }),
            "aria-label": t("agentChat.config.moveDown", { name: sous.agent }),
            title: t("agentChat.config.moveDown", { name: sous.agent })
          },
          /* @__PURE__ */ createElement(ArrowDown, { className: "size-3.5" })
        ),
        /* @__PURE__ */ createElement(
          "button",
          {
            type: "button",
            className: cn(BOUTON_ICONE, "hover:text-destructive"),
            onClick: () => patch({ subAgents: brouillon.subAgents.filter((_, i) => i !== index) }),
            "aria-label": t("agentChat.config.removeSubAgent", { name: sous.agent }),
            title: t("agentChat.config.removeSubAgent", { name: sous.agent })
          },
          /* @__PURE__ */ createElement(X, { className: "size-3.5" })
        )
      )
    ))), /* @__PURE__ */ createElement(AgentPicker, { agents, projects: projets, excluded: onCard, onPick: ajouterSousAgent })),
    saveError && /* @__PURE__ */ createElement("p", { role: "alert", className: "text-xs text-destructive" }, t("agentChat.config.saveError")),
    /* @__PURE__ */ createElement("div", { className: "flex items-center gap-2 pt-1" }, /* @__PURE__ */ createElement(
      "button",
      {
        type: "submit",
        disabled: saving || brouillon.agent.trim() === "",
        className: cn(
          "rounded-lg border border-primary/60 bg-primary/15 px-3 py-1.5 text-[11px] font-medium text-primary",
          "transition-colors hover:bg-primary/25 disabled:cursor-not-allowed disabled:opacity-40"
        )
      },
      instance ? t("agentChat.config.save") : t("agentChat.config.create")
    ), /* @__PURE__ */ createElement(
      "button",
      {
        type: "button",
        onClick: onCancel,
        className: "rounded-lg border border-border px-3 py-1.5 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
      },
      t("agentChat.config.cancel")
    ), onDelete && /* @__PURE__ */ createElement(
      "button",
      {
        type: "button",
        onClick: onDelete,
        className: "ml-auto rounded-lg px-2 py-1.5 text-[11px] text-muted-foreground/70 transition-colors hover:text-destructive"
      },
      t("agentChat.config.delete")
    ))
  );
}
function ChoixAgent({
  agents,
  value,
  onChange
}) {
  const listeId = useId();
  return /* @__PURE__ */ createElement(Fragment, null, /* @__PURE__ */ createElement(
    "input",
    {
      className: CHAMP,
      list: listeId,
      value,
      placeholder: t("agentChat.config.agentPlaceholder"),
      onChange: (e) => onChange(e.target.value)
    }
  ), /* @__PURE__ */ createElement("datalist", { id: listeId }, agents.map((a) => /* @__PURE__ */ createElement("option", { key: a.name, value: a.name }))));
}
export {
  InstanceConfig
};
