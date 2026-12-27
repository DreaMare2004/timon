// timon:styles
var styles_default = ":where([data-timon-in-slack]) .visible, :where([data-timon-in-slack]).visible {\nvisibility: visible\n}\n:where([data-timon-in-slack]) .static, :where([data-timon-in-slack]).static {\nposition: static\n}\n:where([data-timon-in-slack]) .fixed, :where([data-timon-in-slack]).fixed {\nposition: fixed\n}\n:where([data-timon-in-slack]) .absolute, :where([data-timon-in-slack]).absolute {\nposition: absolute\n}\n:where([data-timon-in-slack]) .relative, :where([data-timon-in-slack]).relative {\nposition: relative\n}\n:where([data-timon-in-slack]) .sticky, :where([data-timon-in-slack]).sticky {\nposition: sticky\n}\n:where([data-timon-in-slack]) .inset-0, :where([data-timon-in-slack]).inset-0 {\ninset: 0px\n}\n:where([data-timon-in-slack]) .inset-y-0, :where([data-timon-in-slack]).inset-y-0 {\ntop: 0px;\nbottom: 0px\n}\n:where([data-timon-in-slack]) .right-0, :where([data-timon-in-slack]).right-0 {\nright: 0px\n}\n:where([data-timon-in-slack]) .m-0, :where([data-timon-in-slack]).m-0 {\nmargin: 0px\n}\n:where([data-timon-in-slack]) .block, :where([data-timon-in-slack]).block {\ndisplay: block\n}\n:where([data-timon-in-slack]) .inline, :where([data-timon-in-slack]).inline {\ndisplay: inline\n}\n:where([data-timon-in-slack]) .flex, :where([data-timon-in-slack]).flex {\ndisplay: flex\n}\n:where([data-timon-in-slack]) .inline-flex, :where([data-timon-in-slack]).inline-flex {\ndisplay: inline-flex\n}\n:where([data-timon-in-slack]) .table, :where([data-timon-in-slack]).table {\ndisplay: table\n}\n:where([data-timon-in-slack]) .grid, :where([data-timon-in-slack]).grid {\ndisplay: grid\n}\n:where([data-timon-in-slack]) .contents, :where([data-timon-in-slack]).contents {\ndisplay: contents\n}\n:where([data-timon-in-slack]) .hidden, :where([data-timon-in-slack]).hidden {\ndisplay: none\n}\n:where([data-timon-in-slack]) .size-3, :where([data-timon-in-slack]).size-3 {\nwidth: 0.75rem;\nheight: 0.75rem\n}\n:where([data-timon-in-slack]) .size-4, :where([data-timon-in-slack]).size-4 {\nwidth: 1rem;\nheight: 1rem\n}\n:where([data-timon-in-slack]) .size-8, :where([data-timon-in-slack]).size-8 {\nwidth: 2rem;\nheight: 2rem\n}\n:where([data-timon-in-slack]) .h-7, :where([data-timon-in-slack]).h-7 {\nheight: 1.75rem\n}\n:where([data-timon-in-slack]) .h-8, :where([data-timon-in-slack]).h-8 {\nheight: 2rem\n}\n:where([data-timon-in-slack]) .max-h-80, :where([data-timon-in-slack]).max-h-80 {\nmax-height: 20rem\n}\n:where([data-timon-in-slack]) .w-10, :where([data-timon-in-slack]).w-10 {\nwidth: 2.5rem\n}\n:where([data-timon-in-slack]) .w-36, :where([data-timon-in-slack]).w-36 {\nwidth: 9rem\n}\n:where([data-timon-in-slack]) .min-w-0, :where([data-timon-in-slack]).min-w-0 {\nmin-width: 0px\n}\n:where([data-timon-in-slack]) .max-w-2xl, :where([data-timon-in-slack]).max-w-2xl {\nmax-width: 42rem\n}\n:where([data-timon-in-slack]) .shrink-0, :where([data-timon-in-slack]).shrink-0 {\nflex-shrink: 0\n}\n:where([data-timon-in-slack]) .grow, :where([data-timon-in-slack]).grow {\nflex-grow: 1\n}\n:where([data-timon-in-slack]) .transform, :where([data-timon-in-slack]).transform {\ntransform: translate(var(--tw-translate-x), var(--tw-translate-y)) rotate(var(--tw-rotate)) skewX(var(--tw-skew-x)) skewY(var(--tw-skew-y)) scaleX(var(--tw-scale-x)) scaleY(var(--tw-scale-y))\n}\n@keyframes spin {\nto {\ntransform: rotate(360deg)\n}\n}\n:where([data-timon-in-slack]) .animate-spin, :where([data-timon-in-slack]).animate-spin {\nanimation: spin 1s linear infinite\n}\n:where([data-timon-in-slack]) .cursor-pointer, :where([data-timon-in-slack]).cursor-pointer {\ncursor: pointer\n}\n:where([data-timon-in-slack]) .resize, :where([data-timon-in-slack]).resize {\nresize: both\n}\n:where([data-timon-in-slack]) .flex-col, :where([data-timon-in-slack]).flex-col {\nflex-direction: column\n}\n:where([data-timon-in-slack]) .items-center, :where([data-timon-in-slack]).items-center {\nalign-items: center\n}\n:where([data-timon-in-slack]) .justify-center, :where([data-timon-in-slack]).justify-center {\njustify-content: center\n}\n:where([data-timon-in-slack]) .justify-between, :where([data-timon-in-slack]).justify-between {\njustify-content: space-between\n}\n:where([data-timon-in-slack]) .gap-0\\.5, :where([data-timon-in-slack]).gap-0\\.5 {\ngap: 0.125rem\n}\n:where([data-timon-in-slack]) .gap-1, :where([data-timon-in-slack]).gap-1 {\ngap: 0.25rem\n}\n:where([data-timon-in-slack]) .gap-2, :where([data-timon-in-slack]).gap-2 {\ngap: 0.5rem\n}\n:where([data-timon-in-slack]) .gap-3, :where([data-timon-in-slack]).gap-3 {\ngap: 0.75rem\n}\n:where([data-timon-in-slack]) :is(.space-y-1 > :not([hidden]) ~ :not([hidden])), :where([data-timon-in-slack]):is(.space-y-1 > :not([hidden]) ~ :not([hidden])) {\n--tw-space-y-reverse: 0;\nmargin-top: calc(0.25rem * calc(1 - var(--tw-space-y-reverse)));\nmargin-bottom: calc(0.25rem * var(--tw-space-y-reverse))\n}\n:where([data-timon-in-slack]) :is(.space-y-1\\.5 > :not([hidden]) ~ :not([hidden])), :where([data-timon-in-slack]):is(.space-y-1\\.5 > :not([hidden]) ~ :not([hidden])) {\n--tw-space-y-reverse: 0;\nmargin-top: calc(0.375rem * calc(1 - var(--tw-space-y-reverse)));\nmargin-bottom: calc(0.375rem * var(--tw-space-y-reverse))\n}\n:where([data-timon-in-slack]) :is(.space-y-2 > :not([hidden]) ~ :not([hidden])), :where([data-timon-in-slack]):is(.space-y-2 > :not([hidden]) ~ :not([hidden])) {\n--tw-space-y-reverse: 0;\nmargin-top: calc(0.5rem * calc(1 - var(--tw-space-y-reverse)));\nmargin-bottom: calc(0.5rem * var(--tw-space-y-reverse))\n}\n:where([data-timon-in-slack]) :is(.space-y-4 > :not([hidden]) ~ :not([hidden])), :where([data-timon-in-slack]):is(.space-y-4 > :not([hidden]) ~ :not([hidden])) {\n--tw-space-y-reverse: 0;\nmargin-top: calc(1rem * calc(1 - var(--tw-space-y-reverse)));\nmargin-bottom: calc(1rem * var(--tw-space-y-reverse))\n}\n:where([data-timon-in-slack]) :is(.space-y-5 > :not([hidden]) ~ :not([hidden])), :where([data-timon-in-slack]):is(.space-y-5 > :not([hidden]) ~ :not([hidden])) {\n--tw-space-y-reverse: 0;\nmargin-top: calc(1.25rem * calc(1 - var(--tw-space-y-reverse)));\nmargin-bottom: calc(1.25rem * var(--tw-space-y-reverse))\n}\n:where([data-timon-in-slack]) :is(.space-y-8 > :not([hidden]) ~ :not([hidden])), :where([data-timon-in-slack]):is(.space-y-8 > :not([hidden]) ~ :not([hidden])) {\n--tw-space-y-reverse: 0;\nmargin-top: calc(2rem * calc(1 - var(--tw-space-y-reverse)));\nmargin-bottom: calc(2rem * var(--tw-space-y-reverse))\n}\n:where([data-timon-in-slack]) .overflow-auto, :where([data-timon-in-slack]).overflow-auto {\noverflow: auto\n}\n:where([data-timon-in-slack]) .truncate, :where([data-timon-in-slack]).truncate {\noverflow: hidden;\ntext-overflow: ellipsis;\nwhite-space: nowrap\n}\n:where([data-timon-in-slack]) .break-words, :where([data-timon-in-slack]).break-words {\noverflow-wrap: break-word\n}\n:where([data-timon-in-slack]) .rounded-lg, :where([data-timon-in-slack]).rounded-lg {\nborder-radius: var(--radius)\n}\n:where([data-timon-in-slack]) .rounded-md, :where([data-timon-in-slack]).rounded-md {\nborder-radius: calc(var(--radius) * 0.8)\n}\n:where([data-timon-in-slack]) .rounded-xl, :where([data-timon-in-slack]).rounded-xl {\nborder-radius: min(16px, calc(var(--radius) * 1.2))\n}\n:where([data-timon-in-slack]) .bg-muted, :where([data-timon-in-slack]).bg-muted {\nbackground-color: hsl(var(--muted))\n}\n:where([data-timon-in-slack]) .p-1, :where([data-timon-in-slack]).p-1 {\npadding: 0.25rem\n}\n:where([data-timon-in-slack]) .px-3, :where([data-timon-in-slack]).px-3 {\npadding-left: 0.75rem;\npadding-right: 0.75rem\n}\n:where([data-timon-in-slack]) .px-4, :where([data-timon-in-slack]).px-4 {\npadding-left: 1rem;\npadding-right: 1rem\n}\n:where([data-timon-in-slack]) .py-2, :where([data-timon-in-slack]).py-2 {\npadding-top: 0.5rem;\npadding-bottom: 0.5rem\n}\n:where([data-timon-in-slack]) .py-3, :where([data-timon-in-slack]).py-3 {\npadding-top: 0.75rem;\npadding-bottom: 0.75rem\n}\n:where([data-timon-in-slack]) .pr-10, :where([data-timon-in-slack]).pr-10 {\npadding-right: 2.5rem\n}\n:where([data-timon-in-slack]) .pr-6, :where([data-timon-in-slack]).pr-6 {\npadding-right: 1.5rem\n}\n:where([data-timon-in-slack]) .text-left, :where([data-timon-in-slack]).text-left {\ntext-align: left\n}\n:where([data-timon-in-slack]) .text-center, :where([data-timon-in-slack]).text-center {\ntext-align: center\n}\n:where([data-timon-in-slack]) .text-2xl, :where([data-timon-in-slack]).text-2xl {\nfont-size: 1.5rem;\nline-height: 2rem\n}\n:where([data-timon-in-slack]) .text-\\[13px\\], :where([data-timon-in-slack]).text-\\[13px\\] {\nfont-size: 13px\n}\n:where([data-timon-in-slack]) .text-xs, :where([data-timon-in-slack]).text-xs {\nfont-size: 0.75rem;\nline-height: 1rem\n}\n:where([data-timon-in-slack]) .font-medium, :where([data-timon-in-slack]).font-medium {\nfont-weight: 500\n}\n:where([data-timon-in-slack]) .font-normal, :where([data-timon-in-slack]).font-normal {\nfont-weight: 400\n}\n:where([data-timon-in-slack]) .font-semibold, :where([data-timon-in-slack]).font-semibold {\nfont-weight: 600\n}\n:where([data-timon-in-slack]) .lowercase, :where([data-timon-in-slack]).lowercase {\ntext-transform: lowercase\n}\n:where([data-timon-in-slack]) .tabular-nums, :where([data-timon-in-slack]).tabular-nums {\n--tw-numeric-spacing: tabular-nums;\nfont-variant-numeric: var(--tw-ordinal) var(--tw-slashed-zero) var(--tw-numeric-figure) var(--tw-numeric-spacing) var(--tw-numeric-fraction)\n}\n:where([data-timon-in-slack]) .tracking-\\[0\\.2em\\], :where([data-timon-in-slack]).tracking-\\[0\\.2em\\] {\nletter-spacing: 0.2em\n}\n:where([data-timon-in-slack]) .text-destructive, :where([data-timon-in-slack]).text-destructive {\ncolor: hsl(var(--destructive))\n}\n:where([data-timon-in-slack]) .text-muted-foreground, :where([data-timon-in-slack]).text-muted-foreground {\ncolor: hsl(var(--muted-foreground))\n}\n:where([data-timon-in-slack]) .text-primary, :where([data-timon-in-slack]).text-primary {\ncolor: hsl(var(--primary))\n}\n:where([data-timon-in-slack]) .underline-offset-4, :where([data-timon-in-slack]).underline-offset-4 {\ntext-underline-offset: 4px\n}\n:where([data-timon-in-slack]) .shadow, :where([data-timon-in-slack]).shadow {\n--tw-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);\n--tw-shadow-colored: 0 1px 3px 0 var(--tw-shadow-color), 0 1px 2px -1px var(--tw-shadow-color);\nbox-shadow: var(--tw-ring-offset-shadow, 0 0 #0000), var(--tw-ring-shadow, 0 0 #0000), var(--tw-shadow)\n}\n:where([data-timon-in-slack]) .outline-none, :where([data-timon-in-slack]).outline-none {\noutline: 2px solid transparent;\noutline-offset: 2px\n}\n:where([data-timon-in-slack]) .outline, :where([data-timon-in-slack]).outline {\noutline-style: solid\n}\n:where([data-timon-in-slack]) .ring, :where([data-timon-in-slack]).ring {\n--tw-ring-offset-shadow: var(--tw-ring-inset) 0 0 0 var(--tw-ring-offset-width) var(--tw-ring-offset-color);\n--tw-ring-shadow: var(--tw-ring-inset) 0 0 0 calc(3px + var(--tw-ring-offset-width)) var(--tw-ring-color);\nbox-shadow: var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow, 0 0 #0000)\n}\n:where([data-timon-in-slack]) .blur, :where([data-timon-in-slack]).blur {\n--tw-blur: blur(8px);\nfilter: var(--tw-blur) var(--tw-brightness) var(--tw-contrast) var(--tw-grayscale) var(--tw-hue-rotate) var(--tw-invert) var(--tw-saturate) var(--tw-sepia) var(--tw-drop-shadow)\n}\n:where([data-timon-in-slack]) .filter, :where([data-timon-in-slack]).filter {\nfilter: var(--tw-blur) var(--tw-brightness) var(--tw-contrast) var(--tw-grayscale) var(--tw-hue-rotate) var(--tw-invert) var(--tw-saturate) var(--tw-sepia) var(--tw-drop-shadow)\n}\n:where([data-timon-in-slack]) .transition, :where([data-timon-in-slack]).transition {\ntransition-property: color, background-color, border-color, text-decoration-color, fill, stroke, opacity, box-shadow, transform, filter, backdrop-filter;\ntransition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);\ntransition-duration: 150ms\n}\n@keyframes enter {\nfrom {\nopacity: var(--tw-enter-opacity, 1);\ntransform: translate3d(var(--tw-enter-translate-x, 0), var(--tw-enter-translate-y, 0), 0) scale3d(var(--tw-enter-scale, 1), var(--tw-enter-scale, 1), var(--tw-enter-scale, 1)) rotate(var(--tw-enter-rotate, 0))\n}\n}\n@keyframes exit {\nto {\nopacity: var(--tw-exit-opacity, 1);\ntransform: translate3d(var(--tw-exit-translate-x, 0), var(--tw-exit-translate-y, 0), 0) scale3d(var(--tw-exit-scale, 1), var(--tw-exit-scale, 1), var(--tw-exit-scale, 1)) rotate(var(--tw-exit-rotate, 0))\n}\n}\n:where([data-timon-in-slack]) .running, :where([data-timon-in-slack]).running {\nanimation-play-state: running\n}\n:where([data-timon-in-slack]) .paused, :where([data-timon-in-slack]).paused {\nanimation-play-state: paused\n}\n:where([data-timon-in-slack]) .\\[overflow-wrap\\:anywhere\\], :where([data-timon-in-slack]).\\[overflow-wrap\\:anywhere\\] {\noverflow-wrap: anywhere\n}\n:where([data-timon-in-slack]) .hover\\:bg-background\\/60:hover, :where([data-timon-in-slack]).hover\\:bg-background\\/60:hover {\nbackground-color: hsl(var(--background) / 0.6)\n}\n:where([data-timon-in-slack]) .hover\\:text-foreground:hover, :where([data-timon-in-slack]).hover\\:text-foreground:hover {\ncolor: hsl(var(--foreground))\n}\n:where([data-timon-in-slack]) .hover\\:underline:hover, :where([data-timon-in-slack]).hover\\:underline:hover {\ntext-decoration-line: underline\n}\n:where([data-timon-in-slack]) .focus-visible\\:outline-none:focus-visible, :where([data-timon-in-slack]).focus-visible\\:outline-none:focus-visible {\noutline: 2px solid transparent;\noutline-offset: 2px\n}\n:where([data-timon-in-slack]) .focus-visible\\:ring-1:focus-visible, :where([data-timon-in-slack]).focus-visible\\:ring-1:focus-visible {\n--tw-ring-offset-shadow: var(--tw-ring-inset) 0 0 0 var(--tw-ring-offset-width) var(--tw-ring-offset-color);\n--tw-ring-shadow: var(--tw-ring-inset) 0 0 0 calc(1px + var(--tw-ring-offset-width)) var(--tw-ring-color);\nbox-shadow: var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow, 0 0 #0000)\n}\n:where([data-timon-in-slack]) .focus-visible\\:ring-ring:focus-visible, :where([data-timon-in-slack]).focus-visible\\:ring-ring:focus-visible {\n--tw-ring-color: hsl(var(--ring))\n}\n@media (prefers-reduced-motion: reduce) {\n:is([data-timon-in-slack]) .motion-reduce\\:animate-none, :is([data-timon-in-slack]).motion-reduce\\:animate-none {\nanimation: none\n}\n}\n@media (min-width: 640px) {\n:is([data-timon-in-slack]) .sm\\:mr-auto, :is([data-timon-in-slack]).sm\\:mr-auto {\nmargin-right: auto\n}\n:is([data-timon-in-slack]) .sm\\:w-48, :is([data-timon-in-slack]).sm\\:w-48 {\nwidth: 12rem\n}\n}";

// ../../packages/messaging-kit/src/client/index.tsx
import { createElement, lazy, Suspense } from "react";
import { installPackageStyles, scopedToPackage } from "@timon/system";
var Settings = lazy(() => import("/api/ui/plugin-bundles/slack/client-settings-TP2ZYZ5D.js").then((m) => ({ default: m.MessagingSettings })));
function registerMessagingSettings(ctx, css, screens2) {
  const { pluginId } = screens2();
  ctx.effect(() => installPackageStyles(pluginId, css));
  ctx.effect(() => ctx.slots.register({ slot: "settings.section" }, scopedToPackage(pluginId, () => /* @__PURE__ */ createElement(Suspense, { fallback: null }, /* @__PURE__ */ createElement(Settings, { ...screens2() })))));
}

// src/screens.ts
import { createTranslator } from "@timon/ui";

// src/manifest.ts
var scopes = [
  "im:history",
  "channels:history",
  "groups:history",
  "channels:read",
  "groups:read",
  "users:read",
  "chat:write",
  "reactions:write",
  "files:read",
  "files:write"
];
var appManifest = {
  display_information: { name: "Timon" },
  features: {
    app_home: { home_tab_enabled: false, messages_tab_enabled: true, messages_tab_read_only_enabled: false },
    bot_user: { display_name: "Timon", always_online: false }
  },
  oauth_config: { scopes: { bot: scopes } },
  settings: {
    event_subscriptions: { bot_events: ["message.im", "message.channels", "message.groups"] },
    interactivity: { is_enabled: true },
    socket_mode_enabled: true
  }
};
var wrongApp = "Check the Slack app token";
var wrongBot = "Check the Slack bot token";
var mismatch = "The Slack tokens belong to different apps";
var missing = (scope) => `Missing Slack permission: ${scope}`;

// src/messages.json
var messages_default = {
  en: {
    manifest: "App manifest (JSON)",
    create: "Create a Slack app from the manifest",
    app: "App token (Basic Information → App-Level Tokens)",
    bot: "Bot token (OAuth & Permissions)",
    check: "Check the {token} token.",
    mismatch: "Use two tokens from the same Slack app.",
    missing: "Grant {scope} and reinstall the Slack app.",
    enable: "Enable Socket Mode in your Slack app."
  },
  fr: {
    manifest: "Manifeste de l’application (JSON)",
    create: "Créer une application Slack à partir du manifeste",
    app: "Jeton de l’application (Basic Information → App-Level Tokens)",
    bot: "Jeton du bot (OAuth & Permissions)",
    check: "Vérifiez le jeton {token}.",
    mismatch: "Utilisez deux jetons de la même application Slack.",
    missing: "Accordez {scope} et réinstallez l’application Slack.",
    enable: "Activez Socket Mode dans l’application Slack."
  },
  de: {
    manifest: "App-Manifest (JSON)",
    create: "Slack-App aus dem Manifest erstellen",
    app: "App-Token (Basic Information → App-Level Tokens)",
    bot: "Bot-Token (OAuth & Permissions)",
    check: "Prüfe das Token {token}.",
    mismatch: "Verwende zwei Tokens derselben Slack-App.",
    missing: "Erteile {scope} und installiere die Slack-App erneut.",
    enable: "Aktiviere Socket Mode in deiner Slack-App."
  },
  es: {
    manifest: "Manifiesto de la aplicación (JSON)",
    create: "Crear una aplicación de Slack con el manifiesto",
    app: "Token de la aplicación (Basic Information → App-Level Tokens)",
    bot: "Token del bot (OAuth & Permissions)",
    check: "Comprueba el token {token}.",
    mismatch: "Usa dos tokens de la misma aplicación de Slack.",
    missing: "Concede {scope} y reinstala la aplicación de Slack.",
    enable: "Activa Socket Mode en tu aplicación de Slack."
  },
  it: {
    manifest: "Manifesto dell’app (JSON)",
    create: "Crea un’app Slack dal manifesto",
    app: "Token dell’app (Basic Information → App-Level Tokens)",
    bot: "Token del bot (OAuth & Permissions)",
    check: "Verifica il token {token}.",
    mismatch: "Usa due token della stessa app Slack.",
    missing: "Concedi {scope} e reinstalla l’app Slack.",
    enable: "Attiva Socket Mode nella tua app Slack."
  },
  ja: {
    manifest: "アプリのマニフェスト（JSON）",
    create: "マニフェストから Slack アプリを作成",
    app: "アプリトークン（Basic Information → App-Level Tokens）",
    bot: "ボットトークン（OAuth & Permissions）",
    check: "{token} トークンを確認してください。",
    mismatch: "同じ Slack アプリのトークンを 2 つ使用してください。",
    missing: "{scope} を許可し、Slack アプリを再インストールしてください。",
    enable: "Slack アプリで Socket Mode を有効にしてください。"
  },
  ko: {
    manifest: "앱 매니페스트(JSON)",
    create: "매니페스트로 Slack 앱 만들기",
    app: "앱 토큰 (Basic Information → App-Level Tokens)",
    bot: "봇 토큰 (OAuth & Permissions)",
    check: "{token} 토큰을 확인하세요.",
    mismatch: "같은 Slack 앱의 토큰 두 개를 사용하세요.",
    missing: "{scope} 권한을 부여하고 Slack 앱을 다시 설치하세요.",
    enable: "Slack 앱에서 Socket Mode를 켜세요."
  },
  nl: {
    manifest: "Appmanifest (JSON)",
    create: "Slack-app maken met het manifest",
    app: "App-token (Basic Information → App-Level Tokens)",
    bot: "Bottoken (OAuth & Permissions)",
    check: "Controleer het token {token}.",
    mismatch: "Gebruik twee tokens van dezelfde Slack-app.",
    missing: "Geef toestemming voor {scope} en installeer de Slack-app opnieuw.",
    enable: "Schakel Socket Mode in je Slack-app in."
  },
  pl: {
    manifest: "Manifest aplikacji (JSON)",
    create: "Utwórz aplikację Slack z manifestu",
    app: "Token aplikacji (Basic Information → App-Level Tokens)",
    bot: "Token bota (OAuth & Permissions)",
    check: "Sprawdź token {token}.",
    mismatch: "Użyj dwóch tokenów tej samej aplikacji Slack.",
    missing: "Przyznaj uprawnienie {scope} i zainstaluj ponownie aplikację Slack.",
    enable: "Włącz Socket Mode w aplikacji Slack."
  },
  "pt-BR": {
    manifest: "Manifesto do app (JSON)",
    create: "Criar um app do Slack com o manifesto",
    app: "Token do app (Basic Information → App-Level Tokens)",
    bot: "Token do bot (OAuth & Permissions)",
    check: "Confira o token {token}.",
    mismatch: "Use dois tokens do mesmo app do Slack.",
    missing: "Conceda {scope} e reinstale o app do Slack.",
    enable: "Ative o Socket Mode no seu app do Slack."
  },
  "zh-CN": {
    manifest: "应用清单 (JSON)",
    create: "通过清单创建 Slack 应用",
    app: "应用令牌 (Basic Information → App-Level Tokens)",
    bot: "机器人令牌 (OAuth & Permissions)",
    check: "请检查 {token} 令牌。",
    mismatch: "请使用同一个 Slack 应用的两个令牌。",
    missing: "请授予 {scope} 权限并重新安装 Slack 应用。",
    enable: "请在 Slack 应用中启用 Socket Mode。"
  }
};

// src/screens.ts
var t = createTranslator(messages_default);
var manifest = JSON.stringify(appManifest);
function credentialError(error) {
  if (error === wrongApp || error === wrongBot) return t("check", { token: error === wrongApp ? "xapp-" : "xoxb-" });
  if (error === mismatch) return t("mismatch");
  if (error === "Enable Slack Socket Mode") return t("enable");
  const scope = ["connections:write", ...scopes].find((item) => error === missing(item));
  return scope ? t("missing", { scope }) : void 0;
}
function screens() {
  return {
    pluginId: "slack",
    name: "Slack",
    credentialError,
    own: {
      help: {
        // Slack opens the creation with the manifest already in place; the copy is for whoever does it by hand.
        label: t("create"),
        url: `https://api.slack.com/apps?new_app=1&manifest_json=${encodeURIComponent(manifest)}`,
        template: { label: t("manifest"), value: manifest }
      },
      fields: [
        { name: "appToken", label: t("app"), placeholder: "xapp-…" },
        { name: "botToken", label: t("bot"), placeholder: "xoxb-…" }
      ]
    }
  };
}

// src/client.tsx
function apply(ctx) {
  registerMessagingSettings(ctx, styles_default, screens);
}
export {
  apply
};
