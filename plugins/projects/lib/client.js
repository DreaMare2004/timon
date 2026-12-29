// src/client.tsx
import { installPackageStyles, registerCockpitCard, scopedToPackage } from "@timon/system";

// timon:styles
var styles_default = ":where([data-timon-in-projects]) .visible, :where([data-timon-in-projects]).visible {\nvisibility: visible\n}\n:where([data-timon-in-projects]) .relative, :where([data-timon-in-projects]).relative {\nposition: relative\n}\n:where([data-timon-in-projects]) .block, :where([data-timon-in-projects]).block {\ndisplay: block\n}\n:where([data-timon-in-projects]) .h-full, :where([data-timon-in-projects]).h-full {\nheight: 100%\n}\n:where([data-timon-in-projects]) :is(.space-y-0\\.5 > :not([hidden]) ~ :not([hidden])), :where([data-timon-in-projects]):is(.space-y-0\\.5 > :not([hidden]) ~ :not([hidden])) {\n--tw-space-y-reverse: 0;\nmargin-top: calc(0.125rem * calc(1 - var(--tw-space-y-reverse)));\nmargin-bottom: calc(0.125rem * var(--tw-space-y-reverse))\n}\n:where([data-timon-in-projects]) .overflow-y-auto, :where([data-timon-in-projects]).overflow-y-auto {\noverflow-y: auto\n}\n:where([data-timon-in-projects]) .truncate, :where([data-timon-in-projects]).truncate {\noverflow: hidden;\ntext-overflow: ellipsis;\nwhite-space: nowrap\n}\n:where([data-timon-in-projects]) .rounded, :where([data-timon-in-projects]).rounded {\nborder-radius: calc(var(--radius) * 0.4)\n}\n:where([data-timon-in-projects]) .p-3, :where([data-timon-in-projects]).p-3 {\npadding: 0.75rem\n}\n:where([data-timon-in-projects]) .px-1\\.5, :where([data-timon-in-projects]).px-1\\.5 {\npadding-left: 0.375rem;\npadding-right: 0.375rem\n}\n:where([data-timon-in-projects]) .py-2\\.5, :where([data-timon-in-projects]).py-2\\.5 {\npadding-top: 0.625rem;\npadding-bottom: 0.625rem\n}\n:where([data-timon-in-projects]) .text-sm, :where([data-timon-in-projects]).text-sm {\nfont-size: 0.875rem;\nline-height: 1.25rem\n}\n:where([data-timon-in-projects]) .text-muted-foreground, :where([data-timon-in-projects]).text-muted-foreground {\ncolor: hsl(var(--muted-foreground))\n}\n:where([data-timon-in-projects]) .underline, :where([data-timon-in-projects]).underline {\ntext-decoration-line: underline\n}\n:where([data-timon-in-projects]) .filter, :where([data-timon-in-projects]).filter {\nfilter: var(--tw-blur) var(--tw-brightness) var(--tw-contrast) var(--tw-grayscale) var(--tw-hue-rotate) var(--tw-invert) var(--tw-saturate) var(--tw-sepia) var(--tw-drop-shadow)\n}\n@keyframes enter {\nfrom {\nopacity: var(--tw-enter-opacity, 1);\ntransform: translate3d(var(--tw-enter-translate-x, 0), var(--tw-enter-translate-y, 0), 0) scale3d(var(--tw-enter-scale, 1), var(--tw-enter-scale, 1), var(--tw-enter-scale, 1)) rotate(var(--tw-enter-rotate, 0))\n}\n}\n@keyframes exit {\nto {\nopacity: var(--tw-exit-opacity, 1);\ntransform: translate3d(var(--tw-exit-translate-x, 0), var(--tw-exit-translate-y, 0), 0) scale3d(var(--tw-exit-scale, 1), var(--tw-exit-scale, 1), var(--tw-exit-scale, 1)) rotate(var(--tw-exit-rotate, 0))\n}\n}\n:where([data-timon-in-projects]) .running, :where([data-timon-in-projects]).running {\nanimation-play-state: running\n}\n:where([data-timon-in-projects]) .hover\\:bg-muted:hover, :where([data-timon-in-projects]).hover\\:bg-muted:hover {\nbackground-color: hsl(var(--muted))\n}\n:where([data-timon-in-projects]) .focus-visible\\:ring-2:focus-visible, :where([data-timon-in-projects]).focus-visible\\:ring-2:focus-visible {\n--tw-ring-offset-shadow: var(--tw-ring-inset) 0 0 0 var(--tw-ring-offset-width) var(--tw-ring-offset-color);\n--tw-ring-shadow: var(--tw-ring-inset) 0 0 0 calc(2px + var(--tw-ring-offset-width)) var(--tw-ring-color);\nbox-shadow: var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow, 0 0 #0000)\n}\n:where([data-timon-in-projects]) .focus-visible\\:ring-ring:focus-visible, :where([data-timon-in-projects]).focus-visible\\:ring-ring:focus-visible {\n--tw-ring-color: hsl(var(--ring))\n}";

// src/overview.tsx
import { createElement, useEffect, useState } from "react";
import { ChatLink } from "@timon/system";

// src/strings.ts
import { createTranslator } from "@timon/ui";

// locales/de.json
var de_default = {
  loading: "Wird geladen...",
  failed: "Laden fehlgeschlagen.",
  empty: "Noch keine Projekte. Erstelle ein Projekt.",
  widget: {
    title: "Projektübersicht",
    description: "Deine Projekte; ein Klick öffnet das Projekt unter Agenten."
  }
};

// locales/en.json
var en_default = {
  loading: "Loading...",
  failed: "Unable to load.",
  empty: "No projects yet. Create a project.",
  widget: {
    title: "Projects overview",
    description: "Your projects; a click opens the project in Agents."
  }
};

// locales/es.json
var es_default = {
  loading: "Cargando...",
  failed: "No se pudo cargar.",
  empty: "Aún no hay proyectos. Crea un proyecto.",
  widget: {
    title: "Resumen de proyectos",
    description: "Tus proyectos; un clic abre el proyecto en Agentes."
  }
};

// locales/fr.json
var fr_default = {
  loading: "Chargement...",
  failed: "Chargement impossible.",
  empty: "Aucun projet. Créez un projet.",
  widget: {
    title: "Aperçu des projets",
    description: "Vos projets ; un clic ouvre le projet dans Agents."
  }
};

// locales/it.json
var it_default = {
  loading: "Caricamento...",
  failed: "Impossibile caricare.",
  empty: "Ancora nessun progetto. Crea un progetto.",
  widget: {
    title: "Panoramica dei progetti",
    description: "I tuoi progetti; un clic apre il progetto in Agents."
  }
};

// locales/ja.json
var ja_default = {
  loading: "読み込み中...",
  failed: "読み込めません。",
  empty: "プロジェクトはまだありません。プロジェクトを作成してください。",
  widget: {
    title: "プロジェクトの概要",
    description: "あなたのプロジェクト。クリックで「エージェント」にプロジェクトが開きます。"
  }
};

// locales/ko.json
var ko_default = {
  loading: "불러오는 중...",
  failed: "불러올 수 없습니다.",
  empty: "아직 프로젝트가 없습니다. 프로젝트를 만드세요.",
  widget: {
    title: "프로젝트 개요",
    description: "내 프로젝트. 클릭하면 에이전트에서 프로젝트가 열립니다."
  }
};

// locales/nl.json
var nl_default = {
  loading: "Laden...",
  failed: "Laden mislukt.",
  empty: "Nog geen projecten. Maak een project aan.",
  widget: {
    title: "Projectoverzicht",
    description: "Je projecten; een klik opent het project in Agents."
  }
};

// locales/pl.json
var pl_default = {
  loading: "Wczytywanie...",
  failed: "Nie udało się wczytać.",
  empty: "Brak projektów. Utwórz projekt.",
  widget: {
    title: "Przegląd projektów",
    description: "Twoje projekty; kliknięcie otwiera projekt w Agentach."
  }
};

// locales/pt-BR.json
var pt_BR_default = {
  loading: "Carregando...",
  failed: "Não foi possível carregar.",
  empty: "Nenhum projeto ainda. Crie um projeto.",
  widget: {
    title: "Visão geral dos projetos",
    description: "Seus projetos; um clique abre o projeto em Agentes."
  }
};

// locales/zh-CN.json
var zh_CN_default = {
  loading: "正在加载…",
  failed: "无法加载。",
  empty: "暂无项目。请先创建一个项目。",
  widget: {
    title: "项目概览",
    description: "查看你的项目；点击即可在「智能体」页面打开项目。"
  }
};

// src/strings.ts
var t = createTranslator({ de: de_default, en: en_default, es: es_default, fr: fr_default, it: it_default, ja: ja_default, ko: ko_default, nl: nl_default, pl: pl_default, "pt-BR": pt_BR_default, "zh-CN": zh_CN_default });

// src/overview.tsx
function ProjectsOverview() {
  const [projects, setProjects] = useState([]);
  const [state, setState] = useState("loading");
  useEffect(() => {
    const abort = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/ui/projects", { cache: "no-store", signal: abort.signal });
        if (!response.ok) throw new Error();
        const body = await response.json();
        setProjects(Array.isArray(body.projects) ? body.projects : []);
        setState("ready");
      } catch {
        if (!abort.signal.aborted) setState("error");
      }
    }
    void load();
    const timer = setInterval(() => void load(), 3e4);
    return () => {
      abort.abort();
      clearInterval(timer);
    };
  }, []);
  return /* @__PURE__ */ createElement("div", { className: "h-full overflow-y-auto p-3 text-sm" }, state !== "ready" ? /* @__PURE__ */ createElement("p", { role: "status", className: "text-muted-foreground" }, t(state === "loading" ? "loading" : "failed")) : projects.length === 0 ? /* @__PURE__ */ createElement(ChatLink, { href: "/projects", className: "text-muted-foreground underline" }, t("empty")) : /* @__PURE__ */ createElement("ul", { className: "space-y-0.5" }, projects.map((project) => /* @__PURE__ */ createElement("li", { key: project.slug }, /* @__PURE__ */ createElement(ChatLink, { className: "block truncate rounded px-1.5 py-2.5 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring", href: `/agents?project=${encodeURIComponent(project.slug)}` }, project.name || project.slug)))));
}

// src/client.tsx
var PLUGIN = "projects";
var PICTO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 9a2 2 0 0 1 2-2H9l2 2h7.5a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><path d="M6.5 7V5.5a1.5 1.5 0 0 1 1.5-1.5h3l1.5 1.5H18a1.5 1.5 0 0 1 1.5 1.5V9"/></svg>';
function apply(ctx) {
  ctx.effect(() => installPackageStyles(PLUGIN, styles_default));
  registerCockpitCard(ctx, {
    key: "overview",
    widget: {
      title: t("widget.title"),
      description: t("widget.description"),
      icon: PICTO,
      zone: "gauche",
      height: 300,
      minHeight: 150,
      // The place a person gave the card while this was a module.
      formerIds: ["plugin:@timon/projects:overview"]
    },
    Component: scopedToPackage(PLUGIN, ProjectsOverview)
  });
}
export {
  apply
};
