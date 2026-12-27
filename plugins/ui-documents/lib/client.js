// src/client.tsx
import { installPackageStyles, registerDefaultOccupant, scopedToPackage } from "@timon/system";

// timon:styles
var styles_default = ":where([data-timon-in-ui-documents]) .flex, :where([data-timon-in-ui-documents]).flex {\ndisplay: flex\n}\n:where([data-timon-in-ui-documents]) .h-3\\.5, :where([data-timon-in-ui-documents]).h-3\\.5 {\nheight: 0.875rem\n}\n:where([data-timon-in-ui-documents]) .w-3\\.5, :where([data-timon-in-ui-documents]).w-3\\.5 {\nwidth: 0.875rem\n}\n:where([data-timon-in-ui-documents]) .w-full, :where([data-timon-in-ui-documents]).w-full {\nwidth: 100%\n}\n:where([data-timon-in-ui-documents]) .min-w-0, :where([data-timon-in-ui-documents]).min-w-0 {\nmin-width: 0px\n}\n:where([data-timon-in-ui-documents]) .shrink-0, :where([data-timon-in-ui-documents]).shrink-0 {\nflex-shrink: 0\n}\n:where([data-timon-in-ui-documents]) .flex-col, :where([data-timon-in-ui-documents]).flex-col {\nflex-direction: column\n}\n:where([data-timon-in-ui-documents]) .items-center, :where([data-timon-in-ui-documents]).items-center {\nalign-items: center\n}\n:where([data-timon-in-ui-documents]) .gap-2, :where([data-timon-in-ui-documents]).gap-2 {\ngap: 0.5rem\n}\n:where([data-timon-in-ui-documents]) .truncate, :where([data-timon-in-ui-documents]).truncate {\noverflow: hidden;\ntext-overflow: ellipsis;\nwhite-space: nowrap\n}\n:where([data-timon-in-ui-documents]) .rounded, :where([data-timon-in-ui-documents]).rounded {\nborder-radius: calc(var(--radius) * 0.4)\n}\n:where([data-timon-in-ui-documents]) .rounded-xl, :where([data-timon-in-ui-documents]).rounded-xl {\nborder-radius: min(16px, calc(var(--radius) * 1.2))\n}\n:where([data-timon-in-ui-documents]) .bg-\\[hsl\\(var\\(--info\\)\\/0\\.12\\)\\], :where([data-timon-in-ui-documents]).bg-\\[hsl\\(var\\(--info\\)\\/0\\.12\\)\\] {\nbackground-color: hsl(var(--info)/0.12)\n}\n:where([data-timon-in-ui-documents]) .bg-\\[hsl\\(var\\(--success\\)\\/0\\.12\\)\\], :where([data-timon-in-ui-documents]).bg-\\[hsl\\(var\\(--success\\)\\/0\\.12\\)\\] {\nbackground-color: hsl(var(--success)/0.12)\n}\n:where([data-timon-in-ui-documents]) .bg-card, :where([data-timon-in-ui-documents]).bg-card {\nbackground-color: hsl(var(--card))\n}\n:where([data-timon-in-ui-documents]) .px-1\\.5, :where([data-timon-in-ui-documents]).px-1\\.5 {\npadding-left: 0.375rem;\npadding-right: 0.375rem\n}\n:where([data-timon-in-ui-documents]) .px-3, :where([data-timon-in-ui-documents]).px-3 {\npadding-left: 0.75rem;\npadding-right: 0.75rem\n}\n:where([data-timon-in-ui-documents]) .py-0\\.5, :where([data-timon-in-ui-documents]).py-0\\.5 {\npadding-top: 0.125rem;\npadding-bottom: 0.125rem\n}\n:where([data-timon-in-ui-documents]) .py-2\\.5, :where([data-timon-in-ui-documents]).py-2\\.5 {\npadding-top: 0.625rem;\npadding-bottom: 0.625rem\n}\n:where([data-timon-in-ui-documents]) .text-\\[10px\\], :where([data-timon-in-ui-documents]).text-\\[10px\\] {\nfont-size: 10px\n}\n:where([data-timon-in-ui-documents]) .text-\\[11\\.5px\\], :where([data-timon-in-ui-documents]).text-\\[11\\.5px\\] {\nfont-size: 11.5px\n}\n:where([data-timon-in-ui-documents]) .font-medium, :where([data-timon-in-ui-documents]).font-medium {\nfont-weight: 500\n}\n:where([data-timon-in-ui-documents]) .text-\\[hsl\\(var\\(--info\\)\\)\\], :where([data-timon-in-ui-documents]).text-\\[hsl\\(var\\(--info\\)\\)\\] {\ncolor: hsl(var(--info))\n}\n:where([data-timon-in-ui-documents]) .text-\\[hsl\\(var\\(--success\\)\\)\\], :where([data-timon-in-ui-documents]).text-\\[hsl\\(var\\(--success\\)\\)\\] {\ncolor: hsl(var(--success))\n}\n:where([data-timon-in-ui-documents]) .text-foreground, :where([data-timon-in-ui-documents]).text-foreground {\ncolor: hsl(var(--foreground))\n}\n:where([data-timon-in-ui-documents]) .text-muted-foreground, :where([data-timon-in-ui-documents]).text-muted-foreground {\ncolor: hsl(var(--muted-foreground))\n}\n:where([data-timon-in-ui-documents]) .shadow-elev-1, :where([data-timon-in-ui-documents]).shadow-elev-1 {\n--tw-shadow: var(--shadow-1);\n--tw-shadow-colored: var(--shadow-1);\nbox-shadow: var(--tw-ring-offset-shadow, 0 0 #0000), var(--tw-ring-shadow, 0 0 #0000), var(--tw-shadow)\n}\n@keyframes enter {\nfrom {\nopacity: var(--tw-enter-opacity, 1);\ntransform: translate3d(var(--tw-enter-translate-x, 0), var(--tw-enter-translate-y, 0), 0) scale3d(var(--tw-enter-scale, 1), var(--tw-enter-scale, 1), var(--tw-enter-scale, 1)) rotate(var(--tw-enter-rotate, 0))\n}\n}\n@keyframes exit {\nto {\nopacity: var(--tw-exit-opacity, 1);\ntransform: translate3d(var(--tw-exit-translate-x, 0), var(--tw-exit-translate-y, 0), 0) scale3d(var(--tw-exit-scale, 1), var(--tw-exit-scale, 1), var(--tw-exit-scale, 1)) rotate(var(--tw-exit-rotate, 0))\n}\n}\n:where([data-timon-in-ui-documents]) .dark\\:bg-surface-2:is(.dark *), :where([data-timon-in-ui-documents]).dark\\:bg-surface-2:is(.dark *) {\nbackground-color: hsl(var(--surface-2))\n}";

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

// ../../app/node_modules/lucide-react/dist/esm/icons/file-code-2.js
var FileCode2 = createLucideIcon("FileCode2", [
  ["path", { d: "M4 22h14a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v4", key: "1pf5j1" }],
  ["path", { d: "M14 2v4a2 2 0 0 0 2 2h4", key: "tnqrlb" }],
  ["path", { d: "m5 12-3 3 3 3", key: "oke12k" }],
  ["path", { d: "m9 18 3-3-3-3", key: "112psh" }]
]);

// src/card.tsx
import { createElement as createElement3 } from "react";
import { UiDocumentNote } from "@timon/system";
import { UiDocumentFrame, useUiDocument } from "@timon/ui";

// src/strings.ts
import { createTranslator } from "@timon/ui";

// locales/de.json
var de_default = {
  card: {
    dismissed: "Dieses Dokument wurde geschlossen.",
    answered: "beantwortet",
    pending: "Antwort erwartet"
  }
};

// locales/en.json
var en_default = {
  card: {
    dismissed: "This document was closed.",
    answered: "answered",
    pending: "answer expected"
  }
};

// locales/es.json
var es_default = {
  card: {
    dismissed: "Este documento se cerró.",
    answered: "respondido",
    pending: "respuesta esperada"
  }
};

// locales/fr.json
var fr_default = {
  card: {
    dismissed: "Ce document a été fermé.",
    answered: "répondu",
    pending: "réponse attendue"
  }
};

// locales/it.json
var it_default = {
  card: {
    dismissed: "Questo documento è stato chiuso.",
    answered: "risposto",
    pending: "risposta attesa"
  }
};

// locales/ja.json
var ja_default = {
  card: {
    dismissed: "このドキュメントは閉じられました。",
    answered: "回答済み",
    pending: "回答待ち"
  }
};

// locales/ko.json
var ko_default = {
  card: {
    dismissed: "이 문서는 닫혔습니다.",
    answered: "응답함",
    pending: "응답 필요"
  }
};

// locales/nl.json
var nl_default = {
  card: {
    dismissed: "Dit document is gesloten.",
    answered: "beantwoord",
    pending: "antwoord verwacht"
  }
};

// locales/pl.json
var pl_default = {
  card: {
    dismissed: "Ten dokument został zamknięty.",
    answered: "odpowiedziano",
    pending: "oczekiwana odpowiedź"
  }
};

// locales/pt-BR.json
var pt_BR_default = {
  card: {
    dismissed: "Este documento foi fechado.",
    answered: "respondido",
    pending: "resposta esperada"
  }
};

// locales/zh-CN.json
var zh_CN_default = {
  card: {
    dismissed: "此文档已关闭。",
    answered: "已回答",
    pending: "等待回答"
  }
};

// src/strings.ts
var t = createTranslator({ de: de_default, en: en_default, es: es_default, fr: fr_default, it: it_default, ja: ja_default, ko: ko_default, nl: nl_default, pl: pl_default, "pt-BR": pt_BR_default, "zh-CN": zh_CN_default });

// src/card.tsx
function UiDocumentCard() {
  const value = useUiDocument();
  if (!value) return null;
  const shown = value.document;
  const titleId = `ui-doc-title-${shown.id}`;
  if (shown.status === "dismissed") return /* @__PURE__ */ createElement3(UiDocumentNote, { title: shown.title, note: t("card.dismissed") });
  return /* @__PURE__ */ createElement3(
    "section",
    {
      role: "group",
      "aria-labelledby": titleId,
      "data-ui-document": shown.status,
      className: "flex w-full min-w-0 flex-col gap-2 rounded-xl bg-card px-3 py-2.5 shadow-elev-1 dark:bg-surface-2"
    },
    /* @__PURE__ */ createElement3("header", { className: "flex min-w-0 items-center gap-2 text-[11.5px] text-muted-foreground" }, /* @__PURE__ */ createElement3(FileCode2, { "aria-hidden": "true", className: "h-3.5 w-3.5 shrink-0" }), /* @__PURE__ */ createElement3("span", { id: titleId, className: "min-w-0 truncate font-medium text-foreground" }, shown.title), shown.status === "answered" && /* @__PURE__ */ createElement3("span", { className: "shrink-0 rounded bg-[hsl(var(--success)/0.12)] px-1.5 py-0.5 text-[10px] text-[hsl(var(--success))]" }, t("card.answered")), shown.status === "pending" && /* @__PURE__ */ createElement3("span", { className: "shrink-0 rounded bg-[hsl(var(--info)/0.12)] px-1.5 py-0.5 text-[10px] text-[hsl(var(--info))]" }, t("card.pending"))),
    /* @__PURE__ */ createElement3(UiDocumentFrame, null)
  );
}

// src/client.tsx
var PLUGIN = "ui-documents";
function apply(ctx) {
  ctx.effect(() => installPackageStyles(PLUGIN, styles_default));
  registerDefaultOccupant(ctx, "chat.document", scopedToPackage(PLUGIN, UiDocumentCard));
}
export {
  apply
};
