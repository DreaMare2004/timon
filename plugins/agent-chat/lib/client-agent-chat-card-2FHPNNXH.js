import {
  Scope
} from "/api/ui/plugin-bundles/agent-chat/client-chunk-DQYCDJZ3.js";
import {
  AgentPicker,
  CircleUserRound,
  Copy,
  Crown,
  OctagonX,
  Plus,
  Settings2,
  Trash2,
  UserPen
} from "/api/ui/plugin-bundles/agent-chat/client-chunk-PPRRBLEF.js";
import {
  customizationOf,
  customizeAgent,
  instanceModes,
  removeAgent,
  shownAgent,
  t
} from "/api/ui/plugin-bundles/agent-chat/client-chunk-C7TBGLG2.js";

// src/agent-chat-card.tsx
import { createElement as createElement5, useCallback, useEffect as useEffect2, useMemo, useState as useState3 } from "react";
import { apiErrorMessage, cn as cn3, confirmAction, Tile } from "@timon/ui";
import {
  AgentConversation,
  agentFace as agentFace2,
  AGENTS_CHANGED_EVENT,
  DuplicateAgentDialog,
  findAgent,
  openAgentEditor as openAgentEditor2,
  RenameAgentDialog,
  toast,
  useAgents,
  useProjects
} from "@timon/system";

// src/agent-add.tsx
import { createElement, Fragment, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn, NativeViewCover } from "@timon/ui";
var LARGEUR = 264;
var MARGE = 8;
var HAUTEUR_UTILE = 300;
function AgentAdd({
  agents,
  projets,
  excluded,
  onAdd
}) {
  const bouton = useRef(null);
  const panneau = useRef(null);
  const [ouvert, setOuvert] = useState(false);
  const [position, setPosition] = useState({});
  useEffect(() => {
    if (!ouvert) return;
    const dehors = (e) => {
      const cible = e.target;
      if (panneau.current?.contains(cible) || bouton.current?.contains(cible)) return;
      setOuvert(false);
    };
    const defilement = (e) => {
      if (panneau.current?.contains(e.target)) return;
      setOuvert(false);
    };
    const fermer = () => setOuvert(false);
    document.addEventListener("mousedown", dehors);
    window.addEventListener("scroll", defilement, true);
    window.addEventListener("resize", fermer);
    return () => {
      document.removeEventListener("mousedown", dehors);
      window.removeEventListener("scroll", defilement, true);
      window.removeEventListener("resize", fermer);
    };
  }, [ouvert]);
  const basculer = () => {
    if (ouvert || !bouton.current) {
      setOuvert(false);
      return;
    }
    const r = bouton.current.getBoundingClientRect();
    const left = Math.min(
      Math.max(r.left + r.width / 2 - LARGEUR / 2, MARGE),
      window.innerWidth - LARGEUR - MARGE
    );
    const dessous = window.innerHeight - r.bottom;
    setPosition(
      dessous < HAUTEUR_UTILE && r.top > dessous ? { left, bottom: window.innerHeight - r.top + 6 } : { left, top: r.bottom + 6 }
    );
    setOuvert(true);
  };
  const refermer = () => {
    setOuvert(false);
    bouton.current?.focus();
  };
  return /* @__PURE__ */ createElement(Fragment, null, /* @__PURE__ */ createElement(
    "button",
    {
      ref: bouton,
      type: "button",
      title: t("agentChat.addAgent"),
      "aria-label": t("agentChat.addAgent"),
      "aria-haspopup": "dialog",
      "aria-expanded": ouvert,
      onClick: basculer,
      className: cn(
        "grid size-7 shrink-0 place-items-center rounded-full border border-dashed outline-none transition-colors",
        "focus-visible:ring-2 focus-visible:ring-primary",
        ouvert ? "border-primary/70 text-primary" : "border-border text-muted-foreground/60 hover:border-primary/50 hover:text-primary"
      )
    },
    /* @__PURE__ */ createElement(Plus, { className: "size-3.5" })
  ), ouvert && createPortal(
    /* @__PURE__ */ createElement(Scope, null, /* @__PURE__ */ createElement(
      "div",
      {
        ref: panneau,
        role: "dialog",
        "aria-label": t("agentChat.addAgent"),
        style: { ...position, width: LARGEUR },
        className: cn(
          "fixed z-50 rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-xl",
          "animate-in fade-in-0 zoom-in-95 duration-150 motion-reduce:animate-none"
        )
      },
      /* @__PURE__ */ createElement(NativeViewCover, null),
      /* @__PURE__ */ createElement(
        AgentPicker,
        {
          agents,
          projects: projets,
          excluded,
          open: true,
          autoFocus: true,
          onPick: (agent) => {
            onAdd(agent);
            refermer();
          },
          onEscape: refermer
        }
      )
    )),
    document.body
  ));
}

// src/agent-context-menu.tsx
import { createElement as createElement2 } from "react";
import { DropdownMenuItem } from "@timon/ui";
import { AgentMenuActions, AgentPointerMenu, openAgentEditor, useCan } from "@timon/system";
function useChangeAvatar() {
  const allowed = useCan("agents:manage") === true;
  return allowed ? (agent) => openAgentEditor({ agent, tab: "avatar" }) : void 0;
}
function AgentContextMenu({
  target,
  onCustomize,
  onChangeAvatar,
  onEdit,
  onDuplicate,
  onRemove,
  onStop,
  onMakeMain,
  onRename,
  role = null,
  onClose
}) {
  return /* @__PURE__ */ createElement2(AgentPointerMenu, { x: target.x, y: target.y, label: target.agent, onClose }, /* @__PURE__ */ createElement2(DropdownMenuItem, { onSelect: onCustomize }, /* @__PURE__ */ createElement2(UserPen, { "aria-hidden": true }), t("agentChat.menu.customize")), onChangeAvatar && /* @__PURE__ */ createElement2(DropdownMenuItem, { "data-menu-change-avatar": true, onSelect: onChangeAvatar }, /* @__PURE__ */ createElement2(CircleUserRound, { "aria-hidden": true }), t("agentChat.menu.changeAvatar")), /* @__PURE__ */ createElement2(DropdownMenuItem, { onSelect: onEdit }, /* @__PURE__ */ createElement2(Settings2, { "aria-hidden": true }), t("agentChat.menu.edit")), /* @__PURE__ */ createElement2(AgentMenuActions, { agent: { name: target.agent, role }, onRename }), /* @__PURE__ */ createElement2(DropdownMenuItem, { onSelect: onDuplicate }, /* @__PURE__ */ createElement2(Copy, { "aria-hidden": true }), t("agentChat.menu.duplicate")), /* @__PURE__ */ createElement2(DropdownMenuItem, { onSelect: onMakeMain }, /* @__PURE__ */ createElement2(Crown, { "aria-hidden": true }), t("agentChat.menu.makeMain")), /* @__PURE__ */ createElement2(DropdownMenuItem, { variant: "destructive", className: "mt-2", onSelect: onStop }, /* @__PURE__ */ createElement2(OctagonX, { "aria-hidden": true }), t("agentChat.menu.stop")), /* @__PURE__ */ createElement2(DropdownMenuItem, { variant: "destructive", onSelect: onRemove }, /* @__PURE__ */ createElement2(Trash2, { "aria-hidden": true }), t("agentChat.menu.remove")));
}

// src/agent-shortcuts.tsx
import { createElement as createElement3, useRef as useRef2 } from "react";
import { cn as cn2 } from "@timon/ui";
import { agentFace, FaceAgent, faceFrame } from "@timon/system";
function AgentShortcuts({
  modes,
  active,
  agents,
  projets = [],
  onSelect,
  onContextMenu
}) {
  const groupe = useRef2(null);
  const naviguer = (e) => {
    const pas = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    const boutons = Array.from(groupe.current?.querySelectorAll("button") ?? []);
    if (boutons.length === 0) return;
    const courant = boutons.indexOf(document.activeElement);
    let cible;
    if (pas !== void 0) cible = (Math.max(courant, 0) + pas + boutons.length) % boutons.length;
    else if (e.key === "Home") cible = 0;
    else if (e.key === "End") cible = boutons.length - 1;
    else return;
    e.preventDefault();
    boutons[cible]?.focus();
  };
  return /* @__PURE__ */ createElement3(
    "div",
    {
      ref: groupe,
      role: "group",
      "aria-label": t("agentChat.shortcuts"),
      onKeyDown: naviguer,
      className: "flex max-h-[6.5rem] min-w-0 flex-wrap items-center justify-center gap-1.5 overflow-y-auto p-2"
    },
    modes.map((mode) => /* @__PURE__ */ createElement3(
      ShortcutAvatar,
      {
        key: mode.value,
        mode,
        visage: agentFace(mode.value, agents, projets, mode.avatar),
        pressed: mode.value === active,
        onSelect,
        onContextMenu
      }
    ))
  );
}
function ShortcutAvatar({
  mode,
  visage,
  pressed,
  onSelect,
  onContextMenu
}) {
  return /* @__PURE__ */ createElement3(
    "button",
    {
      type: "button",
      title: mode.label,
      "aria-label": t("agentChat.shortcut", { name: mode.label }),
      "aria-pressed": pressed,
      "aria-current": pressed ? "true" : void 0,
      tabIndex: pressed ? 0 : -1,
      onClick: () => onSelect(mode.value),
      onContextMenu: onContextMenu ? (e) => {
        e.preventDefault();
        onContextMenu(mode.value, e);
      } : void 0,
      className: cn2(
        "grid shrink-0 place-items-center rounded-full outline-none",
        faceFrame(visage, "overflow-hidden border bg-card"),
        "transition-[width,height,opacity,box-shadow,border-color] duration-200 ease-out motion-reduce:transition-none",
        "focus-visible:ring-2 focus-visible:ring-primary",
        // A mascot says it is the current one by its size alone: no circle around it.
        pressed ? cn2("size-10", faceFrame(visage, "border-primary/70 shadow-[0_0_0_2px_hsl(var(--primary)/0.35),0_0_16px_-2px_hsl(var(--primary)/0.6)]")) : cn2("size-7 opacity-65 hover:opacity-100 focus-visible:opacity-100", faceFrame(visage, "border-border hover:border-primary/50"))
      )
    },
    /* @__PURE__ */ createElement3(FaceAgent, { visage, agent: mode.value, className: pressed ? "text-sm" : "text-[11px]" })
  );
}

// src/customize-agent-dialog.tsx
import { createElement as createElement4, useState as useState2 } from "react";
import { Button, Dialog, DialogContent, DialogDescription, DialogTitle, Input } from "@timon/ui";
import { LogoField } from "@timon/system";
function CustomizeAgentDialog({
  agent,
  initial,
  visage,
  onSave,
  onClose
}) {
  const [label, setLabel] = useState2(initial.label);
  const [avatar, setAvatar] = useState2(initial.avatar);
  return /* @__PURE__ */ createElement4(Dialog, { open: true, onOpenChange: (open) => {
    if (!open) onClose();
  } }, /* @__PURE__ */ createElement4(DialogContent, { className: "max-w-md" }, /* @__PURE__ */ createElement4(DialogTitle, null, t("agentChat.customize.title")), /* @__PURE__ */ createElement4(DialogDescription, null, t("agentChat.customize.description", { name: agent })), /* @__PURE__ */ createElement4(Scope, null, /* @__PURE__ */ createElement4(
    "form",
    {
      className: "flex flex-col gap-4 [&_.flex-wrap]:flex-nowrap",
      onSubmit: (e) => {
        e.preventDefault();
        onSave({ label, avatar });
      }
    },
    /* @__PURE__ */ createElement4("label", { className: "flex flex-col gap-1.5" }, /* @__PURE__ */ createElement4("span", { className: "text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground" }, t("agentChat.customize.nickname")), /* @__PURE__ */ createElement4(Input, { value: label, placeholder: agent, onChange: (e) => setLabel(e.target.value), autoFocus: true })),
    /* @__PURE__ */ createElement4("div", { className: "flex flex-col gap-1.5" }, /* @__PURE__ */ createElement4("span", { className: "text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground" }, t("agentChat.customize.photo")), /* @__PURE__ */ createElement4(
      LogoField,
      {
        value: avatar || visage.image || "",
        onChange: setAvatar,
        accent: visage.couleur,
        fallback: visage.glyphe,
        withValueInput: false,
        size: 72
      }
    )),
    /* @__PURE__ */ createElement4("div", { className: "flex items-center gap-2" }, /* @__PURE__ */ createElement4(Button, { type: "submit", size: "sm" }, t("agentChat.customize.save")), /* @__PURE__ */ createElement4(Button, { type: "button", size: "sm", variant: "outline", onClick: onClose }, t("agentChat.config.cancel")), /* @__PURE__ */ createElement4(
      Button,
      {
        type: "button",
        size: "sm",
        variant: "ghost",
        className: "ml-auto text-muted-foreground",
        onClick: () => {
          setLabel("");
          setAvatar("");
        }
      },
      t("agentChat.customize.reset")
    ))
  ))));
}

// src/agent-chat-card.tsx
async function arreterAgent(nom) {
  if (!await confirmAction({ title: t("agentChat.menu.stopConfirm", { name: nom }), confirmLabel: t("agentChat.menu.stopNow"), destructive: true })) return;
  try {
    const res = await fetch("/api/ui/stop", {
      method: "POST",
      cache: "no-store",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ agent: nom })
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const error = apiErrorMessage(data, { status: res.status });
      toast.error(t("agentChat.menu.stopFailed", { name: nom, error }));
      return;
    }
    const report = data;
    toast.success(t("agentChat.menu.stopped", {
      name: nom,
      missions: report.missions.length,
      messages: report.messages.length,
      tasks: report.tasks.length,
      triggers: report.triggers.length,
      runs: report.workflow_runs?.length ?? 0,
      workflows: report.workflows?.length ?? 0
    }));
  } catch (err) {
    toast.error(t("agentChat.menu.stopFailed", { name: nom, error: err.message }));
  }
}
async function definirOrchestratrice(nom) {
  try {
    const res = await fetch("/api/ui/agents/main", {
      method: "PUT",
      cache: "no-store",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: nom })
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const error = apiErrorMessage(data, { status: res.status });
      toast.error(t("agentChat.menu.makeMainFailed", { name: nom, error }));
      return;
    }
    toast.success(t("agentChat.menu.makeMainDone", { name: nom }));
  } catch (err) {
    toast.error(t("agentChat.menu.makeMainFailed", { name: nom, error: err.message }));
  }
}
function AgentChatCard({
  instance,
  onSave,
  onDelete,
  handle,
  editing = false,
  className
}) {
  const [selection, setSelection] = useState3(instance.agent);
  const [menu, setMenu] = useState3(null);
  const changeAvatar = useChangeAvatar();
  const [personnalise, setPersonnalise] = useState3(null);
  const [duplique, setDuplique] = useState3(null);
  const [renameOf, setRenameOf] = useState3(null);
  const agents = useAgents();
  const projets = useProjects();
  const modes = useMemo(() => instanceModes(instance), [instance]);
  const onCard = useMemo(() => new Set(modes.map((m) => m.value.toLowerCase())), [modes]);
  const agent = shownAgent(instance, selection);
  useEffect2(() => {
    const onAgentsChanged = (event) => {
      const rename = event.detail;
      if (rename) setSelection((current) => current === rename.oldName ? rename.newName : current);
    };
    window.addEventListener(AGENTS_CHANGED_EVENT, onAgentsChanged);
    return () => window.removeEventListener(AGENTS_CHANGED_EVENT, onAgentsChanged);
  }, []);
  const changerAgent = useCallback((nom) => {
    setSelection(nom);
  }, []);
  const retirer = useCallback((nom) => {
    const suivante = removeAgent(instance, nom);
    if (suivante) onSave(suivante);
    else onDelete();
  }, [instance, onSave, onDelete]);
  return /* @__PURE__ */ createElement5(
    Tile,
    {
      className: cn3(className),
      bodyClassName: "p-0",
      actions: editing ? handle : void 0
    },
    /* @__PURE__ */ createElement5("div", { className: "flex min-h-0 flex-1 flex-col" }, /* @__PURE__ */ createElement5("div", { className: "flex shrink-0 items-center justify-center pr-2" }, /* @__PURE__ */ createElement5(
      AgentShortcuts,
      {
        modes,
        active: agent,
        agents,
        projets,
        onSelect: changerAgent,
        onContextMenu: (nom, e) => setMenu({ agent: nom, x: e.clientX, y: e.clientY })
      }
    ), /* @__PURE__ */ createElement5(
      AgentAdd,
      {
        agents,
        projets,
        excluded: onCard,
        onAdd: (nom) => onSave({ ...instance, subAgents: [...instance.subAgents, { agent: nom }] })
      }
    )), /* @__PURE__ */ createElement5("div", { className: "min-h-0 flex-1" }, /* @__PURE__ */ createElement5(AgentConversation, { key: agent, agent }))),
    menu && /* @__PURE__ */ createElement5(
      AgentContextMenu,
      {
        target: menu,
        role: findAgent(agents, menu.agent)?.role,
        onClose: () => setMenu(null),
        onCustomize: () => setPersonnalise(menu.agent),
        onChangeAvatar: changeAvatar ? () => changeAvatar(menu.agent) : void 0,
        onEdit: () => openAgentEditor2({ agent: menu.agent }),
        onDuplicate: () => setDuplique(menu.agent),
        onRename: setRenameOf,
        onRemove: () => retirer(menu.agent),
        onStop: () => {
          void arreterAgent(menu.agent);
        },
        onMakeMain: () => {
          void definirOrchestratrice(menu.agent);
        }
      }
    ),
    duplique && /* @__PURE__ */ createElement5(DuplicateAgentDialog, { source: duplique, onClose: () => setDuplique(null) }),
    renameOf && /* @__PURE__ */ createElement5(RenameAgentDialog, { agent: renameOf, onClose: () => setRenameOf(null) }),
    personnalise && /* @__PURE__ */ createElement5(
      CustomizeAgentDialog,
      {
        agent: personnalise,
        initial: customizationOf(instance, personnalise),
        visage: agentFace2(personnalise, agents, projets),
        onClose: () => setPersonnalise(null),
        onSave: (valeur) => {
          onSave(customizeAgent(instance, personnalise, valeur));
          setPersonnalise(null);
        }
      }
    )
  );
}
export {
  AgentChatCard
};
