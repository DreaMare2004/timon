// timon:styles
var styles_default = ":where([data-timon-in-telegram]) .visible, :where([data-timon-in-telegram]).visible {\nvisibility: visible\n}\n:where([data-timon-in-telegram]) .static, :where([data-timon-in-telegram]).static {\nposition: static\n}\n:where([data-timon-in-telegram]) .fixed, :where([data-timon-in-telegram]).fixed {\nposition: fixed\n}\n:where([data-timon-in-telegram]) .absolute, :where([data-timon-in-telegram]).absolute {\nposition: absolute\n}\n:where([data-timon-in-telegram]) .relative, :where([data-timon-in-telegram]).relative {\nposition: relative\n}\n:where([data-timon-in-telegram]) .sticky, :where([data-timon-in-telegram]).sticky {\nposition: sticky\n}\n:where([data-timon-in-telegram]) .inset-0, :where([data-timon-in-telegram]).inset-0 {\ninset: 0px\n}\n:where([data-timon-in-telegram]) .inset-y-0, :where([data-timon-in-telegram]).inset-y-0 {\ntop: 0px;\nbottom: 0px\n}\n:where([data-timon-in-telegram]) .right-0, :where([data-timon-in-telegram]).right-0 {\nright: 0px\n}\n:where([data-timon-in-telegram]) .m-0, :where([data-timon-in-telegram]).m-0 {\nmargin: 0px\n}\n:where([data-timon-in-telegram]) .block, :where([data-timon-in-telegram]).block {\ndisplay: block\n}\n:where([data-timon-in-telegram]) .inline, :where([data-timon-in-telegram]).inline {\ndisplay: inline\n}\n:where([data-timon-in-telegram]) .flex, :where([data-timon-in-telegram]).flex {\ndisplay: flex\n}\n:where([data-timon-in-telegram]) .inline-flex, :where([data-timon-in-telegram]).inline-flex {\ndisplay: inline-flex\n}\n:where([data-timon-in-telegram]) .table, :where([data-timon-in-telegram]).table {\ndisplay: table\n}\n:where([data-timon-in-telegram]) .grid, :where([data-timon-in-telegram]).grid {\ndisplay: grid\n}\n:where([data-timon-in-telegram]) .contents, :where([data-timon-in-telegram]).contents {\ndisplay: contents\n}\n:where([data-timon-in-telegram]) .hidden, :where([data-timon-in-telegram]).hidden {\ndisplay: none\n}\n:where([data-timon-in-telegram]) .size-3, :where([data-timon-in-telegram]).size-3 {\nwidth: 0.75rem;\nheight: 0.75rem\n}\n:where([data-timon-in-telegram]) .size-4, :where([data-timon-in-telegram]).size-4 {\nwidth: 1rem;\nheight: 1rem\n}\n:where([data-timon-in-telegram]) .size-8, :where([data-timon-in-telegram]).size-8 {\nwidth: 2rem;\nheight: 2rem\n}\n:where([data-timon-in-telegram]) .h-7, :where([data-timon-in-telegram]).h-7 {\nheight: 1.75rem\n}\n:where([data-timon-in-telegram]) .h-8, :where([data-timon-in-telegram]).h-8 {\nheight: 2rem\n}\n:where([data-timon-in-telegram]) .max-h-80, :where([data-timon-in-telegram]).max-h-80 {\nmax-height: 20rem\n}\n:where([data-timon-in-telegram]) .w-10, :where([data-timon-in-telegram]).w-10 {\nwidth: 2.5rem\n}\n:where([data-timon-in-telegram]) .w-36, :where([data-timon-in-telegram]).w-36 {\nwidth: 9rem\n}\n:where([data-timon-in-telegram]) .min-w-0, :where([data-timon-in-telegram]).min-w-0 {\nmin-width: 0px\n}\n:where([data-timon-in-telegram]) .max-w-2xl, :where([data-timon-in-telegram]).max-w-2xl {\nmax-width: 42rem\n}\n:where([data-timon-in-telegram]) .shrink-0, :where([data-timon-in-telegram]).shrink-0 {\nflex-shrink: 0\n}\n:where([data-timon-in-telegram]) .grow, :where([data-timon-in-telegram]).grow {\nflex-grow: 1\n}\n:where([data-timon-in-telegram]) .transform, :where([data-timon-in-telegram]).transform {\ntransform: translate(var(--tw-translate-x), var(--tw-translate-y)) rotate(var(--tw-rotate)) skewX(var(--tw-skew-x)) skewY(var(--tw-skew-y)) scaleX(var(--tw-scale-x)) scaleY(var(--tw-scale-y))\n}\n@keyframes spin {\nto {\ntransform: rotate(360deg)\n}\n}\n:where([data-timon-in-telegram]) .animate-spin, :where([data-timon-in-telegram]).animate-spin {\nanimation: spin 1s linear infinite\n}\n:where([data-timon-in-telegram]) .cursor-pointer, :where([data-timon-in-telegram]).cursor-pointer {\ncursor: pointer\n}\n:where([data-timon-in-telegram]) .resize, :where([data-timon-in-telegram]).resize {\nresize: both\n}\n:where([data-timon-in-telegram]) .flex-col, :where([data-timon-in-telegram]).flex-col {\nflex-direction: column\n}\n:where([data-timon-in-telegram]) .items-center, :where([data-timon-in-telegram]).items-center {\nalign-items: center\n}\n:where([data-timon-in-telegram]) .justify-center, :where([data-timon-in-telegram]).justify-center {\njustify-content: center\n}\n:where([data-timon-in-telegram]) .justify-between, :where([data-timon-in-telegram]).justify-between {\njustify-content: space-between\n}\n:where([data-timon-in-telegram]) .gap-0\\.5, :where([data-timon-in-telegram]).gap-0\\.5 {\ngap: 0.125rem\n}\n:where([data-timon-in-telegram]) .gap-1, :where([data-timon-in-telegram]).gap-1 {\ngap: 0.25rem\n}\n:where([data-timon-in-telegram]) .gap-2, :where([data-timon-in-telegram]).gap-2 {\ngap: 0.5rem\n}\n:where([data-timon-in-telegram]) .gap-3, :where([data-timon-in-telegram]).gap-3 {\ngap: 0.75rem\n}\n:where([data-timon-in-telegram]) :is(.space-y-1 > :not([hidden]) ~ :not([hidden])), :where([data-timon-in-telegram]):is(.space-y-1 > :not([hidden]) ~ :not([hidden])) {\n--tw-space-y-reverse: 0;\nmargin-top: calc(0.25rem * calc(1 - var(--tw-space-y-reverse)));\nmargin-bottom: calc(0.25rem * var(--tw-space-y-reverse))\n}\n:where([data-timon-in-telegram]) :is(.space-y-1\\.5 > :not([hidden]) ~ :not([hidden])), :where([data-timon-in-telegram]):is(.space-y-1\\.5 > :not([hidden]) ~ :not([hidden])) {\n--tw-space-y-reverse: 0;\nmargin-top: calc(0.375rem * calc(1 - var(--tw-space-y-reverse)));\nmargin-bottom: calc(0.375rem * var(--tw-space-y-reverse))\n}\n:where([data-timon-in-telegram]) :is(.space-y-2 > :not([hidden]) ~ :not([hidden])), :where([data-timon-in-telegram]):is(.space-y-2 > :not([hidden]) ~ :not([hidden])) {\n--tw-space-y-reverse: 0;\nmargin-top: calc(0.5rem * calc(1 - var(--tw-space-y-reverse)));\nmargin-bottom: calc(0.5rem * var(--tw-space-y-reverse))\n}\n:where([data-timon-in-telegram]) :is(.space-y-4 > :not([hidden]) ~ :not([hidden])), :where([data-timon-in-telegram]):is(.space-y-4 > :not([hidden]) ~ :not([hidden])) {\n--tw-space-y-reverse: 0;\nmargin-top: calc(1rem * calc(1 - var(--tw-space-y-reverse)));\nmargin-bottom: calc(1rem * var(--tw-space-y-reverse))\n}\n:where([data-timon-in-telegram]) :is(.space-y-5 > :not([hidden]) ~ :not([hidden])), :where([data-timon-in-telegram]):is(.space-y-5 > :not([hidden]) ~ :not([hidden])) {\n--tw-space-y-reverse: 0;\nmargin-top: calc(1.25rem * calc(1 - var(--tw-space-y-reverse)));\nmargin-bottom: calc(1.25rem * var(--tw-space-y-reverse))\n}\n:where([data-timon-in-telegram]) :is(.space-y-8 > :not([hidden]) ~ :not([hidden])), :where([data-timon-in-telegram]):is(.space-y-8 > :not([hidden]) ~ :not([hidden])) {\n--tw-space-y-reverse: 0;\nmargin-top: calc(2rem * calc(1 - var(--tw-space-y-reverse)));\nmargin-bottom: calc(2rem * var(--tw-space-y-reverse))\n}\n:where([data-timon-in-telegram]) .overflow-auto, :where([data-timon-in-telegram]).overflow-auto {\noverflow: auto\n}\n:where([data-timon-in-telegram]) .truncate, :where([data-timon-in-telegram]).truncate {\noverflow: hidden;\ntext-overflow: ellipsis;\nwhite-space: nowrap\n}\n:where([data-timon-in-telegram]) .break-words, :where([data-timon-in-telegram]).break-words {\noverflow-wrap: break-word\n}\n:where([data-timon-in-telegram]) .rounded-lg, :where([data-timon-in-telegram]).rounded-lg {\nborder-radius: var(--radius)\n}\n:where([data-timon-in-telegram]) .rounded-md, :where([data-timon-in-telegram]).rounded-md {\nborder-radius: calc(var(--radius) * 0.8)\n}\n:where([data-timon-in-telegram]) .rounded-xl, :where([data-timon-in-telegram]).rounded-xl {\nborder-radius: min(16px, calc(var(--radius) * 1.2))\n}\n:where([data-timon-in-telegram]) .bg-muted, :where([data-timon-in-telegram]).bg-muted {\nbackground-color: hsl(var(--muted))\n}\n:where([data-timon-in-telegram]) .p-1, :where([data-timon-in-telegram]).p-1 {\npadding: 0.25rem\n}\n:where([data-timon-in-telegram]) .px-3, :where([data-timon-in-telegram]).px-3 {\npadding-left: 0.75rem;\npadding-right: 0.75rem\n}\n:where([data-timon-in-telegram]) .px-4, :where([data-timon-in-telegram]).px-4 {\npadding-left: 1rem;\npadding-right: 1rem\n}\n:where([data-timon-in-telegram]) .py-2, :where([data-timon-in-telegram]).py-2 {\npadding-top: 0.5rem;\npadding-bottom: 0.5rem\n}\n:where([data-timon-in-telegram]) .py-3, :where([data-timon-in-telegram]).py-3 {\npadding-top: 0.75rem;\npadding-bottom: 0.75rem\n}\n:where([data-timon-in-telegram]) .pr-10, :where([data-timon-in-telegram]).pr-10 {\npadding-right: 2.5rem\n}\n:where([data-timon-in-telegram]) .pr-6, :where([data-timon-in-telegram]).pr-6 {\npadding-right: 1.5rem\n}\n:where([data-timon-in-telegram]) .text-left, :where([data-timon-in-telegram]).text-left {\ntext-align: left\n}\n:where([data-timon-in-telegram]) .text-center, :where([data-timon-in-telegram]).text-center {\ntext-align: center\n}\n:where([data-timon-in-telegram]) .text-2xl, :where([data-timon-in-telegram]).text-2xl {\nfont-size: 1.5rem;\nline-height: 2rem\n}\n:where([data-timon-in-telegram]) .text-\\[13px\\], :where([data-timon-in-telegram]).text-\\[13px\\] {\nfont-size: 13px\n}\n:where([data-timon-in-telegram]) .text-xs, :where([data-timon-in-telegram]).text-xs {\nfont-size: 0.75rem;\nline-height: 1rem\n}\n:where([data-timon-in-telegram]) .font-medium, :where([data-timon-in-telegram]).font-medium {\nfont-weight: 500\n}\n:where([data-timon-in-telegram]) .font-normal, :where([data-timon-in-telegram]).font-normal {\nfont-weight: 400\n}\n:where([data-timon-in-telegram]) .font-semibold, :where([data-timon-in-telegram]).font-semibold {\nfont-weight: 600\n}\n:where([data-timon-in-telegram]) .lowercase, :where([data-timon-in-telegram]).lowercase {\ntext-transform: lowercase\n}\n:where([data-timon-in-telegram]) .tabular-nums, :where([data-timon-in-telegram]).tabular-nums {\n--tw-numeric-spacing: tabular-nums;\nfont-variant-numeric: var(--tw-ordinal) var(--tw-slashed-zero) var(--tw-numeric-figure) var(--tw-numeric-spacing) var(--tw-numeric-fraction)\n}\n:where([data-timon-in-telegram]) .tracking-\\[0\\.2em\\], :where([data-timon-in-telegram]).tracking-\\[0\\.2em\\] {\nletter-spacing: 0.2em\n}\n:where([data-timon-in-telegram]) .text-destructive, :where([data-timon-in-telegram]).text-destructive {\ncolor: hsl(var(--destructive))\n}\n:where([data-timon-in-telegram]) .text-muted-foreground, :where([data-timon-in-telegram]).text-muted-foreground {\ncolor: hsl(var(--muted-foreground))\n}\n:where([data-timon-in-telegram]) .text-primary, :where([data-timon-in-telegram]).text-primary {\ncolor: hsl(var(--primary))\n}\n:where([data-timon-in-telegram]) .underline-offset-4, :where([data-timon-in-telegram]).underline-offset-4 {\ntext-underline-offset: 4px\n}\n:where([data-timon-in-telegram]) .shadow, :where([data-timon-in-telegram]).shadow {\n--tw-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);\n--tw-shadow-colored: 0 1px 3px 0 var(--tw-shadow-color), 0 1px 2px -1px var(--tw-shadow-color);\nbox-shadow: var(--tw-ring-offset-shadow, 0 0 #0000), var(--tw-ring-shadow, 0 0 #0000), var(--tw-shadow)\n}\n:where([data-timon-in-telegram]) .outline-none, :where([data-timon-in-telegram]).outline-none {\noutline: 2px solid transparent;\noutline-offset: 2px\n}\n:where([data-timon-in-telegram]) .outline, :where([data-timon-in-telegram]).outline {\noutline-style: solid\n}\n:where([data-timon-in-telegram]) .ring, :where([data-timon-in-telegram]).ring {\n--tw-ring-offset-shadow: var(--tw-ring-inset) 0 0 0 var(--tw-ring-offset-width) var(--tw-ring-offset-color);\n--tw-ring-shadow: var(--tw-ring-inset) 0 0 0 calc(3px + var(--tw-ring-offset-width)) var(--tw-ring-color);\nbox-shadow: var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow, 0 0 #0000)\n}\n:where([data-timon-in-telegram]) .blur, :where([data-timon-in-telegram]).blur {\n--tw-blur: blur(8px);\nfilter: var(--tw-blur) var(--tw-brightness) var(--tw-contrast) var(--tw-grayscale) var(--tw-hue-rotate) var(--tw-invert) var(--tw-saturate) var(--tw-sepia) var(--tw-drop-shadow)\n}\n:where([data-timon-in-telegram]) .filter, :where([data-timon-in-telegram]).filter {\nfilter: var(--tw-blur) var(--tw-brightness) var(--tw-contrast) var(--tw-grayscale) var(--tw-hue-rotate) var(--tw-invert) var(--tw-saturate) var(--tw-sepia) var(--tw-drop-shadow)\n}\n:where([data-timon-in-telegram]) .transition, :where([data-timon-in-telegram]).transition {\ntransition-property: color, background-color, border-color, text-decoration-color, fill, stroke, opacity, box-shadow, transform, filter, backdrop-filter;\ntransition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);\ntransition-duration: 150ms\n}\n@keyframes enter {\nfrom {\nopacity: var(--tw-enter-opacity, 1);\ntransform: translate3d(var(--tw-enter-translate-x, 0), var(--tw-enter-translate-y, 0), 0) scale3d(var(--tw-enter-scale, 1), var(--tw-enter-scale, 1), var(--tw-enter-scale, 1)) rotate(var(--tw-enter-rotate, 0))\n}\n}\n@keyframes exit {\nto {\nopacity: var(--tw-exit-opacity, 1);\ntransform: translate3d(var(--tw-exit-translate-x, 0), var(--tw-exit-translate-y, 0), 0) scale3d(var(--tw-exit-scale, 1), var(--tw-exit-scale, 1), var(--tw-exit-scale, 1)) rotate(var(--tw-exit-rotate, 0))\n}\n}\n:where([data-timon-in-telegram]) .running, :where([data-timon-in-telegram]).running {\nanimation-play-state: running\n}\n:where([data-timon-in-telegram]) .paused, :where([data-timon-in-telegram]).paused {\nanimation-play-state: paused\n}\n:where([data-timon-in-telegram]) .\\[overflow-wrap\\:anywhere\\], :where([data-timon-in-telegram]).\\[overflow-wrap\\:anywhere\\] {\noverflow-wrap: anywhere\n}\n:where([data-timon-in-telegram]) .hover\\:bg-background\\/60:hover, :where([data-timon-in-telegram]).hover\\:bg-background\\/60:hover {\nbackground-color: hsl(var(--background) / 0.6)\n}\n:where([data-timon-in-telegram]) .hover\\:text-foreground:hover, :where([data-timon-in-telegram]).hover\\:text-foreground:hover {\ncolor: hsl(var(--foreground))\n}\n:where([data-timon-in-telegram]) .hover\\:underline:hover, :where([data-timon-in-telegram]).hover\\:underline:hover {\ntext-decoration-line: underline\n}\n:where([data-timon-in-telegram]) .focus-visible\\:outline-none:focus-visible, :where([data-timon-in-telegram]).focus-visible\\:outline-none:focus-visible {\noutline: 2px solid transparent;\noutline-offset: 2px\n}\n:where([data-timon-in-telegram]) .focus-visible\\:ring-1:focus-visible, :where([data-timon-in-telegram]).focus-visible\\:ring-1:focus-visible {\n--tw-ring-offset-shadow: var(--tw-ring-inset) 0 0 0 var(--tw-ring-offset-width) var(--tw-ring-offset-color);\n--tw-ring-shadow: var(--tw-ring-inset) 0 0 0 calc(1px + var(--tw-ring-offset-width)) var(--tw-ring-color);\nbox-shadow: var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow, 0 0 #0000)\n}\n:where([data-timon-in-telegram]) .focus-visible\\:ring-ring:focus-visible, :where([data-timon-in-telegram]).focus-visible\\:ring-ring:focus-visible {\n--tw-ring-color: hsl(var(--ring))\n}\n@media (prefers-reduced-motion: reduce) {\n:is([data-timon-in-telegram]) .motion-reduce\\:animate-none, :is([data-timon-in-telegram]).motion-reduce\\:animate-none {\nanimation: none\n}\n}\n@media (min-width: 640px) {\n:is([data-timon-in-telegram]) .sm\\:mr-auto, :is([data-timon-in-telegram]).sm\\:mr-auto {\nmargin-right: auto\n}\n:is([data-timon-in-telegram]) .sm\\:w-48, :is([data-timon-in-telegram]).sm\\:w-48 {\nwidth: 12rem\n}\n}";

// ../../packages/messaging-kit/src/client/index.tsx
import { createElement, lazy, Suspense } from "react";
import { installPackageStyles, scopedToPackage } from "@timon/system";
var Settings = lazy(() => import("/api/ui/plugin-bundles/telegram/client-settings-PEQ3B5J7.js").then((m) => ({ default: m.MessagingSettings })));
function registerMessagingSettings(ctx, css, screens) {
  const { pluginId } = screens();
  ctx.effect(() => installPackageStyles(pluginId, css));
  ctx.effect(() => ctx.slots.register({ slot: "settings.section" }, scopedToPackage(pluginId, () => /* @__PURE__ */ createElement(Suspense, { fallback: null }, /* @__PURE__ */ createElement(Settings, { ...screens() })))));
}

// src/strings.ts
import { createTranslator } from "@timon/ui";

// locales/de.json
var de_default = {
  token: "Bot-Token",
  create: "Einen Bot mit BotFather erstellen"
};

// locales/en.json
var en_default = {
  token: "Bot token",
  create: "Create a bot with BotFather"
};

// locales/es.json
var es_default = {
  token: "Token del bot",
  create: "Crear un bot con BotFather"
};

// locales/fr.json
var fr_default = {
  token: "Jeton du bot",
  create: "Créer un bot avec BotFather"
};

// locales/it.json
var it_default = {
  token: "Token del bot",
  create: "Crea un bot con BotFather"
};

// locales/ja.json
var ja_default = {
  token: "ボットのトークン",
  create: "BotFather でボットを作成"
};

// locales/ko.json
var ko_default = {
  token: "봇 토큰",
  create: "BotFather로 봇 만들기"
};

// locales/nl.json
var nl_default = {
  token: "Bot-token",
  create: "Maak een bot met BotFather"
};

// locales/pl.json
var pl_default = {
  token: "Token bota",
  create: "Utwórz bota w BotFather"
};

// locales/pt-BR.json
var pt_BR_default = {
  token: "Token do bot",
  create: "Criar um bot com o BotFather"
};

// locales/zh-CN.json
var zh_CN_default = {
  token: "机器人令牌",
  create: "用 BotFather 创建机器人"
};

// src/strings.ts
var t = createTranslator({ de: de_default, en: en_default, es: es_default, fr: fr_default, it: it_default, ja: ja_default, ko: ko_default, nl: nl_default, pl: pl_default, "pt-BR": pt_BR_default, "zh-CN": zh_CN_default });

// src/client.tsx
function apply(ctx) {
  registerMessagingSettings(ctx, styles_default, () => ({
    pluginId: "telegram",
    name: "Telegram",
    own: { fields: [{ name: "token", label: t("token"), placeholder: "123456789:AAE…" }], help: { label: t("create"), url: "https://t.me/BotFather" } }
  }));
}
export {
  apply
};
