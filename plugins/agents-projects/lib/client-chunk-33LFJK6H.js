// ../../app/node_modules/lucide-react/dist/esm/createLucideIcon.js
import { forwardRef as forwardRef2, createElement as createElement2 } from "react";

// ../../app/node_modules/lucide-react/dist/esm/shared/src/utils.js
var toKebabCase = (string) => string.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
var mergeClasses = (...classes) => classes.filter((className, index, array) => {
  return Boolean(className) && className.trim() !== "" && array.indexOf(className) === index;
}).join(" ").trim();

// ../../app/node_modules/lucide-react/dist/esm/Icon.js
import { forwardRef, createElement } from "react";

// ../../app/node_modules/lucide-react/dist/esm/defaultAttributes.js
var defaultAttributes = {
  xmlns: "http://www.w3.org/2000/svg",
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round"
};

// ../../app/node_modules/lucide-react/dist/esm/Icon.js
var Icon = forwardRef(
  ({
    color = "currentColor",
    size = 24,
    strokeWidth = 2,
    absoluteStrokeWidth,
    className = "",
    children,
    iconNode,
    ...rest
  }, ref) => {
    return createElement(
      "svg",
      {
        ref,
        ...defaultAttributes,
        width: size,
        height: size,
        stroke: color,
        strokeWidth: absoluteStrokeWidth ? Number(strokeWidth) * 24 / Number(size) : strokeWidth,
        className: mergeClasses("lucide", className),
        ...rest
      },
      [
        ...iconNode.map(([tag, attrs]) => createElement(tag, attrs)),
        ...Array.isArray(children) ? children : [children]
      ]
    );
  }
);

// ../../app/node_modules/lucide-react/dist/esm/createLucideIcon.js
var createLucideIcon = (iconName, iconNode) => {
  const Component = forwardRef2(
    ({ className, ...props }, ref) => createElement2(Icon, {
      ref,
      iconNode,
      className: mergeClasses(`lucide-${toKebabCase(iconName)}`, className),
      ...props
    })
  );
  Component.displayName = `${iconName}`;
  return Component;
};

// ../../app/node_modules/lucide-react/dist/esm/icons/archive.js
var Archive = createLucideIcon("Archive", [
  ["rect", { width: "20", height: "5", x: "2", y: "3", rx: "1", key: "1wp1u1" }],
  ["path", { d: "M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8", key: "1s80jp" }],
  ["path", { d: "M10 12h4", key: "a56b0p" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/eye-off.js
var EyeOff = createLucideIcon("EyeOff", [
  [
    "path",
    {
      d: "M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49",
      key: "ct8e1f"
    }
  ],
  ["path", { d: "M14.084 14.158a3 3 0 0 1-4.242-4.242", key: "151rxh" }],
  [
    "path",
    {
      d: "M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143",
      key: "13bj9a"
    }
  ],
  ["path", { d: "m2 2 20 20", key: "1ooewy" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/folder-kanban.js
var FolderKanban = createLucideIcon("FolderKanban", [
  [
    "path",
    {
      d: "M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z",
      key: "1fr9dc"
    }
  ],
  ["path", { d: "M8 10v4", key: "tgpxqk" }],
  ["path", { d: "M12 10v2", key: "hh53o1" }],
  ["path", { d: "M16 10v6", key: "1d6xys" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/search.js
var Search = createLucideIcon("Search", [
  ["circle", { cx: "11", cy: "11", r: "8", key: "4ej97u" }],
  ["path", { d: "m21 21-4.3-4.3", key: "1qie3q" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/activity.js
var Activity = createLucideIcon("Activity", [
  [
    "path",
    {
      d: "M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2",
      key: "169zse"
    }
  ]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/check.js
var Check = createLucideIcon("Check", [["path", { d: "M20 6 9 17l-5-5", key: "1gmf2c" }]]);

// ../../app/node_modules/lucide-react/dist/esm/icons/chevron-down.js
var ChevronDown = createLucideIcon("ChevronDown", [
  ["path", { d: "m6 9 6 6 6-6", key: "qrunsl" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/chevron-up.js
var ChevronUp = createLucideIcon("ChevronUp", [["path", { d: "m18 15-6-6-6 6", key: "153udz" }]]);

// ../../app/node_modules/lucide-react/dist/esm/icons/circle-alert.js
var CircleAlert = createLucideIcon("CircleAlert", [
  ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
  ["line", { x1: "12", x2: "12", y1: "8", y2: "12", key: "1pkeuh" }],
  ["line", { x1: "12", x2: "12.01", y1: "16", y2: "16", key: "4dfq90" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/ellipsis.js
var Ellipsis = createLucideIcon("Ellipsis", [
  ["circle", { cx: "12", cy: "12", r: "1", key: "41hilf" }],
  ["circle", { cx: "19", cy: "12", r: "1", key: "1wjl8i" }],
  ["circle", { cx: "5", cy: "12", r: "1", key: "1pcz8c" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/eye.js
var Eye = createLucideIcon("Eye", [
  [
    "path",
    {
      d: "M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0",
      key: "1nclc0"
    }
  ],
  ["circle", { cx: "12", cy: "12", r: "3", key: "1v7zrd" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/layers.js
var Layers = createLucideIcon("Layers", [
  [
    "path",
    {
      d: "m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z",
      key: "8b97xw"
    }
  ],
  ["path", { d: "m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65", key: "dd6zsq" }],
  ["path", { d: "m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65", key: "ep9fru" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/layout-grid.js
var LayoutGrid = createLucideIcon("LayoutGrid", [
  ["rect", { width: "7", height: "7", x: "3", y: "3", rx: "1", key: "1g98yp" }],
  ["rect", { width: "7", height: "7", x: "14", y: "3", rx: "1", key: "6d4xhi" }],
  ["rect", { width: "7", height: "7", x: "14", y: "14", rx: "1", key: "nxv5o0" }],
  ["rect", { width: "7", height: "7", x: "3", y: "14", rx: "1", key: "1bb6yr" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/list-filter.js
var ListFilter = createLucideIcon("ListFilter", [
  ["path", { d: "M3 6h18", key: "d0wm0j" }],
  ["path", { d: "M7 12h10", key: "b7w52i" }],
  ["path", { d: "M10 18h4", key: "1ulq68" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/list.js
var List = createLucideIcon("List", [
  ["path", { d: "M3 12h.01", key: "nlz23k" }],
  ["path", { d: "M3 18h.01", key: "1tta3j" }],
  ["path", { d: "M3 6h.01", key: "1rqtza" }],
  ["path", { d: "M8 12h13", key: "1za7za" }],
  ["path", { d: "M8 18h13", key: "1lx6n3" }],
  ["path", { d: "M8 6h13", key: "ik3vkj" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/loader-circle.js
var LoaderCircle = createLucideIcon("LoaderCircle", [
  ["path", { d: "M21 12a9 9 0 1 1-6.219-8.56", key: "13zald" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/message-square.js
var MessageSquare = createLucideIcon("MessageSquare", [
  ["path", { d: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z", key: "1lielz" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/pencil.js
var Pencil = createLucideIcon("Pencil", [
  [
    "path",
    {
      d: "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",
      key: "1a8usu"
    }
  ],
  ["path", { d: "m15 5 4 4", key: "1mk7zo" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/square-terminal.js
var SquareTerminal = createLucideIcon("SquareTerminal", [
  ["path", { d: "m7 11 2-2-2-2", key: "1lz0vl" }],
  ["path", { d: "M11 13h4", key: "1p7l4v" }],
  ["rect", { width: "18", height: "18", x: "3", y: "3", rx: "2", ry: "2", key: "1m3agn" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/trash-2.js
var Trash2 = createLucideIcon("Trash2", [
  ["path", { d: "M3 6h18", key: "d0wm0j" }],
  ["path", { d: "M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6", key: "4alrt4" }],
  ["path", { d: "M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2", key: "v07s0e" }],
  ["line", { x1: "10", x2: "10", y1: "11", y2: "17", key: "1uufr5" }],
  ["line", { x1: "14", x2: "14", y1: "11", y2: "17", key: "xtxkd" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/x.js
var X = createLucideIcon("X", [
  ["path", { d: "M18 6 6 18", key: "1bl5f8" }],
  ["path", { d: "m6 6 12 12", key: "d8bk6v" }]
]);

// src/strings.ts
import { createTranslator } from "@timon/ui";

// locales/de.json
var de_default = {
  agentsGrid: {
    archivedProjects: "archiviert · {count}",
    band: {
      bulk: {
        done: "{count, plural, one {# Projekt erledigt} other {# Projekte erledigt}}",
        doneWithFailures: "{done} erledigt · {failed} fehlgeschlagen",
        oneByOne: "In jedem Projekt einzeln zu bestätigen",
        running: "{done}/{total}…"
      },
      filter: "Nur anzeigen: {label}",
      filterBar: "Aktiver Filter",
      layout: {
        cards: "Karten",
        label: "Ansicht",
        list: "Liste"
      },
      showAll: "Alle anzeigen",
      showing: "{count, plural, one {# Projekt angezeigt} other {# Projekte angezeigt}}",
      signals: {
        hide: "Hinweise ausblenden (Git, Container…)",
        label: "Hinweise",
        show: "Hinweise einblenden (Git, Container…)"
      },
      sort: {
        activity: "Aktivität",
        current: "Sortierung: {mode}",
        label: "Sortierung",
        name: "Name",
        urgency: "Dringlichkeit"
      },
      title: "Zu erledigen"
    },
    card: {
      actions: "Aktionen für {name}",
      agentTip: "{name} · {role}",
      archived: "Archiviert",
      atWork: "{count, plural, one {# Agent bei der Arbeit} other {# Agenten bei der Arbeit}}",
      decideCommands: "Über die wartenden Befehle mit {name} entscheiden",
      decideCommandsHere: "Projekt öffnen, um die wartenden Befehle zu sehen",
      edit: "Projekt bearbeiten",
      hidden: "In der Übersicht ausgeblendet",
      moreAgents: "{count, plural, one {# weiterer Agent} other {# weitere Agenten}}",
      open: "{name} öffnen",
      openTerminal: "Terminal in seinem Ordner öffnen",
      terminalRefused: "Auf dieser Seite kann kein Terminal geöffnet werden."
    },
    filterProject: "Projekt filtern…",
    hiddenProjects: "ausgeblendet · {count}",
    hideArchivedProjects: "Archivierte Projekte wieder ausblenden",
    hideHiddenProjects: "Zurückgestellte Projekte wieder ausblenden",
    hideProject: "Dieses Projekt im Raster ausblenden",
    loading: "Wird geladen…",
    noMatchingProject: "Kein Projekt entspricht dem Filter.",
    openAgent: "{name} öffnen",
    showArchivedProjects: "Archivierte Projekte anzeigen",
    showHiddenProjects: "Ausgeblendete Projekte anzeigen",
    showProject: "Dieses Projekt anzeigen",
    workspaceBar: {
      all: "Alle",
      label: "Arbeitsbereiche"
    }
  },
  agentsPage: {
    actionFailed: "Die Änderung konnte nicht angewendet werden: {error}",
    confirmApply: "Bestätigen",
    confirmNoPole: "kein Arbeitsbereich",
    removedProject: "Projekt {project} ist in keinem Arbeitsbereich mehr",
    undo: "Rückgängig",
    undone: "Änderung rückgängig gemacht"
  },
  agentsViews: {
    projects: "Projekte",
    workspaceActions: "Aktionen für {name}"
  },
  confirmDialog: {
    delete: "Löschen"
  },
  nav: {
    projects: "Projekte"
  },
  projectSections: {
    asleepSince: "Seit mehr als 30 Tagen keine Aktivität",
    collapse: "Einklappen",
    counts: "{projects, plural, one {# Projekt} other {# Projekte}} · {agents, plural, one {# Agent} other {# Agenten}}",
    curve: "{count, plural, one {# Mission} other {# Missionen}} in den letzten 7 Tagen",
    edit: "Bearbeiten",
    empty: "Noch kein Projekt.",
    emptyDrop: "Noch kein Projekt. Lege hier eine Projektkarte ab, um sie in diesen Arbeitsbereich zu verschieben.",
    expand: "Ausklappen",
    fold: "{count, plural, one {# ruhendes Projekt} other {# ruhende Projekte}} einklappen",
    lead: "Leitung: {name}",
    show: "{count, plural, one {# ruhendes Projekt} other {# ruhende Projekte}} anzeigen",
    unsorted: "Einzuordnen",
    working: "{count, number} bei der Arbeit"
  }
};

// locales/en.json
var en_default = {
  agentsGrid: {
    archivedProjects: "archived · {count}",
    band: {
      bulk: {
        done: "{count, plural, one {# project done} other {# projects done}}",
        doneWithFailures: "{done} done · {failed} failed",
        oneByOne: "Confirmed on each project",
        running: "{done}/{total}…"
      },
      filter: "Show only: {label}",
      filterBar: "Active filter",
      layout: {
        cards: "Cards",
        label: "Layout",
        list: "List"
      },
      showAll: "Show all",
      showing: "{count, plural, one {# project shown} other {# projects shown}}",
      signals: {
        hide: "Hide the indications (git, containers…)",
        label: "Indications",
        show: "Show the indications (git, containers…)"
      },
      sort: {
        activity: "Activity",
        current: "Sort: {mode}",
        label: "Sort",
        name: "Name",
        urgency: "Urgency"
      },
      title: "To do"
    },
    card: {
      actions: "Actions for {name}",
      agentTip: "{name} · {role}",
      archived: "Archived",
      atWork: "{count, plural, one {# agent at work} other {# agents at work}}",
      decideCommands: "Decide the waiting commands with {name}",
      decideCommandsHere: "Open the project to see the waiting commands",
      edit: "Edit the project",
      hidden: "Hidden from the grid",
      moreAgents: "{count, plural, one {# more agent} other {# more agents}}",
      open: "Open {name}",
      openTerminal: "Open a terminal in its folder",
      terminalRefused: "No terminal can open on this page."
    },
    filterProject: "Filter a project…",
    hiddenProjects: "hidden · {count}",
    hideArchivedProjects: "Hide archived projects again",
    hideHiddenProjects: "Hide the set-aside projects again",
    hideProject: "Hide this project from the grid",
    loading: "Loading…",
    noMatchingProject: "No project matches the filter.",
    openAgent: "Open {name}",
    showArchivedProjects: "Show archived projects",
    showHiddenProjects: "Show hidden projects",
    showProject: "Show this project",
    workspaceBar: {
      all: "All",
      label: "Workspaces"
    }
  },
  agentsPage: {
    actionFailed: "Could not apply the change: {error}",
    confirmApply: "Confirm",
    confirmNoPole: "no workspace",
    removedProject: "Project {project} is no longer in a workspace",
    undo: "Undo",
    undone: "Change undone"
  },
  agentsViews: {
    projects: "Projects",
    workspaceActions: "Actions for {name}"
  },
  confirmDialog: {
    delete: "Delete"
  },
  nav: {
    projects: "Projects"
  },
  projectSections: {
    asleepSince: "No activity for more than 30 days",
    collapse: "Collapse",
    counts: "{projects, plural, one {# project} other {# projects}} · {agents, plural, one {# agent} other {# agents}}",
    curve: "{count, plural, one {# mission} other {# missions}} over the last 7 days",
    edit: "Edit",
    empty: "No project yet.",
    emptyDrop: "No project yet. Drop a project card here to move it into this workspace.",
    expand: "Expand",
    fold: "Fold {count, plural, one {# sleeping project} other {# sleeping projects}}",
    lead: "Lead: {name}",
    show: "Show {count, plural, one {# sleeping project} other {# sleeping projects}}",
    unsorted: "To sort",
    working: "{count, number} at work"
  }
};

// locales/es.json
var es_default = {
  agentsGrid: {
    archivedProjects: "archivados · {count}",
    band: {
      bulk: {
        done: "{count, plural, one {# proyecto hecho} other {# proyectos hechos}}",
        doneWithFailures: "{done} hechos · {failed} con error",
        oneByOne: "Se confirma en cada proyecto",
        running: "{done}/{total}…"
      },
      filter: "Mostrar solo: {label}",
      filterBar: "Filtro activo",
      layout: {
        cards: "Tarjetas",
        label: "Vista",
        list: "Lista"
      },
      showAll: "Mostrar todo",
      showing: "{count, plural, one {# proyecto mostrado} other {# proyectos mostrados}}",
      signals: {
        hide: "Ocultar las indicaciones (git, contenedores…)",
        label: "Indicaciones",
        show: "Mostrar las indicaciones (git, contenedores…)"
      },
      sort: {
        activity: "Actividad",
        current: "Orden: {mode}",
        label: "Orden",
        name: "Nombre",
        urgency: "Urgencia"
      },
      title: "Por hacer"
    },
    card: {
      actions: "Acciones de {name}",
      agentTip: "{name} · {role}",
      archived: "Archivado",
      atWork: "{count, plural, one {# agente trabajando} other {# agentes trabajando}}",
      decideCommands: "Decidir los comandos en espera con {name}",
      decideCommandsHere: "Abre el proyecto para ver los comandos en espera",
      edit: "Editar el proyecto",
      hidden: "Oculto en la cuadrícula",
      moreAgents: "{count, plural, one {# agente más} other {# agentes más}}",
      open: "Abrir {name}",
      openTerminal: "Abrir un terminal en su carpeta",
      terminalRefused: "No se puede abrir ningún terminal en esta página."
    },
    filterProject: "Filtrar un proyecto…",
    hiddenProjects: "ocultos · {count}",
    hideArchivedProjects: "Volver a ocultar los proyectos archivados",
    hideHiddenProjects: "Volver a ocultar los proyectos apartados",
    hideProject: "Ocultar este proyecto de la cuadrícula",
    loading: "Cargando…",
    noMatchingProject: "Ningún proyecto coincide con el filtro.",
    openAgent: "Abrir {name}",
    showArchivedProjects: "Mostrar los proyectos archivados",
    showHiddenProjects: "Mostrar proyectos ocultos",
    showProject: "Mostrar este proyecto",
    workspaceBar: {
      all: "Todos",
      label: "Espacios de trabajo"
    }
  },
  agentsPage: {
    actionFailed: "No se pudo aplicar el cambio: {error}",
    confirmApply: "Confirmar",
    confirmNoPole: "sin espacio de trabajo",
    removedProject: "El proyecto {project} ya no está en ningún espacio de trabajo",
    undo: "Deshacer",
    undone: "Cambio deshecho"
  },
  agentsViews: {
    projects: "Proyectos",
    workspaceActions: "Acciones de {name}"
  },
  confirmDialog: {
    delete: "Eliminar"
  },
  nav: {
    projects: "Proyectos"
  },
  projectSections: {
    asleepSince: "Sin actividad desde hace más de 30 días",
    collapse: "Contraer",
    counts: "{projects, plural, one {# proyecto} other {# proyectos}} · {agents, plural, one {# agente} other {# agentes}}",
    curve: "{count, plural, one {# misión} other {# misiones}} en los últimos 7 días",
    edit: "Editar",
    empty: "Aún no hay proyectos.",
    emptyDrop: "Aún no hay proyectos. Suelta aquí la tarjeta de un proyecto para moverlo a este espacio de trabajo.",
    expand: "Expandir",
    fold: "Contraer {count, plural, one {# proyecto inactivo} other {# proyectos inactivos}}",
    lead: "Responsable: {name}",
    show: "Mostrar {count, plural, one {# proyecto inactivo} other {# proyectos inactivos}}",
    unsorted: "Por clasificar",
    working: "{count, number} trabajando"
  }
};

// locales/fr.json
var fr_default = {
  agentsGrid: {
    archivedProjects: "archivés · {count}",
    band: {
      bulk: {
        done: "{count, plural, one {# projet traité} other {# projets traités}}",
        doneWithFailures: "{done} traités · {failed} en échec",
        oneByOne: "À confirmer projet par projet",
        running: "{done}/{total}…"
      },
      filter: "N'afficher que : {label}",
      filterBar: "Filtre actif",
      layout: {
        cards: "Cartes",
        label: "Affichage",
        list: "Liste"
      },
      showAll: "Tout afficher",
      showing: "{count, plural, one {# projet affiché} other {# projets affichés}}",
      signals: {
        hide: "Masquer les indications (git, conteneurs…)",
        label: "Indications",
        show: "Afficher les indications (git, conteneurs…)"
      },
      sort: {
        activity: "Activité",
        current: "Tri : {mode}",
        label: "Tri",
        name: "Nom",
        urgency: "Urgence"
      },
      title: "À traiter"
    },
    card: {
      actions: "Actions du projet {name}",
      agentTip: "{name} · {role}",
      archived: "Archivé",
      atWork: "{count, plural, one {# agent au travail} other {# agents au travail}}",
      decideCommands: "Trancher les commandes en attente avec {name}",
      decideCommandsHere: "Ouvrir le projet pour voir les commandes en attente",
      edit: "Modifier le projet",
      hidden: "Masqué de la grille",
      moreAgents: "{count, plural, one {# autre agent} other {# autres agents}}",
      open: "Ouvrir {name}",
      openTerminal: "Ouvrir un terminal dans son dossier",
      terminalRefused: "Aucun terminal ne peut s'ouvrir sur cette page."
    },
    filterProject: "Filtrer un projet…",
    hiddenProjects: "masqués · {count}",
    hideArchivedProjects: "Masquer à nouveau les projets archivés",
    hideHiddenProjects: "Masquer à nouveau les projets mis de côté",
    hideProject: "Masquer ce projet de la grille",
    loading: "Chargement…",
    noMatchingProject: "Aucun projet ne correspond au filtre.",
    openAgent: "Ouvrir {name}",
    showArchivedProjects: "Afficher les projets archivés",
    showHiddenProjects: "Afficher les projets masqués",
    showProject: "Réafficher ce projet",
    workspaceBar: {
      all: "Tous",
      label: "Workspaces"
    }
  },
  agentsPage: {
    actionFailed: "Modification impossible : {error}",
    confirmApply: "Valider",
    confirmNoPole: "sans workspace",
    removedProject: "Le projet {project} n'est plus dans un workspace",
    undo: "Annuler",
    undone: "Modification annulée"
  },
  agentsViews: {
    projects: "Projets",
    workspaceActions: "Actions pour {name}"
  },
  confirmDialog: {
    delete: "Supprimer"
  },
  nav: {
    projects: "Projets"
  },
  projectSections: {
    asleepSince: "Aucune activité depuis plus de 30 jours",
    collapse: "Replier",
    counts: "{projects, plural, one {# projet} other {# projets}} · {agents, plural, one {# agent} other {# agents}}",
    curve: "{count, plural, one {# mission} other {# missions}} sur les 7 derniers jours",
    edit: "Modifier",
    empty: "Aucun projet pour l’instant.",
    emptyDrop: "Aucun projet pour l’instant. Déposez ici la carte d’un projet pour le ranger dans ce workspace.",
    expand: "Déplier",
    fold: "Replier {count, plural, one {# projet endormi} other {# projets endormis}}",
    lead: "Agent principal : {name}",
    show: "Afficher {count, plural, one {# projet endormi} other {# projets endormis}}",
    unsorted: "À ranger",
    working: "{count, number} au travail"
  }
};

// locales/it.json
var it_default = {
  agentsGrid: {
    archivedProjects: "archiviati · {count}",
    band: {
      bulk: {
        done: "{count, plural, one {# progetto completato} other {# progetti completati}}",
        doneWithFailures: "{done} completati · {failed} non riusciti",
        oneByOne: "Da confermare progetto per progetto",
        running: "{done}/{total}…"
      },
      filter: "Mostra solo: {label}",
      filterBar: "Filtro attivo",
      layout: {
        cards: "Schede",
        label: "Vista",
        list: "Elenco"
      },
      showAll: "Mostra tutto",
      showing: "{count, plural, one {# progetto mostrato} other {# progetti mostrati}}",
      signals: {
        hide: "Nascondi le indicazioni (git, container…)",
        label: "Indicazioni",
        show: "Mostra le indicazioni (git, container…)"
      },
      sort: {
        activity: "Attività",
        current: "Ordine: {mode}",
        label: "Ordine",
        name: "Nome",
        urgency: "Urgenza"
      },
      title: "Da fare"
    },
    card: {
      actions: "Azioni per {name}",
      agentTip: "{name} · {role}",
      archived: "Archiviato",
      atWork: "{count, plural, one {# agente al lavoro} other {# agenti al lavoro}}",
      decideCommands: "Decidi i comandi in attesa con {name}",
      decideCommandsHere: "Apri il progetto per vedere i comandi in attesa",
      edit: "Modifica il progetto",
      hidden: "Nascosto dalla griglia",
      moreAgents: "{count, plural, one {# altro agente} other {# altri agenti}}",
      open: "Apri {name}",
      openTerminal: "Apri un terminale nella sua cartella",
      terminalRefused: "In questa pagina non si può aprire alcun terminale."
    },
    filterProject: "Filtra un progetto…",
    hiddenProjects: "nascosti · {count}",
    hideArchivedProjects: "Nascondi di nuovo i progetti archiviati",
    hideHiddenProjects: "Nascondi di nuovo i progetti messi da parte",
    hideProject: "Nascondi questo progetto dalla griglia",
    loading: "Caricamento…",
    noMatchingProject: "Nessun progetto corrisponde al filtro.",
    openAgent: "Apri {name}",
    showArchivedProjects: "Mostra i progetti archiviati",
    showHiddenProjects: "Mostra i progetti nascosti",
    showProject: "Mostra questo progetto",
    workspaceBar: {
      all: "Tutti",
      label: "Aree di lavoro"
    }
  },
  agentsPage: {
    actionFailed: "Impossibile applicare la modifica: {error}",
    confirmApply: "Conferma",
    confirmNoPole: "nessuna area di lavoro",
    removedProject: "Il progetto {project} non è più in un'area di lavoro",
    undo: "Annulla",
    undone: "Modifica annullata"
  },
  agentsViews: {
    projects: "Progetti",
    workspaceActions: "Azioni per {name}"
  },
  confirmDialog: {
    delete: "Elimina"
  },
  nav: {
    projects: "Progetti"
  },
  projectSections: {
    asleepSince: "Nessuna attività da più di 30 giorni",
    collapse: "Comprimi",
    counts: "{projects, plural, one {# progetto} other {# progetti}} · {agents, plural, one {# agente} other {# agenti}}",
    curve: "{count, plural, one {# missione} other {# missioni}} negli ultimi 7 giorni",
    edit: "Modifica",
    empty: "Ancora nessun progetto.",
    emptyDrop: "Ancora nessun progetto. Rilascia qui la scheda di un progetto per spostarlo in quest’area di lavoro.",
    expand: "Espandi",
    fold: "Comprimi {count, plural, one {# progetto inattivo} other {# progetti inattivi}}",
    lead: "Responsabile: {name}",
    show: "Mostra {count, plural, one {# progetto inattivo} other {# progetti inattivi}}",
    unsorted: "Da ordinare",
    working: "{count, number} al lavoro"
  }
};

// locales/ja.json
var ja_default = {
  agentsGrid: {
    archivedProjects: "アーカイブ済み · {count}",
    band: {
      bulk: {
        done: "{count, plural, other {#件のプロジェクトが完了}}",
        doneWithFailures: "{done}件完了 · {failed}件失敗",
        oneByOne: "プロジェクトごとに確認します",
        running: "{done}/{total}…"
      },
      filter: "これだけを表示: {label}",
      filterBar: "有効なフィルター",
      layout: {
        cards: "カード",
        label: "表示形式",
        list: "リスト"
      },
      showAll: "すべて表示",
      showing: "{count, plural, other {#件のプロジェクトを表示中}}",
      signals: {
        hide: "インジケーターを隠す(git、コンテナ…)",
        label: "インジケーター",
        show: "インジケーターを表示(git、コンテナ…)"
      },
      sort: {
        activity: "アクティビティ",
        current: "並べ替え: {mode}",
        label: "並べ替え",
        name: "名前",
        urgency: "緊急度"
      },
      title: "要対応"
    },
    card: {
      actions: "{name}の操作",
      agentTip: "{name} · {role}",
      archived: "アーカイブ済み",
      atWork: "{count, plural, other {#体のエージェントが作業中}}",
      decideCommands: "保留中のコマンドを{name}で判断する",
      decideCommandsHere: "プロジェクトを開いて保留中のコマンドを確認",
      edit: "プロジェクトを編集",
      hidden: "グリッドで非表示",
      moreAgents: "{count, plural, other {他#体のエージェント}}",
      open: "{name}を開く",
      openTerminal: "フォルダーでターミナルを開く",
      terminalRefused: "このページではターミナルを開けません。"
    },
    filterProject: "プロジェクトを絞り込む…",
    hiddenProjects: "非表示 · {count}",
    hideArchivedProjects: "アーカイブ済みプロジェクトを再び隠す",
    hideHiddenProjects: "除外したプロジェクトを再び隠す",
    hideProject: "このプロジェクトをグリッドから隠す",
    loading: "読み込み中…",
    noMatchingProject: "条件に一致するプロジェクトはありません。",
    openAgent: "{name} を開く",
    showArchivedProjects: "アーカイブ済みプロジェクトを表示",
    showHiddenProjects: "非表示のプロジェクトを表示",
    showProject: "このプロジェクトを表示",
    workspaceBar: {
      all: "すべて",
      label: "ワークスペース"
    }
  },
  agentsPage: {
    actionFailed: "変更を適用できませんでした: {error}",
    confirmApply: "確認",
    confirmNoPole: "ワークスペースなし",
    removedProject: "プロジェクト {project} はワークスペースから外れました",
    undo: "元に戻す",
    undone: "変更を元に戻しました"
  },
  agentsViews: {
    projects: "プロジェクト",
    workspaceActions: "{name}の操作"
  },
  confirmDialog: {
    delete: "削除"
  },
  nav: {
    projects: "プロジェクト"
  },
  projectSections: {
    asleepSince: "30日以上アクティビティなし",
    collapse: "折りたたむ",
    counts: "{projects, plural, other {#件のプロジェクト}} · {agents, plural, other {#体のエージェント}}",
    curve: "過去7日間に{count, plural, other {#件のミッション}}",
    edit: "編集",
    empty: "プロジェクトはまだありません。",
    emptyDrop: "プロジェクトはまだありません。ここにプロジェクトのカードをドロップすると、このワークスペースに移動します。",
    expand: "展開",
    fold: "{count, plural, other {休止中の#件のプロジェクト}}を折りたたむ",
    lead: "リーダー: {name}",
    show: "{count, plural, other {休止中の#件のプロジェクト}}を表示",
    unsorted: "未整理",
    working: "{count, number}体が作業中"
  }
};

// locales/ko.json
var ko_default = {
  agentsGrid: {
    archivedProjects: "보관됨 · {count}",
    band: {
      bulk: {
        done: "{count, plural, other {프로젝트 #개 완료}}",
        doneWithFailures: "{done}개 완료 · {failed}개 실패",
        oneByOne: "프로젝트마다 확인합니다",
        running: "{done}/{total}…"
      },
      filter: "이것만 표시: {label}",
      filterBar: "적용된 필터",
      layout: {
        cards: "카드",
        label: "보기 방식",
        list: "목록"
      },
      showAll: "모두 표시",
      showing: "{count, plural, other {프로젝트 #개 표시 중}}",
      signals: {
        hide: "표시 항목 숨기기(git, 컨테이너…)",
        label: "표시 항목",
        show: "표시 항목 보기(git, 컨테이너…)"
      },
      sort: {
        activity: "활동",
        current: "정렬: {mode}",
        label: "정렬",
        name: "이름",
        urgency: "긴급도"
      },
      title: "할 일"
    },
    card: {
      actions: "{name} 작업",
      agentTip: "{name} · {role}",
      archived: "보관됨",
      atWork: "{count, plural, other {에이전트 #개 작업 중}}",
      decideCommands: "대기 중인 명령을 {name}에서 결정",
      decideCommandsHere: "대기 중인 명령을 보려면 프로젝트를 여세요",
      edit: "프로젝트 편집",
      hidden: "그리드에서 숨김",
      moreAgents: "{count, plural, other {에이전트 #개 더}}",
      open: "{name} 열기",
      openTerminal: "해당 폴더에서 터미널 열기",
      terminalRefused: "이 페이지에서는 터미널을 열 수 없습니다."
    },
    filterProject: "프로젝트 필터…",
    hiddenProjects: "숨김 · {count}",
    hideArchivedProjects: "보관된 프로젝트 다시 숨기기",
    hideHiddenProjects: "제외한 프로젝트 다시 숨기기",
    hideProject: "그리드에서 이 프로젝트 숨기기",
    loading: "불러오는 중…",
    noMatchingProject: "필터와 일치하는 프로젝트가 없습니다.",
    openAgent: "{name} 열기",
    showArchivedProjects: "보관된 프로젝트 표시",
    showHiddenProjects: "숨긴 프로젝트 표시",
    showProject: "이 프로젝트 표시",
    workspaceBar: {
      all: "전체",
      label: "워크스페이스"
    }
  },
  agentsPage: {
    actionFailed: "변경을 적용할 수 없습니다: {error}",
    confirmApply: "확인",
    confirmNoPole: "워크스페이스 없음",
    removedProject: "프로젝트 {project}은(는) 더 이상 워크스페이스에 속하지 않습니다",
    undo: "실행 취소",
    undone: "변경이 취소되었습니다"
  },
  agentsViews: {
    projects: "프로젝트",
    workspaceActions: "{name} 작업"
  },
  confirmDialog: {
    delete: "삭제"
  },
  nav: {
    projects: "프로젝트"
  },
  projectSections: {
    asleepSince: "30일 넘게 활동 없음",
    collapse: "접기",
    counts: "{projects, plural, other {프로젝트 #개}} · {agents, plural, other {에이전트 #개}}",
    curve: "최근 7일간 {count, plural, other {미션 #개}}",
    edit: "편집",
    empty: "아직 프로젝트가 없습니다.",
    emptyDrop: "아직 프로젝트가 없습니다. 프로젝트 카드를 여기에 놓으면 이 워크스페이스로 옮겨집니다.",
    expand: "펼치기",
    fold: "{count, plural, other {휴면 프로젝트 #개}} 접기",
    lead: "리더: {name}",
    show: "{count, plural, other {휴면 프로젝트 #개}} 표시",
    unsorted: "미분류",
    working: "{count, number}개 작업 중"
  }
};

// locales/nl.json
var nl_default = {
  agentsGrid: {
    archivedProjects: "gearchiveerd · {count}",
    band: {
      bulk: {
        done: "{count, plural, one {# project klaar} other {# projecten klaar}}",
        doneWithFailures: "{done} klaar · {failed} mislukt",
        oneByOne: "Per project te bevestigen",
        running: "{done}/{total}…"
      },
      filter: "Alleen tonen: {label}",
      filterBar: "Actief filter",
      layout: {
        cards: "Kaarten",
        label: "Weergave",
        list: "Lijst"
      },
      showAll: "Alles tonen",
      showing: "{count, plural, one {# project getoond} other {# projecten getoond}}",
      signals: {
        hide: "Aanduidingen verbergen (git, containers…)",
        label: "Aanduidingen",
        show: "Aanduidingen tonen (git, containers…)"
      },
      sort: {
        activity: "Activiteit",
        current: "Sortering: {mode}",
        label: "Sortering",
        name: "Naam",
        urgency: "Urgentie"
      },
      title: "Te doen"
    },
    card: {
      actions: "Acties voor {name}",
      agentTip: "{name} · {role}",
      archived: "Gearchiveerd",
      atWork: "{count, plural, one {# agent aan het werk} other {# agents aan het werk}}",
      decideCommands: "Beslis over de wachtende opdrachten met {name}",
      decideCommandsHere: "Open het project om de wachtende opdrachten te zien",
      edit: "Project bewerken",
      hidden: "Verborgen in het raster",
      moreAgents: "{count, plural, one {nog # agent} other {nog # agents}}",
      open: "{name} openen",
      openTerminal: "Een terminal openen in de projectmap",
      terminalRefused: "Op deze pagina kan geen terminal worden geopend."
    },
    filterProject: "Project filteren…",
    hiddenProjects: "verborgen · {count}",
    hideArchivedProjects: "Gearchiveerde projecten weer verbergen",
    hideHiddenProjects: "Opzijgezette projecten weer verbergen",
    hideProject: "Dit project in het raster verbergen",
    loading: "Laden…",
    noMatchingProject: "Geen project komt overeen met het filter.",
    openAgent: "{name} openen",
    showArchivedProjects: "Gearchiveerde projecten tonen",
    showHiddenProjects: "Verborgen projecten tonen",
    showProject: "Dit project tonen",
    workspaceBar: {
      all: "Alle",
      label: "Werkruimtes"
    }
  },
  agentsPage: {
    actionFailed: "Kan de wijziging niet toepassen: {error}",
    confirmApply: "Bevestigen",
    confirmNoPole: "geen werkruimte",
    removedProject: "Project {project} zit niet meer in een werkruimte",
    undo: "Ongedaan maken",
    undone: "Wijziging ongedaan gemaakt"
  },
  agentsViews: {
    projects: "Projecten",
    workspaceActions: "Acties voor {name}"
  },
  confirmDialog: {
    delete: "Verwijderen"
  },
  nav: {
    projects: "Projecten"
  },
  projectSections: {
    asleepSince: "Al meer dan 30 dagen geen activiteit",
    collapse: "Inklappen",
    counts: "{projects, plural, one {# project} other {# projecten}} · {agents, plural, one {# agent} other {# agents}}",
    curve: "{count, plural, one {# missie} other {# missies}} in de laatste 7 dagen",
    edit: "Bewerken",
    empty: "Nog geen project.",
    emptyDrop: "Nog geen project. Zet hier een projectkaart neer om die naar deze werkruimte te verplaatsen.",
    expand: "Uitklappen",
    fold: "{count, plural, one {# slapend project} other {# slapende projecten}} inklappen",
    lead: "Leiding: {name}",
    show: "{count, plural, one {# slapend project} other {# slapende projecten}} tonen",
    unsorted: "In te delen",
    working: "{count, number} aan het werk"
  }
};

// locales/pl.json
var pl_default = {
  agentsGrid: {
    archivedProjects: "zarchiwizowane · {count}",
    band: {
      bulk: {
        done: "{count, plural, one {# projekt gotowy} few {# projekty gotowe} many {# projektów gotowych} other {# projektu gotowego}}",
        doneWithFailures: "{done} gotowe · {failed} nieudane",
        oneByOne: "Do potwierdzenia w każdym projekcie",
        running: "{done}/{total}…"
      },
      filter: "Pokaż tylko: {label}",
      filterBar: "Aktywny filtr",
      layout: {
        cards: "Karty",
        label: "Widok",
        list: "Lista"
      },
      showAll: "Pokaż wszystko",
      showing: "{count, plural, one {Widoczny # projekt} few {Widoczne # projekty} many {Widocznych # projektów} other {Widoczne # projektu}}",
      signals: {
        hide: "Ukryj wskazówki (git, kontenery…)",
        label: "Wskazówki",
        show: "Pokaż wskazówki (git, kontenery…)"
      },
      sort: {
        activity: "Aktywność",
        current: "Sortowanie: {mode}",
        label: "Sortowanie",
        name: "Nazwa",
        urgency: "Pilność"
      },
      title: "Do zrobienia"
    },
    card: {
      actions: "Działania dla {name}",
      agentTip: "{name} · {role}",
      archived: "Zarchiwizowany",
      atWork: "{count, plural, one {# agent pracuje} few {# agenty pracują} many {# agentów pracuje} other {# agenta pracuje}}",
      decideCommands: "Zdecyduj o oczekujących poleceniach z {name}",
      decideCommandsHere: "Otwórz projekt, aby zobaczyć oczekujące polecenia",
      edit: "Edytuj projekt",
      hidden: "Ukryty w siatce",
      moreAgents: "{count, plural, one {jeszcze # agent} few {jeszcze # agenty} many {jeszcze # agentów} other {jeszcze # agenta}}",
      open: "Otwórz {name}",
      openTerminal: "Otwórz terminal w jego folderze",
      terminalRefused: "Na tej stronie nie można otworzyć terminala."
    },
    filterProject: "Filtruj projekty…",
    hiddenProjects: "ukryte · {count}",
    hideArchivedProjects: "Ponownie ukryj zarchiwizowane projekty",
    hideHiddenProjects: "Ponownie ukryj odłożone projekty",
    hideProject: "Ukryj ten projekt w siatce",
    loading: "Wczytywanie…",
    noMatchingProject: "Żaden projekt nie pasuje do filtra.",
    openAgent: "Otwórz {name}",
    showArchivedProjects: "Pokaż zarchiwizowane projekty",
    showHiddenProjects: "Pokaż ukryte projekty",
    showProject: "Pokaż ten projekt",
    workspaceBar: {
      all: "Wszystkie",
      label: "Obszary robocze"
    }
  },
  agentsPage: {
    actionFailed: "Nie udało się zastosować zmiany: {error}",
    confirmApply: "Potwierdź",
    confirmNoPole: "bez obszaru roboczego",
    removedProject: "Projekt {project} nie należy już do żadnego obszaru roboczego",
    undo: "Cofnij",
    undone: "Zmianę cofnięto"
  },
  agentsViews: {
    projects: "Projekty",
    workspaceActions: "Działania dla {name}"
  },
  confirmDialog: {
    delete: "Usuń"
  },
  nav: {
    projects: "Projekty"
  },
  projectSections: {
    asleepSince: "Brak aktywności od ponad 30 dni",
    collapse: "Zwiń",
    counts: "{projects, plural, one {# projekt} few {# projekty} many {# projektów} other {# projektu}} · {agents, plural, one {# agent} few {# agenty} many {# agentów} other {# agenta}}",
    curve: "{count, plural, one {# misja} few {# misje} many {# misji} other {# misji}} w ciągu ostatnich 7 dni",
    edit: "Edytuj",
    empty: "Brak projektów.",
    emptyDrop: "Brak projektów. Upuść tu kartę projektu, aby przenieść go do tego obszaru roboczego.",
    expand: "Rozwiń",
    fold: "Zwiń {count, plural, one {# uśpiony projekt} few {# uśpione projekty} many {# uśpionych projektów} other {# uśpionego projektu}}",
    lead: "Prowadzący: {name}",
    show: "Pokaż {count, plural, one {# uśpiony projekt} few {# uśpione projekty} many {# uśpionych projektów} other {# uśpionego projektu}}",
    unsorted: "Do uporządkowania",
    working: "Przy pracy: {count, number}"
  }
};

// locales/pt-BR.json
var pt_BR_default = {
  agentsGrid: {
    archivedProjects: "arquivados · {count}",
    band: {
      bulk: {
        done: "{count, plural, one {# projeto concluído} other {# projetos concluídos}}",
        doneWithFailures: "{done} concluídos · {failed} com falha",
        oneByOne: "A confirmar em cada projeto",
        running: "{done}/{total}…"
      },
      filter: "Mostrar só: {label}",
      filterBar: "Filtro ativo",
      layout: {
        cards: "Cartões",
        label: "Visualização",
        list: "Lista"
      },
      showAll: "Mostrar tudo",
      showing: "{count, plural, one {# projeto exibido} other {# projetos exibidos}}",
      signals: {
        hide: "Ocultar as indicações (git, contêineres…)",
        label: "Indicações",
        show: "Mostrar as indicações (git, contêineres…)"
      },
      sort: {
        activity: "Atividade",
        current: "Ordem: {mode}",
        label: "Ordem",
        name: "Nome",
        urgency: "Urgência"
      },
      title: "A fazer"
    },
    card: {
      actions: "Ações de {name}",
      agentTip: "{name} · {role}",
      archived: "Arquivado",
      atWork: "{count, plural, one {# agente trabalhando} other {# agentes trabalhando}}",
      decideCommands: "Decidir os comandos em espera com {name}",
      decideCommandsHere: "Abra o projeto para ver os comandos em espera",
      edit: "Editar o projeto",
      hidden: "Oculto na grade",
      moreAgents: "{count, plural, one {mais # agente} other {mais # agentes}}",
      open: "Abrir {name}",
      openTerminal: "Abrir um terminal na pasta dele",
      terminalRefused: "Nenhum terminal pode ser aberto nesta página."
    },
    filterProject: "Filtrar um projeto…",
    hiddenProjects: "ocultos · {count}",
    hideArchivedProjects: "Ocultar novamente os projetos arquivados",
    hideHiddenProjects: "Ocultar de novo os projetos deixados de lado",
    hideProject: "Ocultar este projeto da grade",
    loading: "Carregando…",
    noMatchingProject: "Nenhum projeto corresponde ao filtro.",
    openAgent: "Abrir {name}",
    showArchivedProjects: "Mostrar os projetos arquivados",
    showHiddenProjects: "Mostrar projetos ocultos",
    showProject: "Mostrar este projeto",
    workspaceBar: {
      all: "Todos",
      label: "Espaços de trabalho"
    }
  },
  agentsPage: {
    actionFailed: "Não foi possível aplicar a alteração: {error}",
    confirmApply: "Confirmar",
    confirmNoPole: "sem espaço de trabalho",
    removedProject: "O projeto {project} não está mais em um espaço de trabalho",
    undo: "Desfazer",
    undone: "Alteração desfeita"
  },
  agentsViews: {
    projects: "Projetos",
    workspaceActions: "Ações de {name}"
  },
  confirmDialog: {
    delete: "Excluir"
  },
  nav: {
    projects: "Projetos"
  },
  projectSections: {
    asleepSince: "Sem atividade há mais de 30 dias",
    collapse: "Recolher",
    counts: "{projects, plural, one {# projeto} other {# projetos}} · {agents, plural, one {# agente} other {# agentes}}",
    curve: "{count, plural, one {# missão} other {# missões}} nos últimos 7 dias",
    edit: "Editar",
    empty: "Nenhum projeto ainda.",
    emptyDrop: "Nenhum projeto ainda. Solte aqui o cartão de um projeto para movê-lo para este espaço de trabalho.",
    expand: "Expandir",
    fold: "Recolher {count, plural, one {# projeto inativo} other {# projetos inativos}}",
    lead: "Responsável: {name}",
    show: "Mostrar {count, plural, one {# projeto inativo} other {# projetos inativos}}",
    unsorted: "A organizar",
    working: "{count, number} trabalhando"
  }
};

// locales/zh-CN.json
var zh_CN_default = {
  agentsGrid: {
    archivedProjects: "已归档 · {count}",
    band: {
      bulk: {
        done: "{count, plural, other {# 个项目已完成}}",
        doneWithFailures: "{done} 个完成 · {failed} 个失败",
        oneByOne: "逐个项目确认",
        running: "{done}/{total}…"
      },
      filter: "仅显示：{label}",
      filterBar: "当前筛选",
      layout: {
        cards: "卡片",
        label: "布局",
        list: "列表"
      },
      showAll: "全部显示",
      showing: "{count, plural, other {显示 # 个项目}}",
      signals: {
        hide: "隐藏指示信息（git、容器…）",
        label: "指示信息",
        show: "显示指示信息（git、容器…）"
      },
      sort: {
        activity: "活跃度",
        current: "排序：{mode}",
        label: "排序",
        name: "名称",
        urgency: "紧急程度"
      },
      title: "待处理"
    },
    card: {
      actions: "{name} 的操作",
      agentTip: "{name} · {role}",
      archived: "已归档",
      atWork: "{count, plural, other {# 个智能体正在工作}}",
      decideCommands: "与 {name} 一起处理等待中的命令",
      decideCommandsHere: "打开项目以查看等待中的命令",
      edit: "编辑项目",
      hidden: "已从网格中隐藏",
      moreAgents: "{count, plural, other {另有 # 个智能体}}",
      open: "打开 {name}",
      openTerminal: "在其文件夹中打开终端",
      terminalRefused: "此页面无法打开终端。"
    },
    filterProject: "筛选项目…",
    hiddenProjects: "已隐藏 · {count} 个项目",
    hideArchivedProjects: "重新隐藏已归档的项目",
    hideHiddenProjects: "再次隐藏已隐藏的项目",
    hideProject: "在网格中隐藏此项目",
    loading: "正在加载…",
    noMatchingProject: "没有符合筛选条件的项目。",
    openAgent: "打开 {name}",
    showArchivedProjects: "显示已归档的项目",
    showHiddenProjects: "显示隐藏的项目",
    showProject: "显示此项目",
    workspaceBar: {
      all: "全部",
      label: "工作区"
    }
  },
  agentsPage: {
    actionFailed: "无法应用更改：{error}",
    confirmApply: "确认",
    confirmNoPole: "无工作区",
    removedProject: "项目 {project} 已移出工作区",
    undo: "撤销",
    undone: "已撤销更改"
  },
  agentsViews: {
    projects: "项目",
    workspaceActions: "{name} 的操作"
  },
  confirmDialog: {
    delete: "删除"
  },
  nav: {
    projects: "项目"
  },
  projectSections: {
    asleepSince: "超过 30 天没有活动",
    collapse: "收起",
    counts: "{projects, plural, other {# 个项目}} · {agents, plural, other {# 个智能体}}",
    curve: "最近 7 天 {count, plural, other {# 个任务}}",
    edit: "编辑",
    empty: "暂无项目。",
    emptyDrop: "暂无项目。将项目卡片拖到此处即可移入此工作区。",
    expand: "展开",
    fold: "收起 {count, plural, other {# 个休眠项目}}",
    lead: "负责人：{name}",
    show: "显示 {count, plural, other {# 个休眠项目}}",
    unsorted: "待整理",
    working: "{count, number} 个正在工作"
  }
};

// src/strings.ts
var t = createTranslator({ de: de_default, en: en_default, es: es_default, fr: fr_default, it: it_default, ja: ja_default, ko: ko_default, nl: nl_default, pl: pl_default, "pt-BR": pt_BR_default, "zh-CN": zh_CN_default });

export {
  Activity,
  Archive,
  Check,
  ChevronDown,
  ChevronUp,
  CircleAlert,
  Ellipsis,
  EyeOff,
  Eye,
  FolderKanban,
  Layers,
  LayoutGrid,
  ListFilter,
  List,
  LoaderCircle,
  MessageSquare,
  Pencil,
  Search,
  SquareTerminal,
  Trash2,
  X,
  t
};
