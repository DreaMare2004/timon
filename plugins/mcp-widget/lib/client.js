// src/client.tsx
import { installPackageStyles, scopedToPackage, whileZoneVisible } from "@timon/system";

// timon:styles
var styles_default = ":where([data-timon-in-mcp-widget]) .mb-2, :where([data-timon-in-mcp-widget]).mb-2 {\nmargin-bottom: 0.5rem\n}\n:where([data-timon-in-mcp-widget]) .ml-1\\.5, :where([data-timon-in-mcp-widget]).ml-1\\.5 {\nmargin-left: 0.375rem\n}\n:where([data-timon-in-mcp-widget]) .mr-auto, :where([data-timon-in-mcp-widget]).mr-auto {\nmargin-right: auto\n}\n:where([data-timon-in-mcp-widget]) .flex, :where([data-timon-in-mcp-widget]).flex {\ndisplay: flex\n}\n:where([data-timon-in-mcp-widget]) .size-3\\.5, :where([data-timon-in-mcp-widget]).size-3\\.5 {\nwidth: 0.875rem;\nheight: 0.875rem\n}\n:where([data-timon-in-mcp-widget]) .h-9, :where([data-timon-in-mcp-widget]).h-9 {\nheight: 2.25rem\n}\n:where([data-timon-in-mcp-widget]) .min-w-0, :where([data-timon-in-mcp-widget]).min-w-0 {\nmin-width: 0px\n}\n:where([data-timon-in-mcp-widget]) .flex-wrap, :where([data-timon-in-mcp-widget]).flex-wrap {\nflex-wrap: wrap\n}\n:where([data-timon-in-mcp-widget]) .items-center, :where([data-timon-in-mcp-widget]).items-center {\nalign-items: center\n}\n:where([data-timon-in-mcp-widget]) .justify-end, :where([data-timon-in-mcp-widget]).justify-end {\njustify-content: flex-end\n}\n:where([data-timon-in-mcp-widget]) .gap-1\\.5, :where([data-timon-in-mcp-widget]).gap-1\\.5 {\ngap: 0.375rem\n}\n:where([data-timon-in-mcp-widget]) .gap-2, :where([data-timon-in-mcp-widget]).gap-2 {\ngap: 0.5rem\n}\n:where([data-timon-in-mcp-widget]) .truncate, :where([data-timon-in-mcp-widget]).truncate {\noverflow: hidden;\ntext-overflow: ellipsis;\nwhite-space: nowrap\n}\n:where([data-timon-in-mcp-widget]) .rounded-md, :where([data-timon-in-mcp-widget]).rounded-md {\nborder-radius: calc(var(--radius) * 0.8)\n}\n:where([data-timon-in-mcp-widget]) .border, :where([data-timon-in-mcp-widget]).border {\nborder-width: 1px\n}\n:where([data-timon-in-mcp-widget]) .border-dashed, :where([data-timon-in-mcp-widget]).border-dashed {\nborder-style: dashed\n}\n:where([data-timon-in-mcp-widget]) .border-border, :where([data-timon-in-mcp-widget]).border-border {\nborder-color: hsl(var(--border))\n}\n:where([data-timon-in-mcp-widget]) .border-primary, :where([data-timon-in-mcp-widget]).border-primary {\nborder-color: hsl(var(--primary))\n}\n:where([data-timon-in-mcp-widget]) .bg-muted\\/40, :where([data-timon-in-mcp-widget]).bg-muted\\/40 {\nbackground-color: hsl(var(--muted) / 0.4)\n}\n:where([data-timon-in-mcp-widget]) .bg-primary\\/15, :where([data-timon-in-mcp-widget]).bg-primary\\/15 {\nbackground-color: hsl(var(--primary) / 0.15)\n}\n:where([data-timon-in-mcp-widget]) .px-2, :where([data-timon-in-mcp-widget]).px-2 {\npadding-left: 0.5rem;\npadding-right: 0.5rem\n}\n:where([data-timon-in-mcp-widget]) .px-3, :where([data-timon-in-mcp-widget]).px-3 {\npadding-left: 0.75rem;\npadding-right: 0.75rem\n}\n:where([data-timon-in-mcp-widget]) .py-0\\.5, :where([data-timon-in-mcp-widget]).py-0\\.5 {\npadding-top: 0.125rem;\npadding-bottom: 0.125rem\n}\n:where([data-timon-in-mcp-widget]) .pb-3, :where([data-timon-in-mcp-widget]).pb-3 {\npadding-bottom: 0.75rem\n}\n:where([data-timon-in-mcp-widget]) .text-\\[11\\.5px\\], :where([data-timon-in-mcp-widget]).text-\\[11\\.5px\\] {\nfont-size: 11.5px\n}\n:where([data-timon-in-mcp-widget]) .text-\\[11px\\], :where([data-timon-in-mcp-widget]).text-\\[11px\\] {\nfont-size: 11px\n}\n:where([data-timon-in-mcp-widget]) .text-\\[12px\\], :where([data-timon-in-mcp-widget]).text-\\[12px\\] {\nfont-size: 12px\n}\n:where([data-timon-in-mcp-widget]) .text-\\[9\\.5px\\], :where([data-timon-in-mcp-widget]).text-\\[9\\.5px\\] {\nfont-size: 9.5px\n}\n:where([data-timon-in-mcp-widget]) .text-foreground, :where([data-timon-in-mcp-widget]).text-foreground {\ncolor: hsl(var(--foreground))\n}\n:where([data-timon-in-mcp-widget]) .text-muted-foreground, :where([data-timon-in-mcp-widget]).text-muted-foreground {\ncolor: hsl(var(--muted-foreground))\n}\n:where([data-timon-in-mcp-widget]) .text-muted-foreground\\/70, :where([data-timon-in-mcp-widget]).text-muted-foreground\\/70 {\ncolor: hsl(var(--muted-foreground) / 0.7)\n}\n:where([data-timon-in-mcp-widget]) .text-primary, :where([data-timon-in-mcp-widget]).text-primary {\ncolor: hsl(var(--primary))\n}\n:where([data-timon-in-mcp-widget]) .opacity-70, :where([data-timon-in-mcp-widget]).opacity-70 {\nopacity: 0.7\n}\n:where([data-timon-in-mcp-widget]) .transition-colors, :where([data-timon-in-mcp-widget]).transition-colors {\ntransition-property: color, background-color, border-color, text-decoration-color, fill, stroke;\ntransition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);\ntransition-duration: 150ms\n}\n@keyframes enter {\nfrom {\nopacity: var(--tw-enter-opacity, 1);\ntransform: translate3d(var(--tw-enter-translate-x, 0), var(--tw-enter-translate-y, 0), 0) scale3d(var(--tw-enter-scale, 1), var(--tw-enter-scale, 1), var(--tw-enter-scale, 1)) rotate(var(--tw-enter-rotate, 0))\n}\n}\n@keyframes exit {\nto {\nopacity: var(--tw-exit-opacity, 1);\ntransform: translate3d(var(--tw-exit-translate-x, 0), var(--tw-exit-translate-y, 0), 0) scale3d(var(--tw-exit-scale, 1), var(--tw-exit-scale, 1), var(--tw-exit-scale, 1)) rotate(var(--tw-exit-rotate, 0))\n}\n}\n:where([data-timon-in-mcp-widget]) .hover\\:text-foreground:hover, :where([data-timon-in-mcp-widget]).hover\\:text-foreground:hover {\ncolor: hsl(var(--foreground))\n}\n:where([data-timon-in-mcp-widget]) .disabled\\:cursor-not-allowed:disabled, :where([data-timon-in-mcp-widget]).disabled\\:cursor-not-allowed:disabled {\ncursor: not-allowed\n}\n:where([data-timon-in-mcp-widget]) .disabled\\:opacity-60:disabled, :where([data-timon-in-mcp-widget]).disabled\\:opacity-60:disabled {\nopacity: 0.6\n}";

// src/panel.tsx
import { createElement as createElement3 } from "react";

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

// ../../app/node_modules/lucide-react/dist/esm/icons/settings-2.js
var Settings2 = createLucideIcon("Settings2", [
  ["path", { d: "M20 7h-9", key: "3s1dr2" }],
  ["path", { d: "M14 17H5", key: "gfn3mx" }],
  ["circle", { cx: "17", cy: "17", r: "3", key: "18b49y" }],
  ["circle", { cx: "7", cy: "7", r: "3", key: "dfmy0x" }]
]);

// src/panel.tsx
import { cn, Switch } from "@timon/ui";
import { Link, useChatMcp, widgetButtonClass } from "@timon/system";

// src/strings.ts
import { createTranslator } from "@timon/ui";

// locales/de.json
var de_default = {
  panel: {
    noAccountConnectors: "Alle Konto-Konnektoren blockieren",
    accountConnectorsBlocked: "Konto-Konnektoren sind für alle Agenten blockiert. Ändern kannst du das unten in Marketplace → MCP-Konnektoren.",
    empty: "Keine MCP-Server. Füge welche hinzu über",
    externalToggle: "ausschalten, um ihn mit --disallowedTools zu verweigern",
    fromAccount: "claude.ai",
    fromMachine: "claude (lokale Konfiguration)",
    toolCount: "{count, plural, one {# Werkzeug} other {# Werkzeuge}}",
    everyAgent: "Ganz Timon",
    manage: "Verwalten",
    loading: "Wird geladen…"
  },
  widget: {
    title: "MCP-Server",
    description: "Die MCP-Server des im Chat geöffneten Agenten, zum Ein- oder Ausschalten."
  }
};

// locales/en.json
var en_default = {
  panel: {
    noAccountConnectors: "Block all account connectors",
    accountConnectorsBlocked: "Account connectors are blocked for every agent. Change it at the bottom of Marketplace → MCP connectors.",
    empty: "No MCP servers. Add some from",
    externalToggle: "turn it off to deny it with --disallowedTools",
    fromAccount: "claude.ai",
    fromMachine: "claude (local config)",
    toolCount: "{count, plural, one {# tool} other {# tools}}",
    everyAgent: "All of Timon",
    manage: "Manage",
    loading: "Loading…"
  },
  widget: {
    title: "MCP servers",
    description: "The MCP servers of the agent open in the chat, to switch on or off."
  }
};

// locales/es.json
var es_default = {
  panel: {
    noAccountConnectors: "Bloquear todos los conectores de la cuenta",
    accountConnectorsBlocked: "Los conectores de la cuenta están bloqueados para todos los agentes. Cámbialo al final de Marketplace → Conectores MCP.",
    empty: "Ningún servidor MCP. Añade alguno desde",
    externalToggle: "desactívalo para denegarlo con --disallowedTools",
    fromAccount: "claude.ai",
    fromMachine: "claude (config. local)",
    toolCount: "{count, plural, one {# herramienta} other {# herramientas}}",
    everyAgent: "Todo Timon",
    manage: "Gestionar",
    loading: "Cargando…"
  },
  widget: {
    title: "Servidores MCP",
    description: "Los servidores MCP del agente abierto en el chat, para activarlos o desactivarlos."
  }
};

// locales/fr.json
var fr_default = {
  panel: {
    noAccountConnectors: "Bloquer tous les connecteurs du compte",
    accountConnectorsBlocked: "Les connecteurs du compte sont bloqués pour tous les agents. Cela se change en bas de Marketplace → Connecteurs MCP.",
    empty: "Aucun serveur MCP. Ajoutez-en depuis",
    externalToggle: "désactivez-le pour le refuser via --disallowedTools",
    fromAccount: "claude.ai",
    fromMachine: "claude (config locale)",
    toolCount: "{count, plural, one {# outil} other {# outils}}",
    everyAgent: "Tout Timon",
    manage: "Gérer",
    loading: "Chargement…"
  },
  widget: {
    title: "Serveurs MCP",
    description: "Les serveurs MCP de l'agent ouvert dans le chat, à activer ou désactiver."
  }
};

// locales/it.json
var it_default = {
  panel: {
    noAccountConnectors: "Blocca tutti i connettori dell’account",
    accountConnectorsBlocked: "I connettori dell’account sono bloccati per tutti gli agenti. Puoi cambiarlo in fondo a Marketplace → Connettori MCP.",
    empty: "Nessun server MCP. Aggiungine da",
    externalToggle: "disattivalo per negarlo con --disallowedTools",
    fromAccount: "claude.ai",
    fromMachine: "claude (config locale)",
    toolCount: "{count, plural, one {# strumento} other {# strumenti}}",
    everyAgent: "Tutto Timon",
    manage: "Gestisci",
    loading: "Caricamento…"
  },
  widget: {
    title: "Server MCP",
    description: "I server MCP dell’agente aperto nella chat, da attivare o disattivare."
  }
};

// locales/ja.json
var ja_default = {
  panel: {
    noAccountConnectors: "アカウントのコネクターをすべてブロック",
    accountConnectorsBlocked: "アカウントのコネクターはすべてのエージェントでブロックされています。Marketplace → MCPコネクターの一番下で変更できます。",
    empty: "MCPサーバーはありません。追加はこちら:",
    externalToggle: "オフにすると--disallowedToolsで拒否します",
    fromAccount: "claude.ai",
    fromMachine: "claude (ローカル設定)",
    toolCount: "{count, plural, other {ツール #個}}",
    everyAgent: "Timon 全体",
    manage: "管理",
    loading: "読み込み中…"
  },
  widget: {
    title: "MCP サーバー",
    description: "チャットで開いているエージェントの MCP サーバー。オン・オフを切り替えられます。"
  }
};

// locales/ko.json
var ko_default = {
  panel: {
    noAccountConnectors: "계정 커넥터 모두 차단",
    accountConnectorsBlocked: "계정 커넥터가 모든 에이전트에서 차단되어 있습니다. Marketplace → MCP 커넥터 맨 아래에서 변경하세요.",
    empty: "MCP 서버가 없습니다. 추가할 곳:",
    externalToggle: "끄면 --disallowedTools로 거부합니다",
    fromAccount: "claude.ai",
    fromMachine: "claude (로컬 설정)",
    toolCount: "{count, plural, other {도구 #개}}",
    everyAgent: "Timon 전체",
    manage: "관리",
    loading: "불러오는 중…"
  },
  widget: {
    title: "MCP 서버",
    description: "채팅에 열린 에이전트의 MCP 서버. 켜거나 끌 수 있습니다."
  }
};

// locales/nl.json
var nl_default = {
  panel: {
    noAccountConnectors: "Alle accountconnectoren blokkeren",
    accountConnectorsBlocked: "Accountconnectoren zijn voor elke agent geblokkeerd. Je wijzigt dit onderaan Marketplace → MCP-connectoren.",
    empty: "Geen MCP-servers. Voeg er toe via",
    externalToggle: "zet hem uit om hem te weigeren met --disallowedTools",
    fromAccount: "claude.ai",
    fromMachine: "claude (lokale config)",
    toolCount: "{count, plural, one {# tool} other {# tools}}",
    everyAgent: "Heel Timon",
    manage: "Beheren",
    loading: "Laden…"
  },
  widget: {
    title: "MCP-servers",
    description: "De MCP-servers van de agent die in de chat open is, om aan of uit te zetten."
  }
};

// locales/pl.json
var pl_default = {
  panel: {
    noAccountConnectors: "Zablokuj wszystkie konektory konta",
    accountConnectorsBlocked: "Konektory konta są zablokowane dla wszystkich agentów. Zmienisz to na dole strony Marketplace → Konektory MCP.",
    empty: "Brak serwerów MCP. Dodaj je w",
    externalToggle: "wyłącz, aby zablokować go przez --disallowedTools",
    fromAccount: "claude.ai",
    fromMachine: "claude (konfiguracja lokalna)",
    toolCount: "{count, plural, one {# narzędzie} few {# narzędzia} many {# narzędzi} other {# narzędzia}}",
    everyAgent: "Cały Timon",
    manage: "Zarządzaj",
    loading: "Wczytywanie…"
  },
  widget: {
    title: "Serwery MCP",
    description: "Serwery MCP agenta otwartego w czacie, do włączania i wyłączania."
  }
};

// locales/pt-BR.json
var pt_BR_default = {
  panel: {
    noAccountConnectors: "Bloquear todos os conectores da conta",
    accountConnectorsBlocked: "Os conectores da conta estão bloqueados para todos os agentes. Altere isso no fim de Marketplace → Conectores MCP.",
    empty: "Nenhum servidor MCP. Adicione em",
    externalToggle: "desative para negá-lo com --disallowedTools",
    fromAccount: "claude.ai",
    fromMachine: "claude (config. local)",
    toolCount: "{count, plural, one {# ferramenta} other {# ferramentas}}",
    everyAgent: "Todo o Timon",
    manage: "Gerenciar",
    loading: "Carregando…"
  },
  widget: {
    title: "Servidores MCP",
    description: "Os servidores MCP do agente aberto no chat, para ativar ou desativar."
  }
};

// locales/zh-CN.json
var zh_CN_default = {
  panel: {
    noAccountConnectors: "屏蔽所有账户连接器",
    accountConnectorsBlocked: "账户连接器已对所有智能体屏蔽。可在“市场 → MCP 连接器”底部更改。",
    empty: "没有 MCP 服务器。添加位置：",
    externalToggle: "关闭后将通过 --disallowedTools 拒绝它",
    fromAccount: "claude.ai",
    fromMachine: "claude（本地配置）",
    toolCount: "{count, plural, other {# 个工具}}",
    everyAgent: "整个 Timon",
    manage: "管理",
    loading: "正在加载…"
  },
  widget: {
    title: "MCP 服务器",
    description: "查看并启用或停用当前聊天中智能体的 MCP 服务器。"
  }
};

// src/strings.ts
var t = createTranslator({ de: de_default, en: en_default, es: es_default, fr: fr_default, it: it_default, ja: ja_default, ko: ko_default, nl: nl_default, pl: pl_default, "pt-BR": pt_BR_default, "zh-CN": zh_CN_default });

// src/panel.tsx
var CATALOG = "/plugins/connectors";
function McpCard() {
  const mcp = useChatMcp();
  if (!mcp) return null;
  const { servers, accountPolicy, sealed } = mcp;
  const blocked = accountPolicy !== "allowed";
  return /* @__PURE__ */ createElement3("div", { className: "px-3 pb-3" }, /* @__PURE__ */ createElement3("div", { className: "flex h-9 items-center justify-end gap-2" }, accountPolicy !== "removed" && /* @__PURE__ */ createElement3("label", { className: "mr-auto flex min-w-0 items-center gap-2 text-[12px] text-foreground" }, /* @__PURE__ */ createElement3(
    Switch,
    {
      checked: sealed,
      disabled: blocked,
      onCheckedChange: mcp.setSealed,
      "aria-label": t("panel.noAccountConnectors")
    }
  ), /* @__PURE__ */ createElement3("span", { className: "truncate" }, t("panel.noAccountConnectors"))), /* @__PURE__ */ createElement3(
    Link,
    {
      prefetch: false,
      href: CATALOG,
      title: t("panel.manage"),
      "aria-label": t("panel.manage"),
      className: widgetButtonClass({ iconOnly: true })
    },
    /* @__PURE__ */ createElement3(Settings2, { className: "size-3.5" })
  )), accountPolicy === "blocked" && /* @__PURE__ */ createElement3("p", { className: "mb-2 text-[11.5px] text-muted-foreground" }, t("panel.accountConnectorsBlocked")), servers.length === 0 && !mcp.read ? /* @__PURE__ */ createElement3("p", { role: "status", className: "text-[11.5px] text-muted-foreground/70" }, t("panel.loading")) : servers.length === 0 ? /* @__PURE__ */ createElement3("p", { className: "text-[11.5px] text-muted-foreground/70" }, t("panel.empty"), " ", /* @__PURE__ */ createElement3(Link, { prefetch: false, href: CATALOG, className: "text-primary" }, CATALOG), ".") : /* @__PURE__ */ createElement3("div", { className: "flex flex-wrap gap-1.5" }, servers.map((m) => {
    const isExternal = m.source === "claude_ai" || m.transport_type === "external";
    const sealedOff = sealed && m.source === "claude_ai";
    const on = !sealedOff && m.given;
    const tools = t("panel.toolCount", { count: m.tools_count });
    return /* @__PURE__ */ createElement3(
      "button",
      {
        key: m.id,
        type: "button",
        onClick: () => mcp.toggle(m.id),
        disabled: sealedOff,
        title: isExternal ? `${t(m.source === "claude_ai" ? "panel.fromAccount" : "panel.fromMachine")} · ${tools} · ${t("panel.externalToggle")}` : `${m.transport_type} · ${tools}`,
        className: cn(
          "rounded-md border px-2 py-0.5 text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-60",
          isExternal && "border-dashed",
          on ? "border-primary bg-primary/15 text-primary" : "border-border bg-muted/40 text-muted-foreground hover:text-foreground"
        )
      },
      m.name || m.id,
      m.scope === "all" && /* @__PURE__ */ createElement3("span", { className: "ml-1.5 text-[9.5px] opacity-70" }, t("panel.everyAgent")),
      /* @__PURE__ */ createElement3("span", { className: "ml-1.5 text-[9.5px] opacity-70" }, "(", m.tools_count, ")")
    );
  })));
}

// src/client.tsx
var PLUGIN = "mcp-widget";
var PICTO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3.5v4M15 3.5v4"/><path d="M6.5 7.5h11v3a5.5 5.5 0 0 1-11 0z"/><path d="M12 16v4.5"/></svg>';
function apply(ctx) {
  ctx.effect(() => installPackageStyles(PLUGIN, styles_default));
  ctx.effect(() => whileZoneVisible("chat.panel.mcp", () => ctx.slots.register({
    slot: "chat.right.widget",
    key: "mcp",
    widget: {
      title: t("widget.title"),
      description: t("widget.description"),
      icon: PICTO,
      height: 220,
      minHeight: 120,
      // The places a person gave the card while it was a module, then part of the agents.
      formerIds: ["plugin:@timon/mcp-widget:mcp", "plugin:@timon/agents:mcp"]
    }
  }, scopedToPackage(PLUGIN, McpCard))));
}
export {
  apply
};
