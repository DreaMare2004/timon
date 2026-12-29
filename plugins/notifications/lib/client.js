import {
  applyNotificationPrefs,
  feedFetchLimit,
  isFeedFiltered,
  toggleActionOnly,
  useNotificationPrefs,
  visibleNotificationTotal,
  visibleNotificationTypes
} from "/api/ui/plugin-bundles/notifications/client-chunk-XYP4KN3G.js";
import {
  CUSTOM_SOUND,
  HIDDEN_TAB_DELAY_MS,
  SOUND_EVENTS,
  audioUnlocked,
  browserClaimEnv,
  claimSound,
  currentNotificationSoundPrefs,
  installAudioUnlock,
  playSound,
  restoreCustomSound,
  soundTriggerOf,
  stopNotificationSounds,
  subscribeNotificationSoundPrefs
} from "/api/ui/plugin-bundles/notifications/client-chunk-GQPSUXCP.js";
import {
  Bell,
  Check,
  Zap,
  t
} from "/api/ui/plugin-bundles/notifications/client-chunk-HEZLS42P.js";

// src/client.tsx
import { createElement as createElement6, lazy, Suspense } from "react";
import { installPackageStyles, registerCockpitCard, registerProductPage, scopedToPackage as scopedToPackage2, whilePageAllowed } from "@timon/system";

// timon:styles
var styles_default = ":where([data-timon-in-notifications]) .pointer-events-none, :where([data-timon-in-notifications]).pointer-events-none {\npointer-events: none\n}\n:where([data-timon-in-notifications]) .\\!visible, :where([data-timon-in-notifications]).\\!visible {\nvisibility: visible !important\n}\n:where([data-timon-in-notifications]) .visible, :where([data-timon-in-notifications]).visible {\nvisibility: visible\n}\n:where([data-timon-in-notifications]) .fixed, :where([data-timon-in-notifications]).fixed {\nposition: fixed\n}\n:where([data-timon-in-notifications]) .absolute, :where([data-timon-in-notifications]).absolute {\nposition: absolute\n}\n:where([data-timon-in-notifications]) .relative, :where([data-timon-in-notifications]).relative {\nposition: relative\n}\n:where([data-timon-in-notifications]) .-bottom-1, :where([data-timon-in-notifications]).-bottom-1 {\nbottom: -0.25rem\n}\n:where([data-timon-in-notifications]) .-right-1\\.5, :where([data-timon-in-notifications]).-right-1\\.5 {\nright: -0.375rem\n}\n:where([data-timon-in-notifications]) .right-0\\.5, :where([data-timon-in-notifications]).right-0\\.5 {\nright: 0.125rem\n}\n:where([data-timon-in-notifications]) .top-0\\.5, :where([data-timon-in-notifications]).top-0\\.5 {\ntop: 0.125rem\n}\n:where([data-timon-in-notifications]) .z-10, :where([data-timon-in-notifications]).z-10 {\nz-index: 10\n}\n:where([data-timon-in-notifications]) .mx-auto, :where([data-timon-in-notifications]).mx-auto {\nmargin-left: auto;\nmargin-right: auto\n}\n:where([data-timon-in-notifications]) .mb-6, :where([data-timon-in-notifications]).mb-6 {\nmargin-bottom: 1.5rem\n}\n:where([data-timon-in-notifications]) .ml-auto, :where([data-timon-in-notifications]).ml-auto {\nmargin-left: auto\n}\n:where([data-timon-in-notifications]) .mt-0\\.5, :where([data-timon-in-notifications]).mt-0\\.5 {\nmargin-top: 0.125rem\n}\n:where([data-timon-in-notifications]) .mt-1, :where([data-timon-in-notifications]).mt-1 {\nmargin-top: 0.25rem\n}\n:where([data-timon-in-notifications]) .mt-1\\.5, :where([data-timon-in-notifications]).mt-1\\.5 {\nmargin-top: 0.375rem\n}\n:where([data-timon-in-notifications]) .mt-3, :where([data-timon-in-notifications]).mt-3 {\nmargin-top: 0.75rem\n}\n:where([data-timon-in-notifications]) .mt-4, :where([data-timon-in-notifications]).mt-4 {\nmargin-top: 1rem\n}\n:where([data-timon-in-notifications]) .line-clamp-2, :where([data-timon-in-notifications]).line-clamp-2 {\noverflow: hidden;\ndisplay: -webkit-box;\n-webkit-box-orient: vertical;\n-webkit-line-clamp: 2\n}\n:where([data-timon-in-notifications]) .block, :where([data-timon-in-notifications]).block {\ndisplay: block\n}\n:where([data-timon-in-notifications]) .flex, :where([data-timon-in-notifications]).flex {\ndisplay: flex\n}\n:where([data-timon-in-notifications]) .inline-flex, :where([data-timon-in-notifications]).inline-flex {\ndisplay: inline-flex\n}\n:where([data-timon-in-notifications]) .grid, :where([data-timon-in-notifications]).grid {\ndisplay: grid\n}\n:where([data-timon-in-notifications]) .hidden, :where([data-timon-in-notifications]).hidden {\ndisplay: none\n}\n:where([data-timon-in-notifications]) .size-3, :where([data-timon-in-notifications]).size-3 {\nwidth: 0.75rem;\nheight: 0.75rem\n}\n:where([data-timon-in-notifications]) .size-3\\.5, :where([data-timon-in-notifications]).size-3\\.5 {\nwidth: 0.875rem;\nheight: 0.875rem\n}\n:where([data-timon-in-notifications]) .size-4, :where([data-timon-in-notifications]).size-4 {\nwidth: 1rem;\nheight: 1rem\n}\n:where([data-timon-in-notifications]) .size-5, :where([data-timon-in-notifications]).size-5 {\nwidth: 1.25rem;\nheight: 1.25rem\n}\n:where([data-timon-in-notifications]) .size-6, :where([data-timon-in-notifications]).size-6 {\nwidth: 1.5rem;\nheight: 1.5rem\n}\n:where([data-timon-in-notifications]) .size-7, :where([data-timon-in-notifications]).size-7 {\nwidth: 1.75rem;\nheight: 1.75rem\n}\n:where([data-timon-in-notifications]) .size-8, :where([data-timon-in-notifications]).size-8 {\nwidth: 2rem;\nheight: 2rem\n}\n:where([data-timon-in-notifications]) .h-8, :where([data-timon-in-notifications]).h-8 {\nheight: 2rem\n}\n:where([data-timon-in-notifications]) .h-full, :where([data-timon-in-notifications]).h-full {\nheight: 100%\n}\n:where([data-timon-in-notifications]) .min-h-0, :where([data-timon-in-notifications]).min-h-0 {\nmin-height: 0px\n}\n:where([data-timon-in-notifications]) .w-20, :where([data-timon-in-notifications]).w-20 {\nwidth: 5rem\n}\n:where([data-timon-in-notifications]) .w-full, :where([data-timon-in-notifications]).w-full {\nwidth: 100%\n}\n:where([data-timon-in-notifications]) .min-w-0, :where([data-timon-in-notifications]).min-w-0 {\nmin-width: 0px\n}\n:where([data-timon-in-notifications]) .min-w-4, :where([data-timon-in-notifications]).min-w-4 {\nmin-width: 1rem\n}\n:where([data-timon-in-notifications]) .max-w-2xl, :where([data-timon-in-notifications]).max-w-2xl {\nmax-width: 42rem\n}\n:where([data-timon-in-notifications]) .max-w-\\[65ch\\], :where([data-timon-in-notifications]).max-w-\\[65ch\\] {\nmax-width: 65ch\n}\n:where([data-timon-in-notifications]) .flex-1, :where([data-timon-in-notifications]).flex-1 {\nflex: 1 1 0%\n}\n:where([data-timon-in-notifications]) .shrink-0, :where([data-timon-in-notifications]).shrink-0 {\nflex-shrink: 0\n}\n:where([data-timon-in-notifications]) .basis-full, :where([data-timon-in-notifications]).basis-full {\nflex-basis: 100%\n}\n:where([data-timon-in-notifications]) .cursor-pointer, :where([data-timon-in-notifications]).cursor-pointer {\ncursor: pointer\n}\n:where([data-timon-in-notifications]) .flex-col, :where([data-timon-in-notifications]).flex-col {\nflex-direction: column\n}\n:where([data-timon-in-notifications]) .flex-wrap, :where([data-timon-in-notifications]).flex-wrap {\nflex-wrap: wrap\n}\n:where([data-timon-in-notifications]) .place-items-center, :where([data-timon-in-notifications]).place-items-center {\nplace-items: center\n}\n:where([data-timon-in-notifications]) .items-start, :where([data-timon-in-notifications]).items-start {\nalign-items: flex-start\n}\n:where([data-timon-in-notifications]) .items-end, :where([data-timon-in-notifications]).items-end {\nalign-items: flex-end\n}\n:where([data-timon-in-notifications]) .items-center, :where([data-timon-in-notifications]).items-center {\nalign-items: center\n}\n:where([data-timon-in-notifications]) .justify-center, :where([data-timon-in-notifications]).justify-center {\njustify-content: center\n}\n:where([data-timon-in-notifications]) .justify-between, :where([data-timon-in-notifications]).justify-between {\njustify-content: space-between\n}\n:where([data-timon-in-notifications]) .gap-0\\.5, :where([data-timon-in-notifications]).gap-0\\.5 {\ngap: 0.125rem\n}\n:where([data-timon-in-notifications]) .gap-1, :where([data-timon-in-notifications]).gap-1 {\ngap: 0.25rem\n}\n:where([data-timon-in-notifications]) .gap-1\\.5, :where([data-timon-in-notifications]).gap-1\\.5 {\ngap: 0.375rem\n}\n:where([data-timon-in-notifications]) .gap-2, :where([data-timon-in-notifications]).gap-2 {\ngap: 0.5rem\n}\n:where([data-timon-in-notifications]) .gap-2\\.5, :where([data-timon-in-notifications]).gap-2\\.5 {\ngap: 0.625rem\n}\n:where([data-timon-in-notifications]) .gap-3, :where([data-timon-in-notifications]).gap-3 {\ngap: 0.75rem\n}\n:where([data-timon-in-notifications]) .gap-x-4, :where([data-timon-in-notifications]).gap-x-4 {\ncolumn-gap: 1rem\n}\n:where([data-timon-in-notifications]) .gap-y-1\\.5, :where([data-timon-in-notifications]).gap-y-1\\.5 {\nrow-gap: 0.375rem\n}\n:where([data-timon-in-notifications]) .gap-y-2, :where([data-timon-in-notifications]).gap-y-2 {\nrow-gap: 0.5rem\n}\n:where([data-timon-in-notifications]) :is(.space-y-2 > :not([hidden]) ~ :not([hidden])), :where([data-timon-in-notifications]):is(.space-y-2 > :not([hidden]) ~ :not([hidden])) {\n--tw-space-y-reverse: 0;\nmargin-top: calc(0.5rem * calc(1 - var(--tw-space-y-reverse)));\nmargin-bottom: calc(0.5rem * var(--tw-space-y-reverse))\n}\n:where([data-timon-in-notifications]) .self-center, :where([data-timon-in-notifications]).self-center {\nalign-self: center\n}\n:where([data-timon-in-notifications]) .overflow-y-auto, :where([data-timon-in-notifications]).overflow-y-auto {\noverflow-y: auto\n}\n:where([data-timon-in-notifications]) .overscroll-contain, :where([data-timon-in-notifications]).overscroll-contain {\noverscroll-behavior: contain\n}\n:where([data-timon-in-notifications]) .truncate, :where([data-timon-in-notifications]).truncate {\noverflow: hidden;\ntext-overflow: ellipsis;\nwhite-space: nowrap\n}\n:where([data-timon-in-notifications]) .whitespace-pre-wrap, :where([data-timon-in-notifications]).whitespace-pre-wrap {\nwhite-space: pre-wrap\n}\n:where([data-timon-in-notifications]) .break-words, :where([data-timon-in-notifications]).break-words {\noverflow-wrap: break-word\n}\n:where([data-timon-in-notifications]) .rounded-\\[5px\\], :where([data-timon-in-notifications]).rounded-\\[5px\\] {\nborder-radius: 5px\n}\n:where([data-timon-in-notifications]) .rounded-full, :where([data-timon-in-notifications]).rounded-full {\nborder-radius: 9999px\n}\n:where([data-timon-in-notifications]) .rounded-lg, :where([data-timon-in-notifications]).rounded-lg {\nborder-radius: var(--radius)\n}\n:where([data-timon-in-notifications]) .rounded-md, :where([data-timon-in-notifications]).rounded-md {\nborder-radius: calc(var(--radius) * 0.8)\n}\n:where([data-timon-in-notifications]) .rounded-sm, :where([data-timon-in-notifications]).rounded-sm {\nborder-radius: calc(var(--radius) * 0.6)\n}\n:where([data-timon-in-notifications]) .rounded-xl, :where([data-timon-in-notifications]).rounded-xl {\nborder-radius: min(16px, calc(var(--radius) * 1.2))\n}\n:where([data-timon-in-notifications]) .border, :where([data-timon-in-notifications]).border {\nborder-width: 1px\n}\n:where([data-timon-in-notifications]) .border-border, :where([data-timon-in-notifications]).border-border {\nborder-color: hsl(var(--border))\n}\n:where([data-timon-in-notifications]) .border-border\\/60, :where([data-timon-in-notifications]).border-border\\/60 {\nborder-color: hsl(var(--border) / 0.6)\n}\n:where([data-timon-in-notifications]) .bg-destructive, :where([data-timon-in-notifications]).bg-destructive {\nbackground-color: hsl(var(--destructive))\n}\n:where([data-timon-in-notifications]) .bg-field-page, :where([data-timon-in-notifications]).bg-field-page {\n--tw-bg-opacity: 1;\nbackground-color: hsl(var(--field, var(--background)) / var(--field-alpha, var(--tw-bg-opacity, 1)))\n}\n:where([data-timon-in-notifications]) .bg-foreground\\/\\[0\\.03\\], :where([data-timon-in-notifications]).bg-foreground\\/\\[0\\.03\\] {\nbackground-color: hsl(var(--foreground) / 0.03)\n}\n:where([data-timon-in-notifications]) .bg-muted, :where([data-timon-in-notifications]).bg-muted {\nbackground-color: hsl(var(--muted))\n}\n:where([data-timon-in-notifications]) .bg-panel-card\\/80, :where([data-timon-in-notifications]).bg-panel-card\\/80 {\nbackground-color: hsl(var(--panel, var(--card)) / var(--panel-alpha, 0.8))\n}\n:where([data-timon-in-notifications]) .bg-popover, :where([data-timon-in-notifications]).bg-popover {\nbackground-color: hsl(var(--popover))\n}\n:where([data-timon-in-notifications]) .bg-warning\\/10, :where([data-timon-in-notifications]).bg-warning\\/10 {\nbackground-color: hsl(var(--warning) / 0.1)\n}\n:where([data-timon-in-notifications]) .p-0, :where([data-timon-in-notifications]).p-0 {\npadding: 0px\n}\n:where([data-timon-in-notifications]) .px-1, :where([data-timon-in-notifications]).px-1 {\npadding-left: 0.25rem;\npadding-right: 0.25rem\n}\n:where([data-timon-in-notifications]) .px-1\\.5, :where([data-timon-in-notifications]).px-1\\.5 {\npadding-left: 0.375rem;\npadding-right: 0.375rem\n}\n:where([data-timon-in-notifications]) .px-2, :where([data-timon-in-notifications]).px-2 {\npadding-left: 0.5rem;\npadding-right: 0.5rem\n}\n:where([data-timon-in-notifications]) .px-3, :where([data-timon-in-notifications]).px-3 {\npadding-left: 0.75rem;\npadding-right: 0.75rem\n}\n:where([data-timon-in-notifications]) .px-4, :where([data-timon-in-notifications]).px-4 {\npadding-left: 1rem;\npadding-right: 1rem\n}\n:where([data-timon-in-notifications]) .py-0\\.5, :where([data-timon-in-notifications]).py-0\\.5 {\npadding-top: 0.125rem;\npadding-bottom: 0.125rem\n}\n:where([data-timon-in-notifications]) .py-1, :where([data-timon-in-notifications]).py-1 {\npadding-top: 0.25rem;\npadding-bottom: 0.25rem\n}\n:where([data-timon-in-notifications]) .py-2, :where([data-timon-in-notifications]).py-2 {\npadding-top: 0.5rem;\npadding-bottom: 0.5rem\n}\n:where([data-timon-in-notifications]) .py-2\\.5, :where([data-timon-in-notifications]).py-2\\.5 {\npadding-top: 0.625rem;\npadding-bottom: 0.625rem\n}\n:where([data-timon-in-notifications]) .py-3, :where([data-timon-in-notifications]).py-3 {\npadding-top: 0.75rem;\npadding-bottom: 0.75rem\n}\n:where([data-timon-in-notifications]) .py-6, :where([data-timon-in-notifications]).py-6 {\npadding-top: 1.5rem;\npadding-bottom: 1.5rem\n}\n:where([data-timon-in-notifications]) .py-px, :where([data-timon-in-notifications]).py-px {\npadding-top: 1px;\npadding-bottom: 1px\n}\n:where([data-timon-in-notifications]) .pb-1, :where([data-timon-in-notifications]).pb-1 {\npadding-bottom: 0.25rem\n}\n:where([data-timon-in-notifications]) .pb-2, :where([data-timon-in-notifications]).pb-2 {\npadding-bottom: 0.5rem\n}\n:where([data-timon-in-notifications]) .pb-8, :where([data-timon-in-notifications]).pb-8 {\npadding-bottom: 2rem\n}\n:where([data-timon-in-notifications]) .pt-1, :where([data-timon-in-notifications]).pt-1 {\npadding-top: 0.25rem\n}\n:where([data-timon-in-notifications]) .pt-1\\.5, :where([data-timon-in-notifications]).pt-1\\.5 {\npadding-top: 0.375rem\n}\n:where([data-timon-in-notifications]) .pt-2\\.5, :where([data-timon-in-notifications]).pt-2\\.5 {\npadding-top: 0.625rem\n}\n:where([data-timon-in-notifications]) .pt-4, :where([data-timon-in-notifications]).pt-4 {\npadding-top: 1rem\n}\n:where([data-timon-in-notifications]) .text-center, :where([data-timon-in-notifications]).text-center {\ntext-align: center\n}\n:where([data-timon-in-notifications]) .text-\\[10\\.5px\\], :where([data-timon-in-notifications]).text-\\[10\\.5px\\] {\nfont-size: 10.5px\n}\n:where([data-timon-in-notifications]) .text-\\[11\\.5px\\], :where([data-timon-in-notifications]).text-\\[11\\.5px\\] {\nfont-size: 11.5px\n}\n:where([data-timon-in-notifications]) .text-\\[12\\.5px\\], :where([data-timon-in-notifications]).text-\\[12\\.5px\\] {\nfont-size: 12.5px\n}\n:where([data-timon-in-notifications]) .text-\\[12px\\], :where([data-timon-in-notifications]).text-\\[12px\\] {\nfont-size: 12px\n}\n:where([data-timon-in-notifications]) .text-\\[13\\.5px\\], :where([data-timon-in-notifications]).text-\\[13\\.5px\\] {\nfont-size: 13.5px\n}\n:where([data-timon-in-notifications]) .text-\\[13px\\], :where([data-timon-in-notifications]).text-\\[13px\\] {\nfont-size: 13px\n}\n:where([data-timon-in-notifications]) .text-\\[9\\.5px\\], :where([data-timon-in-notifications]).text-\\[9\\.5px\\] {\nfont-size: 9.5px\n}\n:where([data-timon-in-notifications]) .text-\\[9px\\], :where([data-timon-in-notifications]).text-\\[9px\\] {\nfont-size: 9px\n}\n:where([data-timon-in-notifications]) .text-lg, :where([data-timon-in-notifications]).text-lg {\nfont-size: 1.125rem;\nline-height: 1.75rem\n}\n:where([data-timon-in-notifications]) .text-sm, :where([data-timon-in-notifications]).text-sm {\nfont-size: 0.875rem;\nline-height: 1.25rem\n}\n:where([data-timon-in-notifications]) .text-xs, :where([data-timon-in-notifications]).text-xs {\nfont-size: 0.75rem;\nline-height: 1rem\n}\n:where([data-timon-in-notifications]) .font-bold, :where([data-timon-in-notifications]).font-bold {\nfont-weight: 700\n}\n:where([data-timon-in-notifications]) .font-medium, :where([data-timon-in-notifications]).font-medium {\nfont-weight: 500\n}\n:where([data-timon-in-notifications]) .font-semibold, :where([data-timon-in-notifications]).font-semibold {\nfont-weight: 600\n}\n:where([data-timon-in-notifications]) .tabular-nums, :where([data-timon-in-notifications]).tabular-nums {\n--tw-numeric-spacing: tabular-nums;\nfont-variant-numeric: var(--tw-ordinal) var(--tw-slashed-zero) var(--tw-numeric-figure) var(--tw-numeric-spacing) var(--tw-numeric-fraction)\n}\n:where([data-timon-in-notifications]) .leading-4, :where([data-timon-in-notifications]).leading-4 {\nline-height: 1rem\n}\n:where([data-timon-in-notifications]) .leading-relaxed, :where([data-timon-in-notifications]).leading-relaxed {\nline-height: 1.625\n}\n:where([data-timon-in-notifications]) .leading-snug, :where([data-timon-in-notifications]).leading-snug {\nline-height: 1.375\n}\n:where([data-timon-in-notifications]) .text-foreground, :where([data-timon-in-notifications]).text-foreground {\ncolor: hsl(var(--foreground))\n}\n:where([data-timon-in-notifications]) .text-muted-foreground, :where([data-timon-in-notifications]).text-muted-foreground {\ncolor: hsl(var(--muted-foreground))\n}\n:where([data-timon-in-notifications]) .text-muted-foreground\\/70, :where([data-timon-in-notifications]).text-muted-foreground\\/70 {\ncolor: hsl(var(--muted-foreground) / 0.7)\n}\n:where([data-timon-in-notifications]) .text-warning, :where([data-timon-in-notifications]).text-warning {\ncolor: hsl(var(--warning))\n}\n:where([data-timon-in-notifications]) .text-white, :where([data-timon-in-notifications]).text-white {\n--tw-text-opacity: 1;\ncolor: rgb(255 255 255 / var(--tw-text-opacity, 1))\n}\n:where([data-timon-in-notifications]) .accent-primary, :where([data-timon-in-notifications]).accent-primary {\naccent-color: hsl(var(--primary))\n}\n:where([data-timon-in-notifications]) .opacity-30, :where([data-timon-in-notifications]).opacity-30 {\nopacity: 0.3\n}\n:where([data-timon-in-notifications]) .opacity-60, :where([data-timon-in-notifications]).opacity-60 {\nopacity: 0.6\n}\n:where([data-timon-in-notifications]) .outline-none, :where([data-timon-in-notifications]).outline-none {\noutline: 2px solid transparent;\noutline-offset: 2px\n}\n:where([data-timon-in-notifications]) .ring-2, :where([data-timon-in-notifications]).ring-2 {\n--tw-ring-offset-shadow: var(--tw-ring-inset) 0 0 0 var(--tw-ring-offset-width) var(--tw-ring-offset-color);\n--tw-ring-shadow: var(--tw-ring-inset) 0 0 0 calc(2px + var(--tw-ring-offset-width)) var(--tw-ring-color);\nbox-shadow: var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow, 0 0 #0000)\n}\n:where([data-timon-in-notifications]) .ring-popover, :where([data-timon-in-notifications]).ring-popover {\n--tw-ring-color: hsl(var(--popover))\n}\n:where([data-timon-in-notifications]) .filter, :where([data-timon-in-notifications]).filter {\nfilter: var(--tw-blur) var(--tw-brightness) var(--tw-contrast) var(--tw-grayscale) var(--tw-hue-rotate) var(--tw-invert) var(--tw-saturate) var(--tw-sepia) var(--tw-drop-shadow)\n}\n:where([data-timon-in-notifications]) .transition-colors, :where([data-timon-in-notifications]).transition-colors {\ntransition-property: color, background-color, border-color, text-decoration-color, fill, stroke;\ntransition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);\ntransition-duration: 150ms\n}\n@keyframes enter {\nfrom {\nopacity: var(--tw-enter-opacity, 1);\ntransform: translate3d(var(--tw-enter-translate-x, 0), var(--tw-enter-translate-y, 0), 0) scale3d(var(--tw-enter-scale, 1), var(--tw-enter-scale, 1), var(--tw-enter-scale, 1)) rotate(var(--tw-enter-rotate, 0))\n}\n}\n@keyframes exit {\nto {\nopacity: var(--tw-exit-opacity, 1);\ntransform: translate3d(var(--tw-exit-translate-x, 0), var(--tw-exit-translate-y, 0), 0) scale3d(var(--tw-exit-scale, 1), var(--tw-exit-scale, 1), var(--tw-exit-scale, 1)) rotate(var(--tw-exit-rotate, 0))\n}\n}\n:where([data-timon-in-notifications]) .running, :where([data-timon-in-notifications]).running {\nanimation-play-state: running\n}\n:where([data-timon-in-notifications]) .hover\\:bg-foreground\\/\\[0\\.06\\]:hover, :where([data-timon-in-notifications]).hover\\:bg-foreground\\/\\[0\\.06\\]:hover {\nbackground-color: hsl(var(--foreground) / 0.06)\n}\n:where([data-timon-in-notifications]) .hover\\:bg-muted:hover, :where([data-timon-in-notifications]).hover\\:bg-muted:hover {\nbackground-color: hsl(var(--muted))\n}\n:where([data-timon-in-notifications]) .hover\\:bg-muted\\/50:hover, :where([data-timon-in-notifications]).hover\\:bg-muted\\/50:hover {\nbackground-color: hsl(var(--muted) / 0.5)\n}\n:where([data-timon-in-notifications]) .hover\\:bg-warning\\/20:hover, :where([data-timon-in-notifications]).hover\\:bg-warning\\/20:hover {\nbackground-color: hsl(var(--warning) / 0.2)\n}\n:where([data-timon-in-notifications]) .hover\\:text-foreground:hover, :where([data-timon-in-notifications]).hover\\:text-foreground:hover {\ncolor: hsl(var(--foreground))\n}\n:where([data-timon-in-notifications]) .hover\\:text-primary:hover, :where([data-timon-in-notifications]).hover\\:text-primary:hover {\ncolor: hsl(var(--primary))\n}\n:where([data-timon-in-notifications]) .focus\\:outline-none:focus, :where([data-timon-in-notifications]).focus\\:outline-none:focus {\noutline: 2px solid transparent;\noutline-offset: 2px\n}\n:where([data-timon-in-notifications]) .focus\\:ring-1:focus, :where([data-timon-in-notifications]).focus\\:ring-1:focus {\n--tw-ring-offset-shadow: var(--tw-ring-inset) 0 0 0 var(--tw-ring-offset-width) var(--tw-ring-offset-color);\n--tw-ring-shadow: var(--tw-ring-inset) 0 0 0 calc(1px + var(--tw-ring-offset-width)) var(--tw-ring-color);\nbox-shadow: var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow, 0 0 #0000)\n}\n:where([data-timon-in-notifications]) .focus\\:ring-primary:focus, :where([data-timon-in-notifications]).focus\\:ring-primary:focus {\n--tw-ring-color: hsl(var(--primary))\n}\n:where([data-timon-in-notifications]) .focus-visible\\:outline-none:focus-visible, :where([data-timon-in-notifications]).focus-visible\\:outline-none:focus-visible {\noutline: 2px solid transparent;\noutline-offset: 2px\n}\n:where([data-timon-in-notifications]) .focus-visible\\:ring-2:focus-visible, :where([data-timon-in-notifications]).focus-visible\\:ring-2:focus-visible {\n--tw-ring-offset-shadow: var(--tw-ring-inset) 0 0 0 var(--tw-ring-offset-width) var(--tw-ring-offset-color);\n--tw-ring-shadow: var(--tw-ring-inset) 0 0 0 calc(2px + var(--tw-ring-offset-width)) var(--tw-ring-color);\nbox-shadow: var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow, 0 0 #0000)\n}\n:where([data-timon-in-notifications]) .focus-visible\\:ring-ring:focus-visible, :where([data-timon-in-notifications]).focus-visible\\:ring-ring:focus-visible {\n--tw-ring-color: hsl(var(--ring))\n}\n:where([data-timon-in-notifications]) .disabled\\:pointer-events-none:disabled, :where([data-timon-in-notifications]).disabled\\:pointer-events-none:disabled {\npointer-events: none\n}\n:where([data-timon-in-notifications]) .disabled\\:opacity-40:disabled, :where([data-timon-in-notifications]).disabled\\:opacity-40:disabled {\nopacity: 0.4\n}\n:where([data-timon-in-notifications]) .disabled\\:opacity-60:disabled, :where([data-timon-in-notifications]).disabled\\:opacity-60:disabled {\nopacity: 0.6\n}\n@media (pointer:coarse) {\n:is([data-timon-in-notifications]) .\\[\\@media_\\(pointer\\:coarse\\)\\]\\:text-\\[16px\\], :is([data-timon-in-notifications]).\\[\\@media_\\(pointer\\:coarse\\)\\]\\:text-\\[16px\\] {\nfont-size: 16px\n}\n}";

// src/bell-widget.tsx
import { createElement as createElement5, Fragment as Fragment5 } from "react";

// src/notification-bell.tsx
import { createElement as createElement3, Fragment as Fragment3, useEffect as useEffect2, useId, useRef as useRef2, useState as useState2 } from "react";
import { AnchoredPopover, Button, cn as cn2 } from "@timon/ui";
import {
  AccountLinkDialog,
  PluginPermissionDialog,
  reportNoUnread,
  usePathname
} from "@timon/system";

// src/bell-badge.ts
var BADGE_MAX = 99;
function bellBadgeText(count) {
  if (!Number.isFinite(count)) return null;
  const n = Math.floor(count);
  if (n <= 0) return null;
  return n > BADGE_MAX ? `${BADGE_MAX}+` : String(n);
}

// src/notification-feed.tsx
import { createElement, Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@timon/ui";
import {
  AgentAvatar,
  ChatLink,
  CopyNotificationButton,
  Link,
  notificationHref,
  NotificationIconBadge,
  plainPreview,
  PluginPermissionNotificationAction,
  PRODUCT_NAME,
  reltime,
  sseOn,
  systemNotificationText,
  UrgentPill,
  useAgentIdentities,
  useBoardOn,
  useProviderAccess
} from "@timon/system";
var POLL_MS = 2e4;
var EMPTY = { rows: [], totalActive: 0, counts: void 0 };
function useNotificationFeed() {
  const { prefs, known, ready, setPrefs } = useNotificationPrefs();
  const [data, setData] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const fetchLimit = feedFetchLimit(prefs);
  const filtered = isFeedFiltered(prefs);
  const visibleKey = visibleNotificationTypes(prefs).join(",");
  const generation = useRef(0);
  const refresh = useCallback(async () => {
    const at = generation.current;
    try {
      const r = await fetch(`/api/ui/notifications?limit=${fetchLimit}`, { cache: "no-store" });
      if (!r.ok) return;
      const j = await r.json();
      if (at === generation.current) setData({ rows: j.notifications ?? [], totalActive: j.total_active ?? 0, counts: j.counts });
    } catch {
    } finally {
      if (at === generation.current) setLoading(false);
    }
  }, [fetchLimit]);
  useEffect(() => {
    if (!known) {
      generation.current += 1;
      setData(EMPTY);
      setLoading(true);
      return;
    }
    void refresh();
    const timer = setInterval(() => void refresh(), POLL_MS);
    const unsub = sseOn("notifications_changed", () => void refresh());
    return () => {
      clearInterval(timer);
      unsub();
    };
  }, [refresh, known]);
  const markRead = useCallback((id) => {
    setData((prev) => {
      const gone = prev.rows.find((n) => n.id === id);
      return {
        rows: prev.rows.filter((n) => n.id !== id),
        totalActive: Math.max(0, prev.totalActive - 1),
        counts: gone && prev.counts ? { ...prev.counts, [gone.type]: Math.max(0, (prev.counts[gone.type] ?? 0) - 1) } : prev.counts
      };
    });
    void fetch(`/api/ui/notifications/${encodeURIComponent(id)}/dismiss`, { method: "POST", cache: "no-store" }).catch(() => void 0).finally(() => void refresh());
  }, [refresh]);
  const markAllRead = useCallback(() => {
    const visible = visibleKey.split(",");
    setData((prev) => {
      if (!filtered) return { rows: [], totalActive: 0, counts: prev.counts && { action_required: 0, alert: 0, report: 0 } };
      const dropped = prev.counts ? visible.reduce((sum, type) => sum + (prev.counts?.[type] ?? 0), 0) : 0;
      return {
        rows: prev.rows.filter((n) => !visible.includes(n.type)),
        totalActive: Math.max(0, prev.totalActive - dropped),
        counts: prev.counts && { ...prev.counts, ...Object.fromEntries(visible.map((type) => [type, 0])) }
      };
    });
    const bodies = filtered ? visible.map((type) => JSON.stringify({ type })) : ["{}"];
    void Promise.all(bodies.map((body) => fetch("/api/ui/notifications/dismiss-all", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      cache: "no-store"
    }).catch(() => void 0))).finally(() => void refresh());
  }, [refresh, filtered, visibleKey]);
  const items = useMemo(() => applyNotificationPrefs(data.rows, prefs), [data.rows, prefs]);
  const total = visibleNotificationTotal(data.totalActive, data.counts, prefs);
  const actionOnly = prefs.actionOnly === true;
  const flipActionOnly = useCallback(() => {
    if (ready) setPrefs(toggleActionOnly(prefs));
  }, [ready, setPrefs, prefs]);
  return { items, total, loading: loading || !known, filtered, actionOnly, toggleActionOnly: flipActionOnly, markRead, markAllRead };
}
function NotificationFeed({
  items,
  loading,
  filtered = false,
  actionOnly = false,
  onRead,
  onNavigate,
  onPermissionReview,
  onAccountLinkReview,
  className
}) {
  const { identityOf } = useAgentIdentities();
  const providers = useProviderAccess();
  const board = useBoardOn();
  if (items.length === 0) {
    return /* @__PURE__ */ createElement("div", { className: cn("flex flex-col items-center justify-center gap-2 py-6 text-center text-muted-foreground", className) }, /* @__PURE__ */ createElement(Bell, { className: "size-5 opacity-30", "aria-hidden": "true" }), /* @__PURE__ */ createElement("p", { className: "text-xs" }, loading ? t("notifications.loading") : t(actionOnly ? "notifications.feed.emptyActionOnly" : filtered ? "notifications.emptyFiltered" : "notifications.empty")));
  }
  return (
    // Rows are set apart by space and their own hover surface, never by a rule.
    /* @__PURE__ */ createElement("ul", { className: cn("flex flex-col gap-0.5", className) }, items.map((n) => {
      const href = notificationHref(n, { providers, board });
      const display = systemNotificationText(n);
      const text = /* @__PURE__ */ createElement(Fragment, null, /* @__PURE__ */ createElement("span", { className: "flex min-w-0 items-center gap-1.5" }, /* @__PURE__ */ createElement("span", { className: "min-w-0 truncate text-[12.5px] font-medium leading-snug text-foreground", title: plainPreview(display.title) }, plainPreview(display.title)), n.urgent === 1 && /* @__PURE__ */ createElement(UrgentPill, { type: n.type, label: t("notifications.urgent") })), display.body && /* @__PURE__ */ createElement("p", { className: "mt-0.5 line-clamp-2 text-[11.5px] leading-snug text-muted-foreground" }, plainPreview(display.body)), /* @__PURE__ */ createElement("p", { className: "mt-1 flex min-w-0 items-center gap-1 text-[10.5px] text-muted-foreground/70", suppressHydrationWarning: true }, /* @__PURE__ */ createElement(
        "span",
        {
          "data-notification-agent": true,
          className: "truncate font-medium text-muted-foreground",
          style: n.agent ? { color: identityOf(n.agent).accent } : void 0
        },
        n.agent ?? PRODUCT_NAME
      ), /* @__PURE__ */ createElement("span", { "aria-hidden": "true" }, "·"), /* @__PURE__ */ createElement("span", { className: "shrink-0 tabular-nums" }, reltime(n.created_at), " ", t("notifications.ago"))));
      return /* @__PURE__ */ createElement("li", { key: n.id, "data-notification": n.id, className: "flex items-start gap-2.5 rounded-lg px-2 py-2 transition-colors hover:bg-muted/50" }, n.agent ? /* @__PURE__ */ createElement("span", { className: "relative mt-0.5 shrink-0", "aria-hidden": "true" }, /* @__PURE__ */ createElement(AgentAvatar, { identity: identityOf(n.agent), size: "sm", live: false }), /* @__PURE__ */ createElement("span", { className: "absolute -bottom-1 -right-1.5 rounded-[5px] bg-popover ring-2 ring-popover" }, /* @__PURE__ */ createElement(NotificationIconBadge, { n, urgent: n.urgent === 1, size: "xs" }))) : /* @__PURE__ */ createElement(NotificationIconBadge, { n, urgent: n.urgent === 1, className: "mt-0.5" }), /* @__PURE__ */ createElement("div", { className: "min-w-0 flex-1" }, href ? /* @__PURE__ */ createElement(
        ChatLink,
        {
          href,
          onClick: onNavigate,
          className: "block rounded-sm outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
        },
        text
      ) : text, /* @__PURE__ */ createElement(
        PluginPermissionNotificationAction,
        {
          notification: n,
          onReview: onPermissionReview,
          onAccountLinkReview
        }
      )), /* @__PURE__ */ createElement(CopyNotificationButton, { notification: display, className: "size-7" }), /* @__PURE__ */ createElement(
        "button",
        {
          type: "button",
          onClick: () => onRead(n.id),
          "aria-label": t("notifications.feed.markRead"),
          title: t("notifications.feed.markRead"),
          className: "grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground/70 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        },
        /* @__PURE__ */ createElement(Check, { className: "size-3.5" })
      ));
    }))
  );
}
function ActionOnlyToggle({ on, onToggle }) {
  return /* @__PURE__ */ createElement(
    "button",
    {
      type: "button",
      onClick: onToggle,
      "aria-pressed": on,
      title: t("notifications.feed.actionOnlyHint"),
      "data-notification-action-only": true,
      className: cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        on ? "bg-warning/10 text-warning hover:bg-warning/20" : "text-muted-foreground hover:bg-muted hover:text-foreground"
      )
    },
    /* @__PURE__ */ createElement(Zap, { className: "size-3", "aria-hidden": "true" }),
    t("notifications.feed.actionOnly")
  );
}
function MarkAllReadButton({ onClick, disabled }) {
  return /* @__PURE__ */ createElement(
    "button",
    {
      type: "button",
      onClick,
      disabled,
      className: "rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40"
    },
    t("notifications.feed.markAllRead")
  );
}
function SeeAllLink({ onClick }) {
  return /* @__PURE__ */ createElement(
    Link,
    {
      href: "/notifications",
      prefetch: false,
      onClick,
      className: "block rounded-lg px-2 py-2 text-center text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    },
    t("notifications.feed.seeAll")
  );
}

// src/scope.tsx
import { createElement as createElement2, Fragment as Fragment2 } from "react";
import { scopedToPackage } from "@timon/system";
var PLUGIN = "notifications";
var Scope = scopedToPackage(PLUGIN, ({ children }) => /* @__PURE__ */ createElement2(Fragment2, null, children));

// src/notification-bell.tsx
function NotificationBell({ placement = "below" } = {}) {
  const feed = useNotificationFeed();
  const pathname = usePathname();
  const [open, setOpen] = useState2(false);
  const [permission, setPermission] = useState2(null);
  const [accountLink, setAccountLink] = useState2(null);
  const button = useRef2(null);
  const panelId = useId();
  const badge = bellBadgeText(feed.total);
  const label = badge ? t("notifications.bell.unread", { count: badge }) : t("notifications.bell.open");
  const close = () => setOpen(false);
  useEffect2(() => {
    if (!feed.loading && feed.total === 0) reportNoUnread();
  }, [feed.loading, feed.total]);
  useEffect2(() => {
    setOpen(false);
    setPermission(null);
    setAccountLink(null);
  }, [pathname]);
  return /* @__PURE__ */ createElement3(Fragment3, null, /* @__PURE__ */ createElement3(
    Button,
    {
      ref: button,
      type: "button",
      variant: "ghost",
      size: "icon",
      "aria-label": label,
      title: label,
      "aria-expanded": open,
      "aria-controls": open ? panelId : void 0,
      "aria-haspopup": "dialog",
      onClick: () => setOpen((v) => !v),
      className: cn2(
        "relative z-10 shrink-0 text-muted-foreground hover:text-foreground",
        (open || pathname === "/notifications") && "text-foreground"
      )
    },
    /* @__PURE__ */ createElement3(Bell, { className: "size-4" }),
    badge && /* @__PURE__ */ createElement3(
      "span",
      {
        "aria-hidden": "true",
        className: "pointer-events-none absolute right-0.5 top-0.5 min-w-4 rounded-full bg-destructive px-1 text-center text-[9px] font-bold tabular-nums leading-4 text-white"
      },
      badge
    )
  ), /* @__PURE__ */ createElement3(
    AnchoredPopover,
    {
      open,
      onClose: close,
      anchorRef: button,
      placement,
      id: panelId,
      label: t("notifications.bell.open")
    },
    /* @__PURE__ */ createElement3(Scope, null, /* @__PURE__ */ createElement3("div", { className: "flex shrink-0 items-center gap-2 px-3 pb-1 pt-2.5" }, /* @__PURE__ */ createElement3("span", { className: "text-sm font-semibold" }, t("notifications.bell.open")), feed.total > 0 && /* @__PURE__ */ createElement3("span", { className: "rounded-full bg-muted px-1.5 text-[10.5px] font-medium tabular-nums text-muted-foreground" }, feed.total), /* @__PURE__ */ createElement3("span", { className: "ml-auto" }, /* @__PURE__ */ createElement3(MarkAllReadButton, { onClick: feed.markAllRead, disabled: feed.total === 0 }))), /* @__PURE__ */ createElement3("div", { className: "shrink-0 px-2 pb-1" }, /* @__PURE__ */ createElement3(ActionOnlyToggle, { on: feed.actionOnly, onToggle: feed.toggleActionOnly })), /* @__PURE__ */ createElement3(
      NotificationFeed,
      {
        items: feed.items,
        loading: feed.loading,
        filtered: feed.filtered,
        actionOnly: feed.actionOnly,
        onRead: feed.markRead,
        onNavigate: close,
        onPermissionReview: (target) => {
          close();
          setPermission(target);
        },
        onAccountLinkReview: (linkId) => {
          close();
          setAccountLink({ linkId });
        },
        className: "min-h-0 flex-1 overflow-y-auto overscroll-contain px-1.5"
      }
    ), /* @__PURE__ */ createElement3("div", { className: "shrink-0 px-2 pb-2 pt-1" }, /* @__PURE__ */ createElement3(SeeAllLink, { onClick: close })))
  ), /* @__PURE__ */ createElement3(
    PluginPermissionDialog,
    {
      target: permission,
      onClose: () => setPermission(null),
      restoreFocus: () => button.current?.focus()
    }
  ), /* @__PURE__ */ createElement3(
    AccountLinkDialog,
    {
      target: accountLink,
      onClose: () => setAccountLink(null),
      restoreFocus: () => button.current?.focus()
    }
  ));
}

// src/notifications-widget.tsx
import { createElement as createElement4, Fragment as Fragment4 } from "react";
import { Tile } from "@timon/ui";
function NotificationsWidget({ handle, className }) {
  const feed = useNotificationFeed();
  return /* @__PURE__ */ createElement4(
    Tile,
    {
      title: t("notifications.bell.open"),
      subtitle: feed.total > 0 ? String(feed.total) : void 0,
      className,
      bodyClassName: "p-0",
      actions: /* @__PURE__ */ createElement4(Fragment4, null, /* @__PURE__ */ createElement4(MarkAllReadButton, { onClick: feed.markAllRead, disabled: feed.total === 0 }), handle)
    },
    /* @__PURE__ */ createElement4("div", { className: "shrink-0 px-2 pb-1 pt-1.5" }, /* @__PURE__ */ createElement4(ActionOnlyToggle, { on: feed.actionOnly, onToggle: feed.toggleActionOnly })),
    /* @__PURE__ */ createElement4(
      NotificationFeed,
      {
        items: feed.items,
        loading: feed.loading,
        filtered: feed.filtered,
        actionOnly: feed.actionOnly,
        onRead: feed.markRead,
        className: "min-h-0 flex-1 overflow-y-auto overscroll-contain px-1.5"
      }
    ),
    /* @__PURE__ */ createElement4("div", { className: "shrink-0 px-2 pb-2 pt-1" }, /* @__PURE__ */ createElement4(SeeAllLink, null))
  );
}

// src/bell-widget.tsx
function BellWidget({ orientation, compact, handle, ...props }) {
  if (compact) {
    return /* @__PURE__ */ createElement5(Fragment5, null, /* @__PURE__ */ createElement5("span", { className: "flex shrink-0 items-center self-center" }, /* @__PURE__ */ createElement5(NotificationBell, { placement: orientation === "horizontal" ? "below" : "beside" })), handle);
  }
  return /* @__PURE__ */ createElement5(NotificationsWidget, { handle, ...props });
}

// src/sounds.ts
import { sseOn as sseOn2, toast } from "@timon/system";
import { callInProgress, onCallStart } from "@timon/ui";

// src/sound-behavior.ts
var STREAM_EVENTS = ["task_started", "task_done", "task_blocked", "event", "mission_turn_done"];
function startNotificationSounds(deps) {
  let alive = true;
  const sound = async (trigger, prefs) => {
    if (prefs.volume === 0) return;
    const setting = prefs.events[trigger.event];
    if (!setting.enabled) return;
    if (!deps.canPlay()) return;
    if (await deps.inCall()) return;
    if (!deps.visible()) await deps.wait(HIDDEN_TAB_DELAY_MS);
    if (!alive || !deps.canPlay()) return;
    if (!await claimSound(trigger.key, trigger.event, deps.claimEnv())) return;
    if (await deps.inCall()) return;
    if (!alive || !deps.play(setting.sound, prefs.volume, trigger.event)) return;
    if (await deps.inCall()) deps.stop();
  };
  const toast2 = async (trigger, prefs) => {
    if (trigger.event !== "taskStarted" || !prefs.taskStartedToast) return;
    if (!deps.visible()) await deps.wait(HIDDEN_TAB_DELAY_MS);
    if (!alive) return;
    if (!await claimSound(`toast:${trigger.key}`, "taskStartedToast", deps.claimEnv())) return;
    if (alive) deps.toast(trigger.title ?? "");
  };
  const handle = async (streamEvent, data) => {
    const trigger = soundTriggerOf(streamEvent, data);
    if (!trigger) return;
    const prefs = deps.prefs();
    if (!prefs) return;
    await Promise.all([sound(trigger, prefs), toast2(trigger, prefs)]);
  };
  const stops = STREAM_EVENTS.map((type) => deps.on(type, (event) => {
    if (typeof event.data === "string") void handle(type, event.data);
  }));
  stops.push(deps.onCallStart(deps.stop));
  return () => {
    alive = false;
    for (const stop of stops) stop();
    deps.stop();
  };
}

// src/sounds.ts
function playNotificationSounds() {
  const leaves = [
    // Keeps the settings loaded for the behavior, which reads them outside React.
    // …and decodes the imported files an event points at, so the first sound is not the default.
    subscribeNotificationSoundPrefs(() => {
      const prefs = currentNotificationSoundPrefs();
      if (!prefs) return;
      for (const event of SOUND_EVENTS) {
        if (prefs.events[event].sound === CUSTOM_SOUND) void restoreCustomSound(event);
      }
    }),
    installAudioUnlock(),
    startNotificationSounds({
      on: sseOn2,
      prefs: currentNotificationSoundPrefs,
      canPlay: audioUnlocked,
      visible: () => typeof document === "undefined" || document.visibilityState === "visible",
      claimEnv: browserClaimEnv,
      inCall: callInProgress,
      onCallStart,
      play: playSound,
      stop: stopNotificationSounds,
      toast: (title) => {
        toast(t("notifications.sounds.toast.taskStarted"), title ? { description: title } : void 0);
      },
      wait: (ms) => new Promise((resolve) => {
        setTimeout(resolve, ms);
      })
    })
  ];
  return () => {
    for (const leave of leaves.reverse()) leave();
  };
}

// src/client.tsx
var ROUTE = "/notifications";
var PICTO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg>';
var Page = lazy(() => import("/api/ui/plugin-bundles/notifications/client-notifications-page-OJYMSVNE.js").then((m) => ({ default: m.NotificationsPage })));
var Sounds = lazy(() => import("/api/ui/plugin-bundles/notifications/client-notification-sound-settings-AUMWJCKZ.js").then((m) => ({ default: m.NotificationSoundSettings })));
var NotificationsPage = () => /* @__PURE__ */ createElement6(Suspense, { fallback: null }, /* @__PURE__ */ createElement6(Page, null));
var SoundSettings = () => /* @__PURE__ */ createElement6(Suspense, { fallback: null }, /* @__PURE__ */ createElement6(Sounds, null));
function apply(ctx) {
  ctx.effect(() => installPackageStyles(PLUGIN, styles_default));
  registerProductPage(ctx, { route: ROUTE, Component: scopedToPackage2(PLUGIN, NotificationsPage) });
  ctx.effect(() => whilePageAllowed(ROUTE, () => {
    const leaves = [];
    registerCockpitCard({ ...ctx, effect: (setup) => {
      const leave = setup();
      if (leave) leaves.push(leave);
    } }, {
      key: "bell",
      widget: {
        title: t("widgetCatalog.bell.title"),
        icon: PICTO,
        description: t("widgetCatalog.bell.description"),
        zone: "topbar.widget",
        height: 320,
        minHeight: 160,
        frame: "none",
        bar: true,
        placedByDefault: true,
        // `inbox` was the dropdown as a card of its own: two widgets for one feed.
        formerIds: ["plugin:@timon/notifications:bell", "plugin:@timon/notifications:inbox"]
      },
      Component: scopedToPackage2(PLUGIN, BellWidget)
    });
    return () => {
      for (const leave of leaves.reverse()) leave();
    };
  }));
  ctx.effect(() => whilePageAllowed("/settings", () => ctx.slots.register(
    { slot: "settings.notifications", key: "sounds" },
    scopedToPackage2(PLUGIN, SoundSettings)
  )));
  ctx.effect(playNotificationSounds);
}
export {
  apply
};
