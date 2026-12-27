// src/client.tsx
import { installPackageStyles, scopedToPackage, whileZoneVisible } from "@timon/system";

// timon:styles
var styles_default = ":where([data-timon-in-skills-widget]) .mb-1, :where([data-timon-in-skills-widget]).mb-1 {\nmargin-bottom: 0.25rem\n}\n:where([data-timon-in-skills-widget]) .flex, :where([data-timon-in-skills-widget]).flex {\ndisplay: flex\n}\n:where([data-timon-in-skills-widget]) .inline-flex, :where([data-timon-in-skills-widget]).inline-flex {\ndisplay: inline-flex\n}\n:where([data-timon-in-skills-widget]) .size-3, :where([data-timon-in-skills-widget]).size-3 {\nwidth: 0.75rem;\nheight: 0.75rem\n}\n:where([data-timon-in-skills-widget]) .size-3\\.5, :where([data-timon-in-skills-widget]).size-3\\.5 {\nwidth: 0.875rem;\nheight: 0.875rem\n}\n:where([data-timon-in-skills-widget]) .h-9, :where([data-timon-in-skills-widget]).h-9 {\nheight: 2.25rem\n}\n:where([data-timon-in-skills-widget]) .cursor-default, :where([data-timon-in-skills-widget]).cursor-default {\ncursor: default\n}\n:where([data-timon-in-skills-widget]) .flex-wrap, :where([data-timon-in-skills-widget]).flex-wrap {\nflex-wrap: wrap\n}\n:where([data-timon-in-skills-widget]) .items-center, :where([data-timon-in-skills-widget]).items-center {\nalign-items: center\n}\n:where([data-timon-in-skills-widget]) .justify-end, :where([data-timon-in-skills-widget]).justify-end {\njustify-content: flex-end\n}\n:where([data-timon-in-skills-widget]) .justify-between, :where([data-timon-in-skills-widget]).justify-between {\njustify-content: space-between\n}\n:where([data-timon-in-skills-widget]) .gap-0\\.5, :where([data-timon-in-skills-widget]).gap-0\\.5 {\ngap: 0.125rem\n}\n:where([data-timon-in-skills-widget]) .gap-1\\.5, :where([data-timon-in-skills-widget]).gap-1\\.5 {\ngap: 0.375rem\n}\n:where([data-timon-in-skills-widget]) .gap-2, :where([data-timon-in-skills-widget]).gap-2 {\ngap: 0.5rem\n}\n:where([data-timon-in-skills-widget]) :is(.space-y-2\\.5 > :not([hidden]) ~ :not([hidden])), :where([data-timon-in-skills-widget]):is(.space-y-2\\.5 > :not([hidden]) ~ :not([hidden])) {\n--tw-space-y-reverse: 0;\nmargin-top: calc(0.625rem * calc(1 - var(--tw-space-y-reverse)));\nmargin-bottom: calc(0.625rem * var(--tw-space-y-reverse))\n}\n:where([data-timon-in-skills-widget]) .rounded-md, :where([data-timon-in-skills-widget]).rounded-md {\nborder-radius: calc(var(--radius) * 0.8)\n}\n:where([data-timon-in-skills-widget]) .border, :where([data-timon-in-skills-widget]).border {\nborder-width: 1px\n}\n:where([data-timon-in-skills-widget]) .border-dashed, :where([data-timon-in-skills-widget]).border-dashed {\nborder-style: dashed\n}\n:where([data-timon-in-skills-widget]) .border-border, :where([data-timon-in-skills-widget]).border-border {\nborder-color: hsl(var(--border))\n}\n:where([data-timon-in-skills-widget]) .border-border\\/70, :where([data-timon-in-skills-widget]).border-border\\/70 {\nborder-color: hsl(var(--border) / 0.7)\n}\n:where([data-timon-in-skills-widget]) .border-primary, :where([data-timon-in-skills-widget]).border-primary {\nborder-color: hsl(var(--primary))\n}\n:where([data-timon-in-skills-widget]) .bg-muted\\/40, :where([data-timon-in-skills-widget]).bg-muted\\/40 {\nbackground-color: hsl(var(--muted) / 0.4)\n}\n:where([data-timon-in-skills-widget]) .bg-primary\\/15, :where([data-timon-in-skills-widget]).bg-primary\\/15 {\nbackground-color: hsl(var(--primary) / 0.15)\n}\n:where([data-timon-in-skills-widget]) .bg-transparent, :where([data-timon-in-skills-widget]).bg-transparent {\nbackground-color: transparent\n}\n:where([data-timon-in-skills-widget]) .px-2, :where([data-timon-in-skills-widget]).px-2 {\npadding-left: 0.5rem;\npadding-right: 0.5rem\n}\n:where([data-timon-in-skills-widget]) .px-3, :where([data-timon-in-skills-widget]).px-3 {\npadding-left: 0.75rem;\npadding-right: 0.75rem\n}\n:where([data-timon-in-skills-widget]) .py-0\\.5, :where([data-timon-in-skills-widget]).py-0\\.5 {\npadding-top: 0.125rem;\npadding-bottom: 0.125rem\n}\n:where([data-timon-in-skills-widget]) .pb-3, :where([data-timon-in-skills-widget]).pb-3 {\npadding-bottom: 0.75rem\n}\n:where([data-timon-in-skills-widget]) .text-\\[11\\.5px\\], :where([data-timon-in-skills-widget]).text-\\[11\\.5px\\] {\nfont-size: 11.5px\n}\n:where([data-timon-in-skills-widget]) .text-\\[11px\\], :where([data-timon-in-skills-widget]).text-\\[11px\\] {\nfont-size: 11px\n}\n:where([data-timon-in-skills-widget]) .text-\\[9\\.5px\\], :where([data-timon-in-skills-widget]).text-\\[9\\.5px\\] {\nfont-size: 9.5px\n}\n:where([data-timon-in-skills-widget]) .font-semibold, :where([data-timon-in-skills-widget]).font-semibold {\nfont-weight: 600\n}\n:where([data-timon-in-skills-widget]) .uppercase, :where([data-timon-in-skills-widget]).uppercase {\ntext-transform: uppercase\n}\n:where([data-timon-in-skills-widget]) .tracking-\\[0\\.14em\\], :where([data-timon-in-skills-widget]).tracking-\\[0\\.14em\\] {\nletter-spacing: 0.14em\n}\n:where([data-timon-in-skills-widget]) .text-muted-foreground, :where([data-timon-in-skills-widget]).text-muted-foreground {\ncolor: hsl(var(--muted-foreground))\n}\n:where([data-timon-in-skills-widget]) .text-muted-foreground\\/70, :where([data-timon-in-skills-widget]).text-muted-foreground\\/70 {\ncolor: hsl(var(--muted-foreground) / 0.7)\n}\n:where([data-timon-in-skills-widget]) .text-primary, :where([data-timon-in-skills-widget]).text-primary {\ncolor: hsl(var(--primary))\n}\n:where([data-timon-in-skills-widget]) .filter, :where([data-timon-in-skills-widget]).filter {\nfilter: var(--tw-blur) var(--tw-brightness) var(--tw-contrast) var(--tw-grayscale) var(--tw-hue-rotate) var(--tw-invert) var(--tw-saturate) var(--tw-sepia) var(--tw-drop-shadow)\n}\n:where([data-timon-in-skills-widget]) .transition-colors, :where([data-timon-in-skills-widget]).transition-colors {\ntransition-property: color, background-color, border-color, text-decoration-color, fill, stroke;\ntransition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);\ntransition-duration: 150ms\n}\n@keyframes enter {\nfrom {\nopacity: var(--tw-enter-opacity, 1);\ntransform: translate3d(var(--tw-enter-translate-x, 0), var(--tw-enter-translate-y, 0), 0) scale3d(var(--tw-enter-scale, 1), var(--tw-enter-scale, 1), var(--tw-enter-scale, 1)) rotate(var(--tw-enter-rotate, 0))\n}\n}\n@keyframes exit {\nto {\nopacity: var(--tw-exit-opacity, 1);\ntransform: translate3d(var(--tw-exit-translate-x, 0), var(--tw-exit-translate-y, 0), 0) scale3d(var(--tw-exit-scale, 1), var(--tw-exit-scale, 1), var(--tw-exit-scale, 1)) rotate(var(--tw-exit-rotate, 0))\n}\n}\n:where([data-timon-in-skills-widget]) .hover\\:text-foreground:hover, :where([data-timon-in-skills-widget]).hover\\:text-foreground:hover {\ncolor: hsl(var(--foreground))\n}";

// src/panel.tsx
import { createElement as createElement3, Fragment, useState } from "react";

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

// ../../app/node_modules/lucide-react/dist/esm/icons/chevron-down.js
var ChevronDown = createLucideIcon("ChevronDown", [
  ["path", { d: "m6 9 6 6 6-6", key: "qrunsl" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/chevron-right.js
var ChevronRight = createLucideIcon("ChevronRight", [
  ["path", { d: "m9 18 6-6-6-6", key: "mthhwq" }]
]);

// ../../app/node_modules/lucide-react/dist/esm/icons/settings-2.js
var Settings2 = createLucideIcon("Settings2", [
  ["path", { d: "M20 7h-9", key: "3s1dr2" }],
  ["path", { d: "M14 17H5", key: "gfn3mx" }],
  ["circle", { cx: "17", cy: "17", r: "3", key: "18b49y" }],
  ["circle", { cx: "7", cy: "7", r: "3", key: "dfmy0x" }]
]);

// src/panel.tsx
import { cn } from "@timon/ui";
import { Link, useChatSkills, widgetButtonClass } from "@timon/system";

// src/strings.ts
import { createTranslator } from "@timon/ui";

// locales/de.json
var de_default = {
  panel: {
    empty: "Keine Skills installiert. Erstelle einen über",
    less: "weniger",
    attached: "Zugeordnet — klicken zum Lösen",
    attach: "Klicken, um dem Agenten zuzuordnen",
    native: "Nur von Claude-Code-Agenten nativ geladen, nicht von anderen Backends wie Codex (nicht zuordenbar)",
    notAttachable: "In Missionen nicht verfügbar: Importiere ihn unter Marketplace → Skills in Timon, um ihn zuzuordnen",
    manage: "Verwalten",
    loading: "Wird geladen…"
  },
  widget: {
    title: "Agenten-Skills",
    description: "Die Skills des im Chat geöffneten Agenten, zum Ein- oder Ausschalten."
  }
};

// locales/en.json
var en_default = {
  panel: {
    empty: "No skills installed. Create one from",
    less: "less",
    attached: "Attached — click to detach",
    attach: "Click to attach to the agent",
    native: "Loaded natively by Claude Code agents only, not by other backends such as Codex (not attachable)",
    notAttachable: "Not available in missions: import it into Timon from Marketplace → Skills to attach it",
    manage: "Manage",
    loading: "Loading…"
  },
  widget: {
    title: "Agent skills",
    description: "The skills of the agent open in the chat, to switch on or off."
  }
};

// locales/es.json
var es_default = {
  panel: {
    empty: "Ninguna skill instalada. Crea una desde",
    less: "menos",
    attached: "Adjunta — haz clic para desadjuntar",
    attach: "Haz clic para adjuntar al agente",
    native: "La cargan de forma nativa solo los agentes de Claude Code, no otros backends como Codex (no se puede adjuntar)",
    notAttachable: "No disponible en misiones: impórtala en Timon desde Marketplace → Skills para asignarla",
    manage: "Gestionar",
    loading: "Cargando…"
  },
  widget: {
    title: "Skills del agente",
    description: "Las skills del agente abierto en el chat, para activarlas o desactivarlas."
  }
};

// locales/fr.json
var fr_default = {
  panel: {
    empty: "Aucune skill installée. Créez-en une depuis",
    less: "moins",
    attached: "Attaché — clic pour détacher",
    attach: "Clic pour attacher à l'agent",
    native: "Chargé nativement par les agents Claude Code seulement, pas par les autres backends comme Codex (non attachable)",
    notAttachable: "Non disponible en mission : importez-le dans Timon depuis Marketplace → Skills pour l’attacher",
    manage: "Gérer",
    loading: "Chargement…"
  },
  widget: {
    title: "Skills de l'agent",
    description: "Les skills de l'agent ouvert dans le chat, à activer ou désactiver."
  }
};

// locales/it.json
var it_default = {
  panel: {
    empty: "Nessuna skill installata. Creane una da",
    less: "meno",
    attached: "Collegata — clicca per scollegare",
    attach: "Clicca per collegarla all’agente",
    native: "Caricata in modo nativo solo dagli agenti Claude Code, non da altri backend come Codex (non collegabile)",
    notAttachable: "Non disponibile nelle missioni: importala in Timon da Marketplace → Skill per assegnarla",
    manage: "Gestisci",
    loading: "Caricamento…"
  },
  widget: {
    title: "Skill dell’agente",
    description: "Le skill dell’agente aperto nella chat, da attivare o disattivare."
  }
};

// locales/ja.json
var ja_default = {
  panel: {
    empty: "インストール済みのスキルはありません。作成はこちら:",
    less: "閉じる",
    attached: "割り当て済み — クリックで解除",
    attach: "クリックしてエージェントに割り当て",
    native: "Claude Code エージェントだけがネイティブに読み込み、Codex など他のバックエンドは読み込みません (割り当て不可)",
    notAttachable: "ミッションでは利用できません。割り当てるには「Marketplace」→「スキル」から Timon にインポートしてください",
    manage: "管理",
    loading: "読み込み中…"
  },
  widget: {
    title: "エージェントのスキル",
    description: "チャットで開いているエージェントのスキル。オン・オフを切り替えられます。"
  }
};

// locales/ko.json
var ko_default = {
  panel: {
    empty: "설치된 스킬이 없습니다. 만들 곳:",
    less: "접기",
    attached: "연결됨 — 클릭하면 해제",
    attach: "클릭해 에이전트에 연결",
    native: "Claude Code 에이전트만 기본으로 불러오며, Codex 등 다른 백엔드는 불러오지 않습니다 (연결 불가)",
    notAttachable: "미션에서 사용할 수 없음: 연결하려면 Marketplace → 스킬에서 Timon(으)로 가져오세요",
    manage: "관리",
    loading: "불러오는 중…"
  },
  widget: {
    title: "에이전트 스킬",
    description: "채팅에 열린 에이전트의 스킬. 켜거나 끌 수 있습니다."
  }
};

// locales/nl.json
var nl_default = {
  panel: {
    empty: "Geen skills geïnstalleerd. Maak er een via",
    less: "minder",
    attached: "Gekoppeld — klik om los te koppelen",
    attach: "Klik om aan de agent te koppelen",
    native: "Alleen native geladen door Claude Code-agents, niet door andere backends zoals Codex (niet te koppelen)",
    notAttachable: "Niet beschikbaar in missies: importeer hem in Timon via Marketplace → Skills om hem te koppelen",
    manage: "Beheren",
    loading: "Laden…"
  },
  widget: {
    title: "Agentskills",
    description: "De skills van de agent die in de chat open is, om aan of uit te zetten."
  }
};

// locales/pl.json
var pl_default = {
  panel: {
    empty: "Brak zainstalowanych umiejętności. Utwórz je w",
    less: "mniej",
    attached: "Dołączona — kliknij, aby odłączyć",
    attach: "Kliknij, aby dołączyć do agenta",
    native: "Wczytywana natywnie tylko przez agentów Claude Code, nie przez inne backendy, jak Codex (nie można dołączyć)",
    notAttachable: "Niedostępna w misjach: zaimportuj ją do Timon z Marketplace → Umiejętności, aby ją dołączyć",
    manage: "Zarządzaj",
    loading: "Wczytywanie…"
  },
  widget: {
    title: "Umiejętności agenta",
    description: "Umiejętności agenta otwartego w czacie, do włączania i wyłączania."
  }
};

// locales/pt-BR.json
var pt_BR_default = {
  panel: {
    empty: "Nenhuma skill instalada. Crie uma em",
    less: "menos",
    attached: "Anexada — clique para desanexar",
    attach: "Clique para anexar ao agente",
    native: "Carregada nativamente apenas por agentes do Claude Code, não por outros backends como o Codex (não pode ser anexada)",
    notAttachable: "Indisponível em missões: importe-a para o Timon em Marketplace → Skills para vinculá-la",
    manage: "Gerenciar",
    loading: "Carregando…"
  },
  widget: {
    title: "Skills do agente",
    description: "As skills do agente aberto no chat, para ativar ou desativar."
  }
};

// locales/zh-CN.json
var zh_CN_default = {
  panel: {
    empty: "尚未安装技能。创建位置：",
    less: "收起",
    attached: "已添加，点击移除",
    attach: "点击添加到智能体",
    native: "仅由 Claude Code 智能体原生加载，Codex 等其他后端不加载（无法手动添加）",
    notAttachable: "在任务会话中不可用：请先从「Marketplace」→「技能」将其导入 Timon，再进行分配",
    manage: "管理",
    loading: "正在加载…"
  },
  widget: {
    title: "智能体技能",
    description: "查看并启用或停用当前聊天中智能体的技能。"
  }
};

// src/strings.ts
var t = createTranslator({ de: de_default, en: en_default, es: es_default, fr: fr_default, it: it_default, ja: ja_default, ko: ko_default, nl: nl_default, pl: pl_default, "pt-BR": pt_BR_default, "zh-CN": zh_CN_default });

// src/panel.tsx
var CATALOG = "/plugins/skills";
var SKILL_SECTIONS = [
  { source: "project", label: "Project" },
  { source: "timon", label: "Timon" },
  { source: "claude-user", label: "Global" },
  { source: "plugin", label: "Plugins" }
];
var SKILL_COLLAPSED = 6;
function SkillsCard() {
  const chat = useChatSkills();
  const [expandedSkills, setExpandedSkills] = useState(/* @__PURE__ */ new Set());
  if (!chat) return null;
  const { skills } = chat;
  return /* @__PURE__ */ createElement3("div", { className: "px-3 pb-3" }, /* @__PURE__ */ createElement3("div", { className: "flex h-9 items-center justify-end" }, /* @__PURE__ */ createElement3(
    Link,
    {
      prefetch: false,
      href: CATALOG,
      title: t("panel.manage"),
      "aria-label": t("panel.manage"),
      className: widgetButtonClass({ iconOnly: true })
    },
    /* @__PURE__ */ createElement3(Settings2, { className: "size-3.5" })
  )), skills.length === 0 && !chat.read ? /* @__PURE__ */ createElement3("p", { role: "status", className: "text-[11.5px] text-muted-foreground/70" }, t("panel.loading")) : skills.length === 0 ? /* @__PURE__ */ createElement3("p", { className: "text-[11.5px] text-muted-foreground/70" }, t("panel.empty"), " ", /* @__PURE__ */ createElement3(Link, { prefetch: false, href: CATALOG, className: "text-primary" }, CATALOG), ".") : /* @__PURE__ */ createElement3("div", { className: "space-y-2.5" }, SKILL_SECTIONS.map((sec) => {
    const items = skills.filter((s) => s.source === sec.source && !s.shadowed);
    if (items.length === 0) return null;
    const expanded = expandedSkills.has(sec.source);
    const collapsible = items.length > SKILL_COLLAPSED;
    const shown = expanded || !collapsible ? items : items.slice(0, SKILL_COLLAPSED);
    return /* @__PURE__ */ createElement3("div", { key: sec.source }, /* @__PURE__ */ createElement3("div", { className: "mb-1 flex items-center justify-between gap-2" }, /* @__PURE__ */ createElement3("span", { className: "text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/70" }, sec.label), collapsible && /* @__PURE__ */ createElement3(
      "button",
      {
        type: "button",
        onClick: () => setExpandedSkills((prev) => {
          const next = new Set(prev);
          if (next.has(sec.source)) next.delete(sec.source);
          else next.add(sec.source);
          return next;
        }),
        className: "inline-flex items-center gap-0.5 text-[9.5px] text-muted-foreground/70 hover:text-foreground"
      },
      expanded ? /* @__PURE__ */ createElement3(Fragment, null, t("panel.less"), " ", /* @__PURE__ */ createElement3(ChevronDown, { className: "size-3" })) : /* @__PURE__ */ createElement3(Fragment, null, "+", items.length - SKILL_COLLAPSED, " ", /* @__PURE__ */ createElement3(ChevronRight, { className: "size-3" }))
    )), /* @__PURE__ */ createElement3("div", { className: "flex flex-wrap gap-1.5" }, shown.map((s) => {
      const timon = s.source === "timon";
      const on = timon && s.attached;
      return /* @__PURE__ */ createElement3(
        "button",
        {
          key: s.source + ":" + s.id,
          type: "button",
          onClick: () => chat.toggle(s.id),
          title: timon ? on ? t("panel.attached") : t("panel.attach") : s.source === "project" ? t("panel.native") : t("panel.notAttachable"),
          className: cn(
            "rounded-md border px-2 py-0.5 text-[11px] transition-colors",
            on ? "border-primary bg-primary/15 text-primary" : timon ? "border-border bg-muted/40 text-muted-foreground hover:text-foreground" : "cursor-default border-dashed border-border/70 bg-transparent text-muted-foreground/70"
          )
        },
        "/",
        s.id
      );
    })));
  })));
}

// src/client.tsx
var PLUGIN = "skills-widget";
var PICTO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M11 3.5l2.2 5.3 5.3 2.2-5.3 2.2L11 18.5l-2.2-5.3L3.5 11l5.3-2.2z"/><path d="M18.5 15.5v5M16 18h5"/></svg>';
function apply(ctx) {
  ctx.effect(() => installPackageStyles(PLUGIN, styles_default));
  ctx.effect(() => whileZoneVisible("chat.panel.skills", () => ctx.slots.register({
    slot: "chat.right.widget",
    key: "skills",
    widget: {
      title: t("widget.title"),
      description: t("widget.description"),
      icon: PICTO,
      height: 260,
      minHeight: 140,
      // The places a person gave the card while it was a module, then part of the agents.
      formerIds: ["plugin:@timon/skills-widget:skills", "plugin:@timon/agents:skills"]
    }
  }, scopedToPackage(PLUGIN, SkillsCard))));
}
export {
  apply
};
